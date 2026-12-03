"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import { Check, Loader2, PackagePlus, X } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { reviewSuggestionApi, type SuggestionStatus } from "@/hooks/api/useSuggestions";
import { describeError } from "@/lib/api/request";

type Decision = Exclude<SuggestionStatus, "PENDING">;

/** A librarian's decision buttons for one suggestion; declining asks for a reason. */
export function SuggestionReviewActions({ id, status }: { id: string; status: SuggestionStatus }) {
  const { getToken } = useAuth();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [declining, setDeclining] = useState(false);
  const [reason, setReason] = useState("");

  if (status === "ADDED" || status === "DECLINED") return null;

  const decide = (decision: Decision, reviewNote?: string) =>
    startTransition(async () => {
      try {
        const token = await getToken();
        await reviewSuggestionApi(id, { status: decision, reviewNote }, token);
        toast.success(decision === "DECLINED" ? "Suggestion declined. The reader will see your reason." : "Decision saved. The reader can see the new status.");
        setDeclining(false);
        router.refresh();
      } catch (error) {
        toast.error(describeError(error, "We couldn't save this decision. Try again.").message);
      }
    });

  if (declining) {
    return (
      <form
        className="space-y-2 w-full"
        onSubmit={(event) => {
          event.preventDefault();
          decide("DECLINED", reason.trim());
        }}
      >
        <label className="block space-y-1">
          <span className="text-xs font-semibold text-foreground">Reason shown to the reader</span>
          <textarea
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            required
            minLength={3}
            maxLength={500}
            rows={2}
            placeholder="For example: out of print; a newer edition is already on the shelf."
            className="w-full rounded-xl border border-border bg-background px-3 py-2 text-base sm:text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-blue/40"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={isPending || reason.trim().length < 3} className="min-h-11 rounded-full gap-1.5 text-xs font-semibold cursor-pointer">
            {isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
            Confirm Decline
          </Button>
          <Button type="button" variant="ghost" onClick={() => setDeclining(false)} className="min-h-11 rounded-full text-xs cursor-pointer">
            Keep Open
          </Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {status === "PENDING" && (
        <Button
          type="button"
          onClick={() => decide("ORDERED")}
          disabled={isPending}
          className="min-h-11 rounded-full gap-1.5 text-xs font-semibold bg-brand-blue text-white hover:bg-brand-blue/90 cursor-pointer"
        >
          <PackagePlus className="h-4 w-4" aria-hidden="true" />
          Mark Ordered
        </Button>
      )}
      <Button type="button" variant="outline" onClick={() => decide("ADDED")} disabled={isPending} className="min-h-11 rounded-full gap-1.5 text-xs font-semibold cursor-pointer">
        <Check className="h-4 w-4" aria-hidden="true" />
        Mark Added to Catalog
      </Button>
      <Button type="button" variant="ghost" onClick={() => setDeclining(true)} disabled={isPending} className="min-h-11 rounded-full gap-1.5 text-xs font-semibold cursor-pointer">
        <X className="h-4 w-4" aria-hidden="true" />
        Decline
      </Button>
    </div>
  );
}
