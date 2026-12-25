"use client";

import { useEffect } from "react";
import { X } from "lucide-react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
}

/** Phone-only sheet that slides up from the bottom bar. Closes on backdrop tap or Esc. */
export function BottomSheet({ open, onClose, label, children }: BottomSheetProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true" aria-label={label}>
      <div className="absolute inset-0 bg-black/50 backdrop-blur-xs" onClick={onClose} aria-hidden="true" />
      <div className="absolute inset-x-0 bottom-0 max-h-[85dvh] overflow-y-auto rounded-t-3xl border-t border-border bg-card px-4 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl motion-safe:animate-[tour-pop_200ms_ease-out]">
        <div className="mx-auto mb-2 h-1.5 w-12 rounded-full bg-muted-foreground/30" aria-hidden="true" />
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-lg font-bold">{label}</h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-full text-muted-foreground hover:bg-accent"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        {/* Preference rows are built for the narrow sidebar; make them thumb-sized here. */}
        <div className="space-y-1 [&_button]:min-h-12 [&_button]:text-[15px]">{children}</div>
      </div>
    </div>
  );
}
