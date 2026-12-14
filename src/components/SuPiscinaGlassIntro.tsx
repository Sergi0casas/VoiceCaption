"use client";

import React, { useCallback, useEffect } from "react";
import { Sparkles, X } from "lucide-react";
import { GlassIconReveal } from "@/components/ui/liquid-glass-logo-reveal";

export type IntroPhase = "playing" | "fading" | "done";

interface SuPiscinaGlassIntroProps {
  phase: IntroPhase;
  isReplay: boolean;
  onStartFadeOut: () => void;
  onFinishClose: () => void;
}

export const SESSION_INTRO_KEY = "supiscina_glass_intro_seen_v1";

export function SuPiscinaGlassIntro({
  phase,
  isReplay,
  onStartFadeOut,
  onFinishClose,
}: SuPiscinaGlassIntroProps) {
  const triggerDismiss = useCallback(() => {
    try {
      sessionStorage.setItem(SESSION_INTRO_KEY, "1");
    } catch {}
    onStartFadeOut();
    setTimeout(() => {
      onFinishClose();
    }, 480);
  }, [onStartFadeOut, onFinishClose]);

  // Transición automática hacia el formulario cuando termina la revelación del cristal
  useEffect(() => {
    if (phase !== "playing" || isReplay) return;
    const timer = setTimeout(() => {
      triggerDismiss();
    }, 2400);
    return () => clearTimeout(timer);
  }, [phase, isReplay, triggerDismiss]);

  if (phase === "done") return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#e6f5ff] transition-opacity duration-500 ${
        phase === "fading" ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      <button
        type="button"
        onClick={triggerDismiss}
        aria-label="Saltar animación"
        className="liquid-btn-secondary absolute top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>

      <GlassIconReveal
        logo="/logo-supiscina.png"
        label="SuPiscina Liquid Glass Reveal"
        look="light"
        background="#e6f5ff"
        originalColors={true}
        tileSize={256}
        logoScale={0.78}
        finalScale={0.86}
        speed={1.45}
        loop={isReplay}
        hold={1.4}
        tuning={{
          opticalDepth: 1.15,
          dispersion: 1.85,
          colorBleed: 1.3,
          startZoom: 2.35,
          sheen: 1.15,
        }}
        className="h-full w-full"
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4">
        <button
          type="button"
          onClick={triggerDismiss}
          className="liquid-glass-bar pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-sky-950 active:scale-95 transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-sky-600" />
          <span>
            {isReplay
              ? "Toca el cristal para repetir • Volver al formulario"
              : "SuPiscina • Toca para saltar"}
          </span>
        </button>
      </div>
    </div>
  );
}
