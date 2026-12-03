"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import { cn } from "@/lib/utils";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

/**
 * "Install app" entry for the sidebar. Rendered only when the browser offers installation
 * (Chromium-based browsers); hidden once installed or when running as the installed app.
 */
export function InstallAppButton({ isCollapsed = false }: { isCollapsed?: boolean }) {
  const { t } = useLanguage();
  const [promptEvent, setPromptEvent] = useState<BeforeInstallPromptEvent | null>(null);

  useEffect(() => {
    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => setPromptEvent(null);
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!promptEvent) return null;

  const label = t("installApp", "Install app");

  return (
    <button
      type="button"
      title={isCollapsed ? label : undefined}
      onClick={async () => {
        await promptEvent.prompt();
        await promptEvent.userChoice;
        setPromptEvent(null);
      }}
      className="w-full h-10 flex items-center rounded-2xl text-xs font-semibold text-muted-foreground hover:bg-accent/60 hover:text-foreground transition-colors px-2.5 cursor-pointer"
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        <Download className="h-4 w-4" aria-hidden="true" />
      </span>
      <span
        className={cn(
          "ml-3 whitespace-nowrap overflow-hidden transition-all duration-300 text-foreground/90",
          isCollapsed ? "w-0 opacity-0 pointer-events-none" : "w-auto opacity-100",
        )}
      >
        {label}
      </span>
    </button>
  );
}
