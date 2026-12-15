"use client";

import React, { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { Mic, Square, Upload, X } from "lucide-react";
import {
  MAX_RECORDING_SEC,
  RecordedAudio,
  useAudioRecorder,
} from "@/hooks/useAudioRecorder";
import { RollingText } from "@/components/ui/ios-motion";
import {
  LiquidGlassButton,
  LiquidGlassFilterDefs,
} from "@/components/ui/liquid-glass-button";

// Carga diferida de OGL + Shaders WebGL fuera del bundle crítico inicial para móviles
const VoicePoweredOrb = dynamic(
  () =>
    import("@/components/ui/voice-powered-orb").then(
      (mod) => mod.VoicePoweredOrb
    ),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full rounded-full siri-orb-idle opacity-85" />
    ),
  }
);

interface VoiceRecorderDockProps {
  isProcessing: boolean;
  onAudioReady: (recording: RecordedAudio) => void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export function VoiceRecorderDock({
  isProcessing,
  onAudioReady,
}: VoiceRecorderDockProps) {
  const [voiceDetected, setVoiceDetected] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const {
    isRecording,
    durationSec,
    audioLevel,
    error,
    isSecureOrigin,
    clearError,
    startRecording,
    stopRecording,
    cancelRecording,
  } = useAudioRecorder(onAudioReady);

  // Precarga del orbe WebGL en segundo plano cuando el móvil está libre
  useEffect(() => {
    const preload = () => {
      import("@/components/ui/voice-powered-orb").catch(() => {});
    };
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      const id = window.requestIdleCallback(preload, { timeout: 2000 });
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(preload, 1000);
    return () => clearTimeout(timer);
  }, []);

  const handleAudioFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onAudioReady({
      blob: file,
      file,
      mimeType: file.type || "audio/mp4",
      durationSec: 0,
    });
    e.target.value = "";
  };

  return (
    <>
      <LiquidGlassFilterDefs />

      {/* Selector oculto de archivos de audio del celular */}
      <input
        ref={fileInputRef}
        type="file"
        accept="audio/*,.mp3,.m4a,.wav,.webm,.ogg,.aac"
        onChange={handleAudioFileUpload}
        className="hidden"
      />

      {/* Contenedor fijo inferior (pointer-events-none deja libre el centro entre las 2 esquinas) */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-5 pb-[max(1.1rem,env(safe-area-inset-bottom))]">
        <div className="mx-auto max-w-xl space-y-3">
          {error && (
            <div className="liquid-glass-bar pointer-events-auto flex items-start justify-between gap-2 rounded-[22px] border-amber-300/80 bg-amber-50/85 px-4 py-2.5 text-xs text-amber-950">
              <span>{error}</span>
              <button
                type="button"
                onClick={clearError}
                className="shrink-0 text-amber-700 hover:text-amber-950"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          {!isSecureOrigin && !isRecording && (
            <div className="liquid-glass-bar pointer-events-auto mx-auto max-w-sm rounded-[22px] border-sky-200/90 bg-sky-50/80 px-3.5 py-2 text-[11px] text-sky-950 text-center">
              Red local sin HTTPS: usa el botón circular izquierdo para{" "}
              <strong>subir o grabar audio</strong>.
            </div>
          )}

          {isProcessing ? (
            /* Estado procesando con expansión elástica tipo Dynamic Island */
            <div className="liquid-glass-bar animate-island-spring pointer-events-auto mx-auto flex max-w-sm items-center justify-center gap-3.5 rounded-full px-4 py-2.5 text-sky-950 shadow-[0_16px_36px_-8px_rgba(2,132,199,0.28)]">
              <div className="relative h-11 w-11 shrink-0">
                <VoicePoweredOrb
                  hue={20}
                  enableVoiceControl={true}
                  externalAudioLevel={0.35}
                  idleRotationSpeed={1.1}
                />
              </div>
              <div className="text-sm font-semibold tracking-tight pr-2">
                Transcribiendo y llenando con IA...
              </div>
            </div>
          ) : isRecording ? (
            /* Sin fondo: solo la aurora flotando sobre el formulario */
            <div className="animate-island-spring pointer-events-auto mx-auto max-w-md flex flex-col items-center px-5 pt-4 pb-4">
              <div className="relative flex items-center justify-center">
                <div
                  aria-hidden="true"
                  style={{
                    transform: `scale(${1 + audioLevel * 0.35})`,
                    opacity: 0.35 + audioLevel * 0.45,
                  }}
                  className="pointer-events-none absolute h-24 w-24 rounded-full bg-sky-400/45 blur-xl transition-transform duration-75"
                />
                <div className="relative h-32 w-32">
                  <VoicePoweredOrb
                    hue={20}
                    enableVoiceControl={true}
                    externalAudioLevel={audioLevel}
                    voiceSensitivity={1.85}
                    maxRotationSpeed={1.6}
                    maxHoverIntensity={0.95}
                    onVoiceDetected={setVoiceDetected}
                  />
                </div>
              </div>

              <div className="mt-1 flex items-center gap-2">
                <span
                  className={`h-2 w-2 rounded-full ${
                    voiceDetected
                      ? "bg-cyan-300 shadow-[0_0_10px_#67e8f9]"
                      : "bg-rose-400 animate-pulse"
                  }`}
                />
                <RollingText
                  value={formatSeconds(durationSec)}
                  className="text-sm font-semibold tracking-wider text-sky-950 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]"
                />
                <span className="text-xs font-medium text-slate-500 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                  / {formatSeconds(MAX_RECORDING_SEC)}
                </span>
                {MAX_RECORDING_SEC - durationSec <= 15 ? (
                  <span className="text-xs font-semibold text-amber-700 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                    Se enviará en {MAX_RECORDING_SEC - durationSec}s
                  </span>
                ) : (
                  <span className="text-xs font-medium text-sky-800 drop-shadow-[0_1px_1px_rgba(255,255,255,0.9)]">
                    {voiceDetected ? "Capturando tu voz..." : "Escuchando..."}
                  </span>
                )}
              </div>

              <div className="mt-3.5 flex w-full items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={cancelRecording}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-gradient-to-b from-rose-500 to-rose-600 border border-rose-300/70 px-5 py-2.5 text-sm font-semibold text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_8px_20px_rgba(225,29,72,0.4)] active:scale-95 transition"
                >
                  <X className="h-4 w-4" />
                  Cancelar
                </button>

                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-gradient-to-b from-emerald-500 to-emerald-600 border border-emerald-300/70 px-5 py-2.5 text-sm font-semibold text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.5),0_8px_20px_rgba(5,150,105,0.4)] active:scale-95 transition"
                >
                  <Square className="h-3.5 w-3.5 fill-current" />
                  Terminar
                </button>
              </div>
            </div>
          ) : (
            /* 2 botones circulares Liquid Glass separados en cada esquina con micro-interacciones */
            <div className="flex items-center justify-between">
              {/* Esquina inferior izquierda: Subir archivo con micro-flotación del ícono */}
              <LiquidGlassButton
                type="button"
                variant="icon"
                tint="clear"
                onClick={() => fileInputRef.current?.click()}
                title="Subir archivo de audio"
                aria-label="Subir archivo de audio"
                className="pointer-events-auto h-16 w-16 drop-shadow-[0_14px_26px_rgba(2,132,199,0.22)]"
              >
                <Upload className="h-6 w-6 text-sky-900 stroke-[2.2] transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover:-translate-y-0.5 group-active:translate-y-0.5" />
              </LiquidGlassButton>

              {/* Esquina inferior derecha: Micrófono con onda de agua respirando alrededor */}
              <div className="pointer-events-auto relative flex items-center justify-center">
                <span
                  aria-hidden="true"
                  className="animate-mic-ripple pointer-events-none absolute inset-0 rounded-full border-2 border-sky-400/55"
                />
                <LiquidGlassButton
                  type="button"
                  variant="icon"
                  tint="aqua"
                  onClick={startRecording}
                  title="Hablar por micrófono"
                  aria-label="Hablar por micrófono"
                  className="h-16 w-16 drop-shadow-[0_14px_28px_rgba(2,132,199,0.32)]"
                >
                  <span className="relative flex h-11 w-11 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className="siri-orb-idle absolute inset-0 rounded-full opacity-90 transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-[2.5px] rounded-full bg-white/50"
                    />
                    <Mic className="pointer-events-none relative h-5 w-5 text-sky-950 stroke-[2.5] transition-transform duration-200 group-hover:scale-110" />
                  </span>
                </LiquidGlassButton>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
