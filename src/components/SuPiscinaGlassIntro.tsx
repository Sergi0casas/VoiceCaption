"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sparkles, X } from "lucide-react";
import { GlassIconReveal } from "@/components/ui/liquid-glass-logo-reveal";

interface SuPiscinaGlassIntroProps {
  forceOpen: boolean;
  onClose: () => void;
}

const SESSION_INTRO_KEY = "supiscina_glass_intro_seen_v1";

export function SuPiscinaGlassIntro({
  forceOpen,
  onClose,
}: SuPiscinaGlassIntroProps) {
  const [visible, setVisible] = useState(false);
  const [fadingOut, setFadingOut] = useState(false);

  const dismiss = useCallback(() => {
    setFadingOut(true);
    try {
      sessionStorage.setItem(SESSION_INTRO_KEY, "1");
    } catch {}
    setTimeout(() => {
      setVisible(false);
      setFadingOut(false);
      onClose();
    }, 480);
  }, [onClose]);

  // Muestra la animación Liquid Glass al abrir la app por primera vez en la sesión
  useEffect(() => {
    try {
      const seen = sessionStorage.getItem(SESSION_INTRO_KEY);
      if (!seen) {
        setVisible(true);
      }
    } catch {
      setVisible(true);
    }
  }, []);

  // Permite volver a abrir y reproducir el efecto al tocar el logo del encabezado
  useEffect(() => {
    if (forceOpen) {
      setFadingOut(false);
      setVisible(true);
    }
  }, [forceOpen]);

  // Cierre automático ágil (2.3s) para no demorar la captura en campo
  useEffect(() => {
    if (!visible || forceOpen) return;
    const timer = setTimeout(() => {
      dismiss();
    }, 2300);
    return () => clearTimeout(timer);
  }, [visible, forceOpen, dismiss]);

  if (!visible) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#e6f5ff] transition-opacity duration-500 ${
        fadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
      }`}
    >
      {/* Botón superior de cierre rápido */}
      <button
        type="button"
        onClick={dismiss}
        aria-label="Cerrar presentación"
        className="liquid-btn-secondary absolute top-[max(1rem,env(safe-area-inset-top))] right-4 z-10 flex h-10 w-10 items-center justify-center rounded-full text-slate-700"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Motor WebGL2 Liquid Glass Reveal con el logo original de SuPiscina */}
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
        loop={forceOpen}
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

      {/* Píldora inferior Liquid Glass */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[max(2rem,env(safe-area-inset-bottom))] flex flex-col items-center gap-2 px-4">
        <button
          type="button"
          onClick={dismiss}
          className="liquid-glass-bar pointer-events-auto inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-semibold text-sky-950 active:scale-95 transition"
        >
          <Sparkles className="h-3.5 w-3.5 text-sky-600" />
          <span>
            {forceOpen
              ? "Toca el cristal para repetir • Volver al formulario"
              : "SuPiscina Voz IA • Toca para entrar"}
          </span>
        </button>
      </div>
    </div>
  );
}
