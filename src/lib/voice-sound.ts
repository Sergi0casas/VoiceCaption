/**
 * Sintetizador ligero con Web Audio API (0 KB de archivos externos, latencia 0 ms)
 * que reproduce tonos táctiles estilo nota de voz de WhatsApp compatibles con iOS Safari y Android.
 */

export type VoiceCueType = "start" | "stop" | "cancel";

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
    // Vibración háptica sutil en dispositivos móviles compatibles (Android)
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

      // Segundo pulso más agudo y cristalino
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
      // Pop corto ascendente de confirmación al enviar la nota de voz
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
      // Tono suave descendente al descartar grabación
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
  } catch {
    // Si el dispositivo está en silencio estricto o bloquea WebAudio, continúa la grabación sin fallar
  }
}
