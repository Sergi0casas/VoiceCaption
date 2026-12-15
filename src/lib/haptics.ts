/**
 * Háptica estilo iOS (UIImpactFeedbackGenerator / UISelectionFeedbackGenerator).
 *
 * Safari iOS no implementa navigator.vibrate, pero desde iOS 18 alternar un
 * <input type="checkbox" switch> dispara el "tick" háptico nativo del sistema.
 * Solo funciona dentro de un gesto del usuario (tap/click); fuera de él no hace nada.
 */

export type HapticStyle = "selection" | "light" | "medium" | "success" | "warning";

const VIBRATE_PATTERNS: Record<HapticStyle, number | number[]> = {
  selection: 6,
  light: 10,
  medium: 18,
  success: [10, 45, 14],
  warning: [14, 55, 14],
};

const SWITCH_TICKS: Record<HapticStyle, number> = {
  selection: 1,
  light: 1,
  medium: 1,
  success: 2,
  warning: 2,
};

function iosSwitchTick() {
  const label = document.createElement("label");
  label.ariaHidden = "true";
  label.style.display = "none";
  const input = document.createElement("input");
  input.type = "checkbox";
  input.setAttribute("switch", "");
  label.appendChild(input);
  document.head.appendChild(label);
  label.click();
  document.head.removeChild(label);
}

export function haptic(style: HapticStyle = "light"): void {
  if (typeof window === "undefined" || typeof document === "undefined") return;
  try {
    if (typeof navigator.vibrate === "function") {
      navigator.vibrate(VIBRATE_PATTERNS[style]);
      return;
    }
    iosSwitchTick();
    for (let i = 1; i < SWITCH_TICKS[style]; i++) {
      setTimeout(iosSwitchTick, i * 90);
    }
  } catch {}
}
