/**
 * Sintetizador ligero con Web Audio API (0 KB de archivos externos, latencia 0 ms)
 * que reproduce tonos táctiles estilo WhatsApp / iOS compatibles con Safari y Android.
 */

export type VoiceCueType = "start" | "stop" | "cancel";
export type UiFeedbackType = "tap" | "select" | "aiSuccess";

let sharedCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedCtx || sharedCtx.state === "closed") {
    sharedCtx = new AudioCtx();
  }
  return sharedCtx;
}

export async function playVoiceCue(type: VoiceCueType): Promise<void> {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(type === "start" ? 18 : 12);
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      await ctx.resume();
    }

    const now = ctx.currentTime;

    if (type === "start") {
      // Doble tono ascendente cálido estilo WhatsApp ("blup-blip" C5 -> G5/A5)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = "sine";
      osc1.frequency.setValueAtTime(495, now);
      osc1.frequency.exponentialRampToValueAtTime(555, now + 0.055);

      gain1.gain.setValueAtTime(0.0001, now);
      gain1.gain.linearRampToValueAtTime(0.24, now + 0.008);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.07);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.075);

      const t2 = now + 0.052;
      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = "sine";
      osc2.frequency.setValueAtTime(760, t2);
      osc2.frequency.exponentialRampToValueAtTime(860, t2 + 0.075);

      gain2.gain.setValueAtTime(0.0001, t2);
      gain2.gain.linearRampToValueAtTime(0.28, t2 + 0.007);
      gain2.gain.exponentialRampToValueAtTime(0.0008, t2 + 0.105);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(t2);
      osc2.stop(t2 + 0.11);
      return;
    }

    if (type === "stop") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(640, now);
      osc.frequency.exponentialRampToValueAtTime(980, now + 0.065);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.22, now + 0.006);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.085);
      return;
    }

    if (type === "cancel") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(270, now + 0.095);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.18, now + 0.008);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.105);
    }
  } catch {}
}

/**
 * Micro-interacciones hápticas y acústicas sutiles estilo iOS para toques de UI
 * y confirmación cristalina cuando la IA termina de autocompletar campos.
 */
export async function playUiFeedback(type: UiFeedbackType): Promise<void> {
  try {
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(type === "aiSuccess" ? [10, 30, 14] : 7);
    }

    const ctx = getAudioContext();
    if (!ctx) return;

    // Para toques ligeros solo sonamos si el AudioContext ya fue desbloqueado previamente
    if (ctx.state === "suspended") {
      if (type !== "aiSuccess") return;
      await ctx.resume();
    }

    const now = ctx.currentTime;

    if (type === "tap" || type === "select") {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      const startFreq = type === "select" ? 1150 : 920;
      osc.frequency.setValueAtTime(startFreq, now);
      osc.frequency.exponentialRampToValueAtTime(startFreq * 0.65, now + 0.022);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(0.045, now + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0005, now + 0.024);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.026);
      return;
    }

    if (type === "aiSuccess") {
      // Acorde cristalino suave de 2 notas cuando la IA rellena el formulario
      const notes = [587.33, 880]; // D5 -> A5
      notes.forEach((freq, idx) => {
        const t = now + idx * 0.065;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, t);

        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0008, t + 0.16);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(t);
        osc.stop(t + 0.17);
      });
    }
  } catch {}
}
