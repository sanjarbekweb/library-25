"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Keyboard } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useLanguage } from "@/components/providers/language-provider";

export interface GoShortcut {
  /** Second key of the "G then <key>" sequence, lower-case. */
  key: string;
  href: string;
  label: string;
}

export const OPEN_SHORTCUTS_EVENT = "libra25:open-shortcuts";
export const START_TOUR_EVENT = "libra25:start-tour";

const SEQUENCE_WINDOW_MS = 1200;

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || el.isContentEditable;
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex min-w-6 h-6 items-center justify-center rounded-md border border-border bg-muted px-1.5 font-mono text-[11px] font-semibold text-foreground shadow-[inset_0_-1px_0_var(--border)]">
      {children}
    </kbd>
  );
}

/**
 * Keyboard navigation for a workspace:
 * - "G" then a letter jumps to a section (G D = desk, G B = books, …)
 * - "/" focuses the page's main search box (any element marked data-shortcut="search")
 * - "?" opens this cheat sheet; Esc closes dialogs and drawers.
 * Keys are ignored while the user types in a field, so shortcuts never eat text.
 */
export function KeyboardShortcuts({ goTo }: { goTo: GoShortcut[] }) {
  const router = useRouter();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const pendingG = useRef<number | null>(null);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_SHORTCUTS_EVENT, onOpen);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;

      if (event.key === "?") {
        event.preventDefault();
        setOpen((value) => !value);
        return;
      }
      if (event.key === "/") {
        const search = document.querySelector<HTMLInputElement>('[data-shortcut="search"]');
        if (search) {
          event.preventDefault();
          search.focus();
          search.select?.();
        }
        return;
      }

      const key = event.key.toLowerCase();
      const now = Date.now();
      if (pendingG.current && now - pendingG.current < SEQUENCE_WINDOW_MS) {
        pendingG.current = null;
        const target = goTo.find((item) => item.key === key);
        if (target) {
          event.preventDefault();
          setOpen(false);
          router.push(target.href);
        }
        return;
      }
      if (key === "g") pendingG.current = now;
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [goTo, router]);

  const general = [
    { keys: ["/"], label: t("shortcutSearch", "Search on this page") },
    { keys: ["?"], label: t("shortcutHelp", "Show or hide these shortcuts") },
    { keys: ["Enter"], label: t("shortcutEnter", "Confirm the focused action") },
    { keys: ["Esc"], label: t("shortcutEsc", "Close a dialog, menu or tour") },
    { keys: ["Tab"], label: t("shortcutTab", "Move to the next control") },
  ];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-lg rounded-3xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 font-display">
            <Keyboard className="h-5 w-5 text-brand-blue" aria-hidden="true" />
            {t("keyboardShortcuts", "Keyboard shortcuts")}
          </DialogTitle>
          <DialogDescription>
            {t("shortcutsIntro", "Press G, then a letter, to jump between sections.")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-5 sm:grid-cols-2">
          <section aria-labelledby="shortcuts-go" className="space-y-2">
            <h3 id="shortcuts-go" className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("shortcutsGoTo", "Go to")}
            </h3>
            <ul className="space-y-1.5">
              {goTo.map((item) => (
                <li key={item.key} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-1"><Kbd>G</Kbd><Kbd>{item.key.toUpperCase()}</Kbd></span>
                </li>
              ))}
            </ul>
          </section>
          <section aria-labelledby="shortcuts-general" className="space-y-2">
            <h3 id="shortcuts-general" className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              {t("shortcutsGeneral", "Everywhere")}
            </h3>
            <ul className="space-y-1.5">
              {general.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-3 text-sm">
                  <span className="truncate">{item.label}</span>
                  <span className="flex shrink-0 items-center gap-1">{item.keys.map((k) => <Kbd key={k}>{k}</Kbd>)}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <button
          type="button"
          onClick={() => {
            setOpen(false);
            window.dispatchEvent(new Event(START_TOUR_EVENT));
          }}
          className="mt-2 inline-flex min-h-11 w-full items-center justify-center rounded-2xl border border-border bg-accent/60 px-4 text-sm font-semibold text-foreground hover:bg-accent"
        >
          {t("replayTour", "Replay the guided tour")}
        </button>
      </DialogContent>
    </Dialog>
  );
}
