/**
 * Short interface sounds synthesised with the Web Audio API (no audio files to download).
 * Off by default; the reader or librarian turns them on under Preferences. The setting is
 * stored per device and shared across tabs through the `storage` event.
 */

export type InterfaceSound = "tap" | "success" | "error";

const STORAGE_KEY = "libra25_interface_sounds";
const listeners = new Set<() => void>();
let audioContext: AudioContext | null = null;

export function areSoundsEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === "on";
  } catch {
    return false;
  }
}

export function setSoundsEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEY, enabled ? "on" : "off");
  } catch {
    // Private mode: the toggle simply does not persist.
  }
  listeners.forEach((listener) => listener());
}

export function subscribeToSoundSetting(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  audioContext ??= new Ctor();
  if (audioContext.state === "suspended") void audioContext.resume();
  return audioContext;
}

/** One soft enveloped tone. Gains stay low so sounds never startle in a quiet library. */
function tone(ctx: AudioContext, frequency: number, start: number, duration: number, gain: number, type: OscillatorType) {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, ctx.currentTime + start);
  envelope.gain.setValueAtTime(0.0001, ctx.currentTime + start);
  envelope.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.008);
  envelope.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + duration);
  oscillator.connect(envelope).connect(ctx.destination);
  oscillator.start(ctx.currentTime + start);
  oscillator.stop(ctx.currentTime + start + duration + 0.02);
}

export function playInterfaceSound(sound: InterfaceSound, options: { force?: boolean } = {}): void {
  if (!options.force && !areSoundsEnabled()) return;
  const ctx = context();
  if (!ctx) return;
  switch (sound) {
    case "tap":
      tone(ctx, 1200, 0, 0.045, 0.035, "sine");
      break;
    case "success":
      tone(ctx, 880, 0, 0.09, 0.05, "sine");
      tone(ctx, 1320, 0.08, 0.14, 0.05, "sine");
      break;
    case "error":
      tone(ctx, 300, 0, 0.12, 0.06, "triangle");
      tone(ctx, 220, 0.1, 0.18, 0.06, "triangle");
      break;
  }
}
