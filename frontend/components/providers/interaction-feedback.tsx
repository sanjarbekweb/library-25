"use client";

import { useEffect } from "react";
import { playInterfaceSound } from "@/lib/ui/interface-sounds";

const PRESSABLE = 'button:not([disabled]), a[href], [role="button"], [role="tab"], [role="menuitem"], summary';

/**
 * App-wide tap feedback: a soft click sound (when the user has turned sounds on) for every
 * pressable control. Visual press feedback lives in globals.css so it works without JS.
 */
export function InteractionFeedback() {
  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const target = event.target as Element | null;
      if (target?.closest(PRESSABLE)) playInterfaceSound("tap");
    };
    document.addEventListener("pointerdown", onPointerDown, { passive: true });
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, []);

  return null;
}
