import { SavedBookRepository } from "../repositories/SavedBookRepository";
import { ApiError } from "../utils/ApiError";

/** Upper bound on a reader's "Want to read" shelf. */
export const MAX_SAVED_BOOKS = 200;

export class SavedBookService {
  constructor(private readonly repository = new SavedBookRepository()) {}

  async list(studentId: string) {
    return this.repository.list(studentId, MAX_SAVED_BOOKS);
  }

  async status(studentId: string, bookId: string) {
    return { bookId, saved: await this.repository.isSaved(studentId, bookId) };
  }

  async save(studentId: string, bookId: string) {
    if (!(await this.repository.bookExists(bookId))) {
      throw new ApiError(404, "This title is no longer in the catalog.", "BOOK_NOT_FOUND");
    }
    if (!(await this.repository.isSaved(studentId, bookId)) && (await this.repository.count(studentId)) >= MAX_SAVED_BOOKS) {
      throw new ApiError(409, `Your Want to read list is full (${MAX_SAVED_BOOKS} books). Remove a few to make room.`, "SAVED_LIMIT_REACHED");
    }
    await this.repository.save(studentId, bookId);
    return { bookId, saved: true };
  }

  async remove(studentId: string, bookId: string) {
    await this.repository.remove(studentId, bookId);
    return { bookId, saved: false };
  }
}
