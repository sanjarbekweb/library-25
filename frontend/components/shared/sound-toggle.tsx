"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { useLanguage } from "@/components/providers/language-provider";
import {
  areSoundsEnabled,
  playInterfaceSound,
  setSoundsEnabled,
  subscribeToSoundSetting,
} from "@/lib/ui/interface-sounds";
import { cn } from "@/lib/utils";

/** Preference row that turns the soft tap / success / error sounds on or off for this device. */
export function SoundToggle({ isCollapsed = false }: { isCollapsed?: boolean }) {
  const { t } = useLanguage();
  const enabled = useSyncExternalStore(subscribeToSoundSetting, areSoundsEnabled, () => false);
  const Icon = enabled ? Volume2 : VolumeX;
  const label = t("interfaceSounds", "Tap sounds");

  return (
    <button
      type="button"
      role="switch"
      aria-checked={enabled}
      onClick={() => {
        setSoundsEnabled(!enabled);
        if (!enabled) playInterfaceSound("success", { force: true });
      }}
      title={isCollapsed ? label : undefined}
      className="w-full h-10 flex items-center rounded-2xl text-xs font-semibold text-muted-foreground px-2.5 hover:bg-accent/60 hover:text-foreground cursor-pointer"
    >
      <span className="flex h-5 w-5 shrink-0 items-center justify-center">
        <Icon className={cn("h-4 w-4", enabled && "text-brand-blue")} aria-hidden="true" />
      </span>
      <span
        className={cn(
          "ml-3 flex-1 text-left font-semibold text-foreground/90 whitespace-nowrap overflow-hidden transition-all duration-300",
          isCollapsed ? "w-0 opacity-0 pointer-events-none" : "w-auto opacity-100",
        )}
      >
        {label}
      </span>
      {!isCollapsed && (
        <span
          aria-hidden="true"
          className={cn(
            "relative h-5 w-9 shrink-0 rounded-full border transition-colors",
            enabled ? "bg-brand-blue border-brand-blue" : "bg-muted border-border",
          )}
        >
          <span
            className={cn(
              "absolute top-0.5 h-3.5 w-3.5 rounded-full bg-white shadow transition-transform",
              enabled ? "translate-x-[18px]" : "translate-x-0.5",
            )}
          />
        </span>
      )}
    </button>
  );
}
