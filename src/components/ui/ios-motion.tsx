"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils";

function numericDirection(next: string, prev: string): "up" | "down" {
  const a = Number(next.replace(/[^0-9.-]/g, ""));
  const b = Number(prev.replace(/[^0-9.-]/g, ""));
  if (Number.isFinite(a) && Number.isFinite(b) && a < b) return "down";
  return "up";
}

/**
 * Equivalente web de `.contentTransition(.numericText())`: solo los caracteres
 * que cambian salen y entran rodando con desenfoque; el resto queda quieto.
 */
export function RollingText({
  value,
  className,
}: {
  value: string;
  className?: string;
}) {
  const [state, setState] = useState({
    current: value,
    previous: value,
    version: 0,
    dir: "up" as "up" | "down",
  });

  if (state.current !== value) {
    setState({
      current: value,
      previous: state.current,
      version: state.version + 1,
      dir: numericDirection(value, state.current),
    });
  }

  const { previous, version, dir } = state;
  const offset = previous.length - value.length;

  return (
    <span
      aria-label={value}
      className={cn("inline-flex tabular-nums", className)}
    >
      {Array.from(value).map((char, i) => {
        const prevChar = version > 0 ? previous[i + offset] : char;
        const changed = prevChar !== char;
        return (
          <span key={i} aria-hidden="true" className="rolling-char">
            {changed && prevChar !== undefined && (
              <span key={`out-${version}`} className={`rolling-out-${dir}`}>
                {prevChar}
              </span>
            )}
            <span
              key={changed ? `in-${version}` : `still-${char}`}
              className={changed ? `rolling-in-${dir}` : undefined}
            >
              {char}
            </span>
          </span>
        );
      })}
    </span>
  );
}

/** Check que se traza a sí mismo, como el efecto "Draw On" de SF Symbols. */
export function DrawCheck({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <circle cx="12" cy="12" r="10" className="draw-check-circle" />
      <path d="m8 12.5 2.8 2.8L16.2 9.5" className="draw-check-mark" />
    </svg>
  );
}

/** Contorno iridiscente de Apple Intelligence alrededor de toda la pantalla. */
export function AiEdgeGlow({ active }: { active: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn("ai-edge-glow", active && "is-active")}
    >
      <div className="ai-edge-layer is-soft">
        <div className="ai-edge-ring" style={{ "--ring": "14px" } as React.CSSProperties} />
      </div>
      <div className="ai-edge-layer">
        <div className="ai-edge-ring" style={{ "--ring": "3px" } as React.CSSProperties} />
      </div>
    </div>
  );
}
