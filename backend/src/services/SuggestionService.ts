import { SuggestionStatus, User } from "@prisma/client";
import { SuggestionRepository } from "../repositories/SuggestionRepository";
import { CreateSuggestionInput, ReviewSuggestionInput, SuggestionQuery } from "../schemas/suggestion.schema";
import { ApiError } from "../utils/ApiError";
import { errorMessage } from "../utils/errors";

/** Open suggestions a reader may have at once, so the review queue stays meaningful. */
export const MAX_PENDING_SUGGESTIONS = 3;

/** Allowed review transitions: a decision can move forward (ordered → added) but never back to pending. */
const NEXT_STATUSES: Record<SuggestionStatus, SuggestionStatus[]> = {
  PENDING: ["ORDERED", "ADDED", "DECLINED"],
  ORDERED: ["ADDED", "DECLINED"],
  ADDED: [],
  DECLINED: [],
};

export class SuggestionService {
  constructor(private readonly repository = new SuggestionRepository()) {}

  async create(input: CreateSuggestionInput, student: User) {
    const match = await this.repository.findCatalogMatch(input);
    if (match) {
      throw new ApiError(409, `The library already has "${match.title}". Find it in the catalog to place a hold.`, "ALREADY_IN_CATALOG", {
        bookId: match.id,
      });
    }
    if (await this.repository.findPendingDuplicate(student.id, input.title)) {
      throw new ApiError(409, "You've already suggested this title. A librarian will review it soon.", "SUGGESTION_EXISTS");
    }
    if ((await this.repository.countPending(student.id)) >= MAX_PENDING_SUGGESTIONS) {
      throw new ApiError(
        409,
        `You have ${MAX_PENDING_SUGGESTIONS} suggestions waiting for review. You can suggest more once a librarian responds.`,
        "SUGGESTION_LIMIT_REACHED"
      );
    }
    return this.repository.create(input, student);
  }

  async listMine(studentId: string) {
    return this.repository.listForStudent(studentId);
  }

  async listForStaff(query: SuggestionQuery) {
    return this.repository.listForStaff(query);
  }

  async review(id: string, input: ReviewSuggestionInput, reviewer: User) {
    const suggestion = await this.repository.findById(id);
    if (!suggestion) {
      throw new ApiError(404, "This suggestion no longer exists.", "SUGGESTION_NOT_FOUND");
    }
    if (!NEXT_STATUSES[suggestion.status].includes(input.status)) {
      throw new ApiError(409, `A suggestion marked ${suggestion.status.toLowerCase()} can't be changed to ${input.status.toLowerCase()}.`, "INVALID_TRANSITION");
    }
    try {
      return await this.repository.review(id, suggestion.status, input, reviewer);
    } catch (err: unknown) {
      if (errorMessage(err) === "CONCURRENCY_CONFLICT") {
        throw new ApiError(409, "Another librarian just reviewed this suggestion. Refresh to see the latest status.", "CONCURRENCY_CONFLICT");
      }
      throw err;
    }
  }
}
