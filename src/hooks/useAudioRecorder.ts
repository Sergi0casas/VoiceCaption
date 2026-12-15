"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { playVoiceCue } from "@/lib/voice-sound";

export interface RecordedAudio {
  blob: Blob;
  file: File;
  mimeType: string;
  durationSec: number;
}

/** Duración máxima de cada grabación; al llegar se detiene y se envía sola. */
export const MAX_RECORDING_SEC = 180;

const MIME_CANDIDATES: Array<{ mime: string; ext: string }> = [
  { mime: "audio/webm;codecs=opus", ext: "webm" },
  { mime: "audio/webm", ext: "webm" },
  { mime: "audio/mp4", ext: "m4a" },
  { mime: "audio/aac", ext: "m4a" },
  { mime: "audio/ogg;codecs=opus", ext: "ogg" },
];

function detectSupportedAudioFormat(): { mime: string; ext: string } {
  if (typeof window === "undefined" || typeof MediaRecorder === "undefined") {
    return { mime: "", ext: "webm" };
  }
  for (const candidate of MIME_CANDIDATES) {
    try {
      if (MediaRecorder.isTypeSupported(candidate.mime)) {
        return candidate;
      }
    } catch {
      // Ignorar errores en implementaciones parciales de navegadores móviles
    }
  }
  return { mime: "", ext: "m4a" };
}

export function useAudioRecorder(
  onRecordingComplete: (recording: RecordedAudio) => void
) {
  const [isRecording, setIsRecording] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [audioLevel, setAudioLevel] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isSecureOrigin, setIsSecureOrigin] = useState(true);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const rafRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);
  const discardRef = useRef(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setIsSecureOrigin(Boolean(window.isSecureContext));
    }
  }, []);

  const cleanupResources = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (wakeLockRef.current) {
      wakeLockRef.current.release().catch(() => {});
      wakeLockRef.current = null;
    }
    setAudioLevel(0);
  }, []);

  useEffect(() => {
    return () => {
      cleanupResources();
    };
  }, [cleanupResources]);

  const startRecording = useCallback(async () => {
    setError(null);
    discardRef.current = false;

    if (
      typeof window === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setError(
        "El navegador bloqueó el micrófono en vivo (en móviles se requiere HTTPS o localhost). Usa el botón 'Capturar audio nativo' debajo."
      );
      return;
    }

    try {
      const cueStartedAt = Date.now();
      void playVoiceCue("start");

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      // Espera a que termine el tono (~150 ms) antes de abrir MediaRecorder para que no quede grabado en el audio
      const remainingCueMs = 165 - (Date.now() - cueStartedAt);
      if (remainingCueMs > 0) {
        await new Promise((resolve) => setTimeout(resolve, remainingCueMs));
      }

      // Mantener la pantalla encendida en móviles mientras la persona habla
      try {
        const navWithWakeLock = navigator as Navigator & {
          wakeLock?: {
            request: (type: "screen") => Promise<{ release: () => Promise<void> }>;
          };
        };
        if (navWithWakeLock.wakeLock) {
          wakeLockRef.current = await navWithWakeLock.wakeLock.request("screen");
        }
      } catch {
        // WakeLock es opcional si el navegador o batería baja lo rechaza
      }

      // Medidor de nivel de voz en tiempo real para feedback visual
      try {
        const AudioContextClass =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextClass) {
          const audioCtx = new AudioContextClass();
          if (audioCtx.state === "suspended") {
            await audioCtx.resume();
          }
          audioCtxRef.current = audioCtx;
          const source = audioCtx.createMediaStreamSource(stream);
          const analyser = audioCtx.createAnalyser();
          analyser.fftSize = 256;
          source.connect(analyser);

          const dataArray = new Uint8Array(analyser.frequencyBinCount);
          const updateMeter = () => {
            analyser.getByteFrequencyData(dataArray);
            let sum = 0;
            for (let i = 0; i < dataArray.length; i++) {
              sum += dataArray[i];
            }
            const avg = sum / dataArray.length;
            setAudioLevel(Math.min(1, avg / 95));
            rafRef.current = requestAnimationFrame(updateMeter);
          };
          rafRef.current = requestAnimationFrame(updateMeter);
        }
      } catch {
        // Si el analizador falla en un dispositivo antiguo, la grabación continúa normal
      }

      const { mime, ext } = detectSupportedAudioFormat();
      let recorder: MediaRecorder;
      try {
        // 32 kbps Opus/AAC conserva voz nítida para STT reduciendo ~75% el peso de subida en redes móviles 3G/4G
        recorder = mime
          ? new MediaRecorder(stream, {
              mimeType: mime,
              audioBitsPerSecond: 32000,
            })
          : new MediaRecorder(stream, { audioBitsPerSecond: 32000 });
      } catch {
        recorder = mime
          ? new MediaRecorder(stream, { mimeType: mime })
          : new MediaRecorder(stream);
      }

      chunksRef.current = [];
      startTimeRef.current = Date.now();
      setDurationSec(0);

      recorder.ondataavailable = (event: BlobEvent) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const elapsed = Math.max(
          1,
          Math.round((Date.now() - startTimeRef.current) / 1000)
        );
        const actualMime = recorder.mimeType || mime || "audio/mp4";
        const resolvedExt = actualMime.includes("webm")
          ? "webm"
          : actualMime.includes("ogg")
          ? "ogg"
          : ext;

        const blob = new Blob(chunksRef.current, { type: actualMime });
        cleanupResources();
        setIsRecording(false);

        if (discardRef.current) {
          return;
        }

        if (blob.size < 256) {
          setError("No se capturó audio suficiente. Intenta hablar un poco más.");
          return;
        }

        const file = new File([blob], `voz-${Date.now()}.${resolvedExt}`, {
          type: actualMime,
        });

        onRecordingComplete({
          blob,
          file,
          mimeType: actualMime,
          durationSec: elapsed,
        });
      };

      mediaRecorderRef.current = recorder;
      // Timeslice de 250ms evita blobs vacíos en Safari iOS al detener rápido
      recorder.start(250);
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        const elapsedSec = Math.floor(
          (Date.now() - startTimeRef.current) / 1000
        );
        setDurationSec(Math.min(elapsedSec, MAX_RECORDING_SEC));
        if (elapsedSec >= MAX_RECORDING_SEC && recorder.state !== "inactive") {
          if (timerRef.current) {
            clearInterval(timerRef.current);
            timerRef.current = null;
          }
          recorder.stop();
          void playVoiceCue("stop");
        }
      }, 250);
    } catch (err: unknown) {
      cleanupResources();
      setIsRecording(false);
      const errName = (err as { name?: string })?.name || "";
      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setError(
          "Permiso de micrófono denegado. Habilita el acceso al micrófono en el candado/ajustes del navegador móvil."
        );
      } else if (errName === "NotFoundError") {
        setError("No se detectó ningún micrófono disponible en este dispositivo.");
      } else {
        setError(
          "No fue posible iniciar el micrófono. Verifica que estés usando HTTPS o usa la captura de audio nativa."
        );
      }
    }
  }, [cleanupResources, onRecordingComplete]);

  const stopRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
      void playVoiceCue("stop");
    }
  }, []);

  const cancelRecording = useCallback(() => {
    discardRef.current = true;
    void playVoiceCue("cancel");
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      mediaRecorderRef.current.stop();
    } else {
      cleanupResources();
      setIsRecording(false);
    }
  }, [cleanupResources]);

  return {
    isRecording,
    durationSec,
    audioLevel,
    error,
    isSecureOrigin,
    clearError: () => setError(null),
    startRecording,
    stopRecording,
    cancelRecording,
  };
}
