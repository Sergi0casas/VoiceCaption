"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface LiquidGlassButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "pill" | "icon";
  tint?: "aqua" | "clear" | "emerald";
}

/**
 *Filtro SVG global de lente líquida (feDisplacementMap) para curvar y refractar
 * ópticamente el contenido que pasa por detrás del botón al hacer scroll.
 */
export function LiquidGlassFilterDefs() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none fixed h-0 w-0 opacity-0"
    >
      <defs>
        <filter
          id="ios-liquid-glass-lens"
          x="-20%"
          y="-20%"
          width="140%"
          height="140%"
          colorInterpolationFilters="sRGB"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.012 0.032"
            numOctaves={1}
            seed={7}
            result="noise"
          />
          <feGaussianBlur in="noise" stdDeviation={2.2} result="softNoise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="softNoise"
            scale={18}
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

export const LiquidGlassButton = React.forwardRef<
  HTMLButtonElement,
  LiquidGlassButtonProps
>(
  (
    {
      className,
      children,
      variant = "pill",
      tint = "aqua",
      onPointerMove,
      onPointerDown,
      onPointerUp,
      onPointerCancel,
      onPointerLeave,
      style,
      ...props
    },
    ref
  ) => {
    const [coords, setCoords] = React.useState({ x: 50, y: 25 });
    const [pressed, setPressed] = React.useState(false);

    const trackPoint = (e: React.PointerEvent<HTMLButtonElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setCoords({
          x: ((e.clientX - rect.left) / rect.width) * 100,
          y: ((e.clientY - rect.top) / rect.height) * 100,
        });
      }
    };

    // En iOS 26 el cristal se infla y se ilumina bajo el dedo al presionar
    const handlePointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
      trackPoint(e);
      setPressed(true);
      onPointerDown?.(e);
    };
    const release =
      (handler?: (e: React.PointerEvent<HTMLButtonElement>) => void) =>
      (e: React.PointerEvent<HTMLButtonElement>) => {
        setPressed(false);
        handler?.(e);
      };

    const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
      // Evita re-renders innecesarios durante gestos táctiles en móviles
      if (e.pointerType === "mouse" || pressed) {
        trackPoint(e);
      }
      onPointerMove?.(e);
    };

    const tintFill =
      tint === "emerald"
        ? "linear-gradient(135deg, rgba(255,255,255,0.36) 0%, rgba(167,243,208,0.24) 50%, rgba(16,185,129,0.26) 100%)"
        : tint === "clear"
        ? "linear-gradient(135deg, rgba(255,255,255,0.44) 0%, rgba(255,255,255,0.18) 55%, rgba(224,242,254,0.28) 100%)"
        : "linear-gradient(135deg, rgba(255,255,255,0.40) 0%, rgba(186,230,253,0.22) 48%, rgba(14,165,233,0.26) 100%)";

    return (
      <button
        ref={ref}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={release(onPointerUp)}
        onPointerCancel={release(onPointerCancel)}
        onPointerLeave={release(onPointerLeave)}
        data-pressed={pressed || undefined}
        style={
          {
            "--lx": `${coords.x}%`,
            "--ly": `${coords.y}%`,
            transform: pressed ? "scale(1.12)" : undefined,
            transitionDuration: pressed ? "180ms" : undefined,
            ...style,
          } as React.CSSProperties
        }
        className={cn(
          "group relative isolate inline-flex select-none items-center justify-center overflow-hidden rounded-full font-semibold",
          "transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)]",
          "hover:scale-[1.04] disabled:pointer-events-none disabled:opacity-50",
          variant === "icon" ? "h-[54px] w-[54px] p-0" : "h-[56px] px-4",
          className
        )}
        {...props}
      >
        {/* Capa 1: Desenfoque óptico base + refracción SVG del fondo */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-30 rounded-full"
          style={{
            backdropFilter:
              "url(#ios-liquid-glass-lens) blur(10px) saturate(210%) brightness(1.06)",
            WebkitBackdropFilter: "blur(14px) saturate(210%) brightness(1.06)",
            background: tintFill,
          }}
        />

        {/* Capa 2: Reflejo cáustico dinámico que sigue el dedo / cursor */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-20 rounded-full opacity-90 transition-opacity duration-300"
          style={{
            background:
              "radial-gradient(120px circle at var(--lx, 50%) var(--ly, 25%), rgba(255,255,255,0.72) 0%, rgba(255,255,255,0.16) 45%, transparent 75%)",
          }}
        />

        {/* Capa 2b: Destello que se expande desde el punto de contacto mientras se mantiene presionado */}
        <span
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-0 -z-20 rounded-full transition-opacity duration-200",
            pressed ? "opacity-100" : "opacity-0"
          )}
          style={{
            background:
              "radial-gradient(circle at var(--lx, 50%) var(--ly, 50%), rgba(255,255,255,0.95) 0%, rgba(224,242,254,0.55) 35%, transparent 70%)",
            boxShadow: "inset 0 0 18px 3px rgba(125, 211, 252, 0.6)",
          }}
        />

        {/* Capa 3: Bisel doble de cristal curvo (Fresnel superior, contra-luz inferior y sombra líquida) */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -z-10 rounded-full border border-white/85"
          style={{
            boxShadow: [
              "inset 0 2px 2px 0 rgba(255, 255, 255, 0.96)",
              "inset 2px 0 3px 0 rgba(255, 255, 255, 0.65)",
              "inset -1.5px -2px 3px 0 rgba(255, 255, 255, 0.55)",
              "inset 0 -3px 8px 0 rgba(2, 132, 199, 0.22)",
              "inset 0 0 18px 2px rgba(255, 255, 255, 0.32)",
            ].join(", "),
          }}
        />

        {/* Capa 4: Arco especular superior tipo gota de cristal iPhone */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-4 top-[2px] -z-10 h-[38%] rounded-full bg-gradient-to-b from-white/75 to-transparent opacity-85"
        />

        {/* Contenido nítido sobre el cristal */}
        <span className="relative z-10 flex w-full items-center justify-center gap-2.5 text-sky-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.92)]">
          {children}
        </span>
      </button>
    );
  }
);

LiquidGlassButton.displayName = "LiquidGlassButton";
