"use client";

import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useState,
} from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  AlertTriangle,
  ClipboardList,
  ExternalLink,
  History,
  X,
} from "lucide-react";
import {
  buildGoogleFormPrefillUrl,
  createEmptyFormValues,
  FormFieldValue,
  FormValues,
  SubmissionRecord,
  TranscriptEntry,
} from "@/lib/form-schema";
import { RecordedAudio } from "@/hooks/useAudioRecorder";
import { playUiFeedback } from "@/lib/voice-sound";
import { DynamicVoiceForm } from "@/components/DynamicVoiceForm";
import { VoiceRecorderDock } from "@/components/VoiceRecorderDock";
import { AiEdgeGlow, DrawCheck, RollingText } from "@/components/ui/ios-motion";
import {
  IntroPhase,
  SESSION_INTRO_KEY,
  SuPiscinaGlassIntro,
} from "@/components/SuPiscinaGlassIntro";

const SubmissionsHistory = dynamic(
  () =>
    import("@/components/SubmissionsHistory").then(
      (mod) => mod.SubmissionsHistory
    ),
  { ssr: false }
);

const STORAGE_RECORDS_KEY = "supiscina_market_intel_submissions_v2";
const STORAGE_DRAFT_KEY = "supiscina_market_intel_draft_v2";

function mergeRecordLists(
  localList: SubmissionRecord[],
  serverList: SubmissionRecord[]
): SubmissionRecord[] {
  const map = new Map<string, SubmissionRecord>();
  for (const item of [...serverList, ...localList]) {
    if (item && item.id) {
      map.set(item.id, item);
    }
  }
  return Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"form" | "history">("form");
  const [values, setValues] = useState<FormValues>(() =>
    createEmptyFormValues()
  );
  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>([]);
  const [recentlyUpdated, setRecentlyUpdated] = useState<string[]>([]);
  const [assistantSummary, setAssistantSummary] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [pendingGoogleFormUrl, setPendingGoogleFormUrl] = useState<
    string | null
  >(null);
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  // Inicia en "playing" desde el HTML SSR para que el formulario jamás parpadee antes de la animación
  const [introPhase, setIntroPhase] = useState<IntroPhase>("playing");
  const [isReplayIntro, setIsReplayIntro] = useState(false);
  const [compactHeader, setCompactHeader] = useState(false);

  // Antes del primer repintado del navegador, verifica si ya vio la intro en esta sesión
  useLayoutEffect(() => {
    try {
      if (sessionStorage.getItem(SESSION_INTRO_KEY)) {
        setIntroPhase("done");
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetch("/api/status")
      .then((res) => res.json())
      .then((data) => setApiConfigured(Boolean(data.configured)))
      .catch(() => setApiConfigured(null));

    let localRecords: SubmissionRecord[] = [];
    try {
      const rawSaved = localStorage.getItem(STORAGE_RECORDS_KEY);
      if (rawSaved) {
        const parsed = JSON.parse(rawSaved);
        if (Array.isArray(parsed)) localRecords = parsed;
      }

      const rawDraft = localStorage.getItem(STORAGE_DRAFT_KEY);
      if (rawDraft) {
        const draft = JSON.parse(rawDraft);
        if (draft?.values) {
          setValues((prev) => ({ ...prev, ...draft.values }));
        }
        if (Array.isArray(draft?.transcripts)) {
          setTranscripts(draft.transcripts);
        }
      }
    } catch {}

    setRecords(localRecords);

    fetch("/api/submissions")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data.records)) {
          const merged = mergeRecordLists(localRecords, data.records);
          setRecords(merged);
          try {
            localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(merged));
          } catch {}
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_DRAFT_KEY,
        JSON.stringify({ values, transcripts })
      );
    } catch {}
  }, [values, transcripts]);

  // Barra superior que se compacta al hacer scroll, como las barras Liquid Glass de iOS 26
  useEffect(() => {
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        setCompactHeader(window.scrollY > 28);
      });
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 4500);
  }, []);

  const processVoiceOrText = useCallback(
    async (payload: { recording?: RecordedAudio; manualText?: string }) => {
      setIsProcessing(true);
      setApiError(null);
      setPendingGoogleFormUrl(null);

      try {
        const formData = new FormData();
        if (payload.recording) {
          formData.append("audio", payload.recording.file);
        }
        if (payload.manualText) {
          formData.append("manualText", payload.manualText);
        }
        formData.append("currentValues", JSON.stringify(values));

        const now = new Date();
        const localIsoDate = new Date(
          now.getTime() - now.getTimezoneOffset() * 60000
        )
          .toISOString()
          .slice(0, 10);
        formData.append("clientDate", localIsoDate);

        const response = await fetch("/api/voice-to-form", {
          method: "POST",
          body: formData,
        });

        const data = await response.json();
        if (!response.ok) {
          if (data.code === "MISSING_API_KEY") {
            setApiConfigured(false);
          }
          throw new Error(
            data.error || "No se pudo procesar el dictado en este momento."
          );
        }

        setValues(data.values);
        setRecentlyUpdated(data.updatedFields || []);
        setAssistantSummary(data.assistantSummary || null);
        if ((data.updatedFields || []).length > 0) {
          void playUiFeedback("aiSuccess");
        }

        const newEntry: TranscriptEntry = {
          id: `tr-${Date.now()}`,
          timestamp: new Date().toISOString(),
          text: data.transcript,
          updatedFields: data.updatedFields || [],
          durationSec: payload.recording?.durationSec,
        };
        setTranscripts((prev) => [...prev, newEntry]);
      } catch (err: unknown) {
        setApiError(
          err instanceof Error
            ? err.message
            : "Error inesperado de red al conectar con el servidor."
        );
      } finally {
        setIsProcessing(false);
      }
    },
    [values]
  );

  const handleFieldChange = (key: string, nextVal: FormFieldValue) => {
    setValues((prev) => ({ ...prev, [key]: nextVal }));
    setRecentlyUpdated((prev) => prev.filter((item) => item !== key));
  };

  const handleResetForm = () => {
    setValues(createEmptyFormValues());
    setTranscripts([]);
    setRecentlyUpdated([]);
    setAssistantSummary(null);
    setApiError(null);
    try {
      localStorage.removeItem(STORAGE_DRAFT_KEY);
    } catch {}
  };

  const handleOpenPrefilledGoogleForm = () => {
    const prefillUrl = buildGoogleFormPrefillUrl(values);
    window.open(prefillUrl, "_blank", "noopener,noreferrer");
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setApiError(null);

    const prefillUrl = buildGoogleFormPrefillUrl(values);
    const baseRecord: SubmissionRecord = {
      id: `reg-${Date.now()}`,
      createdAt: new Date().toISOString(),
      values: { ...values },
      transcripts: [...transcripts],
      googleFormPrefillUrl: prefillUrl,
    };

    try {
      let finalRecord = baseRecord;
      let directSuccess = false;

      try {
        const res = await fetch("/api/submissions", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(baseRecord),
        });
        const data = await res.json();
        if (data?.record) {
          finalRecord = data.record;
        }
        directSuccess = Boolean(data?.googleFormSubmitted);
      } catch {
        // Si falla la red local, conserva el respaldo y el enlace pre-llenado
      }

      const updatedList = [finalRecord, ...records];
      setRecords(updatedList);
      try {
        localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(updatedList));
      } catch {}

      handleResetForm();
      setActiveTab("history");

      if (directSuccess) {
        setPendingGoogleFormUrl(null);
        showToast("¡Enviado directamente a Google Forms y guardado!");
      } else {
        // Como el Google Form tiene campo "Adjuntar archivos" (requiere cuenta Google del usuario),
        // mostramos y abrimos el enlace pre-llenado con las 20 respuestas listas para confirmar.
        setPendingGoogleFormUrl(prefillUrl);
        window.open(prefillUrl, "_blank", "noopener,noreferrer");
        showToast("Reporte guardado y pre-llenado listo para Google Forms");
      }
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadRecordToForm = (record: SubmissionRecord) => {
    setValues({ ...createEmptyFormValues(), ...record.values });
    setTranscripts(record.transcripts || []);
    setRecentlyUpdated([]);
    setPendingGoogleFormUrl(null);
    setAssistantSummary(
      "Reporte cargado. Toca el micrófono abajo a la derecha para complementar o corregir datos."
    );
    setActiveTab("form");
  };

  const handleDeleteRecord = async (id: string) => {
    const nextList = records.filter((r) => r.id !== id);
    setRecords(nextList);
    try {
      localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(nextList));
    } catch {}
    await fetch(`/api/submissions?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    }).catch(() => {});
  };

  return (
    <div className="relative min-h-dvh pb-36">
      {/* Animación inicial renderizada desde el primer fotograma SSR (0 ms de flash del formulario) */}
      <AiEdgeGlow active={isProcessing} />

      <SuPiscinaGlassIntro
        phase={introPhase}
        isReplay={isReplayIntro}
        onStartFadeOut={() => setIntroPhase("fading")}
        onFinishClose={() => {
          setIntroPhase("done");
          setIsReplayIntro(false);
        }}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="liquid-orb-sky absolute -top-28 -left-24 h-96 w-96 rounded-full" />
        <div className="liquid-orb-cyan absolute top-1/4 -right-28 h-[420px] w-[420px] rounded-full" />
        <div className="liquid-orb-blue absolute -bottom-16 left-1/5 h-96 w-96 rounded-full" />
      </div>

      {/* El formulario permanece oculto hasta que la animación de SuPiscina inicia su transición */}
      <div
        className={`transition-opacity duration-500 ${
          introPhase === "playing" && !isReplayIntro
            ? "opacity-0 pointer-events-none max-h-dvh overflow-hidden"
            : "opacity-100"
        }`}
      >
        <header className="sticky top-0 z-30 pt-[max(0.65rem,env(safe-area-inset-top))] px-3">
          <div
            className={`liquid-glass-bar mx-auto flex max-w-xl items-center justify-between gap-2 rounded-full px-3.5 transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
              compactHeader ? "py-1 scale-[0.97]" : "py-2"
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setIsReplayIntro(true);
                setIntroPhase("playing");
              }}
              title="Ver efecto Liquid Glass de SuPiscina"
              className="flex items-center pl-1 rounded-full active:scale-95 transition"
            >
            <Image
              src="/logo-supiscina.png"
              alt="SuPiscina - Servicio y calidad, desde 1976"
              width={126}
              height={44}
              priority
              className={`w-auto object-contain drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)] transition-all duration-300 ease-[cubic-bezier(0.32,0.72,0,1)] ${
                compactHeader ? "h-7" : "h-9"
              }`}
            />
          </button>

            <nav className="relative grid grid-cols-2 items-center rounded-full bg-sky-950/[0.06] p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)] border border-white/60">
              {/* Píldora deslizante tipo iOS Segmented Control */}
              <span
                aria-hidden="true"
                style={{
                  transform:
                    activeTab === "form"
                      ? "translateX(0%)"
                      : "translateX(100%)",
                }}
                className="pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-4px)] transition-transform duration-300 ease-[cubic-bezier(0.32,0.72,0,1)]"
              >
                {/* La lente se estira y rebota mientras se desliza (morph de iOS 26) */}
                <span
                  key={activeTab}
                  className="animate-pill-stretch block h-full w-full rounded-full bg-white/95 shadow-[0_2px_10px_rgba(2,132,199,0.16),inset_0_1px_0_rgba(255,255,255,1)]"
                />
              </span>
              <button
                type="button"
                onClick={() => {
                  if (activeTab !== "form") void playUiFeedback("tap");
                  setActiveTab("form");
                }}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-200 active:scale-95 ${
                  activeTab === "form"
                    ? "text-sky-950"
                    : "text-slate-600 hover:text-sky-950"
                }`}
              >
                <ClipboardList
                  key={activeTab === "form" ? "on" : "off"}
                  className={`h-3.5 w-3.5 text-sky-600 ${
                    activeTab === "form" ? "animate-symbol-bounce" : ""
                  }`}
                />
                Formulario
              </button>
              <button
                type="button"
                onClick={() => {
                  if (activeTab !== "history") void playUiFeedback("tap");
                  setActiveTab("history");
                }}
                className={`relative z-10 inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors duration-200 active:scale-95 ${
                  activeTab === "history"
                    ? "text-sky-950"
                    : "text-slate-600 hover:text-sky-950"
                }`}
              >
                <History
                  key={activeTab === "history" ? "on" : "off"}
                  className={`h-3.5 w-3.5 text-sky-600 ${
                    activeTab === "history" ? "animate-symbol-bounce" : ""
                  }`}
                />
                Registros
                {records.length > 0 && (
                  <span className="animate-ai-badge rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-sky-800">
                    <RollingText value={String(records.length)} />
                  </span>
                )}
              </button>
            </nav>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-3.5 pt-4 space-y-4">
        {apiConfigured === false && (
          <div className="liquid-glass rounded-[26px] border-amber-300/70 bg-amber-50/70 p-4 text-xs text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">
                  Configura tu clave de OpenAI para activar la IA
                </p>
                <p className="mt-1 text-amber-900/90 leading-relaxed">
                  Agrega{" "}
                  <code className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono">
                    OPENAI_API_KEY
                  </code>{" "}
                  en tu entorno.
                </p>
              </div>
            </div>
          </div>
        )}

        {toastMessage && (
          <div className="liquid-glass animate-dynamic-toast flex items-center gap-2.5 rounded-full border-emerald-300/80 bg-emerald-50/75 px-4 py-3 text-xs font-semibold text-emerald-950">
            <DrawCheck
              key={toastMessage}
              className="h-[18px] w-[18px] text-emerald-600 shrink-0"
            />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Botón directo a prueba de bloqueo de popups en Safari iOS */}
        {pendingGoogleFormUrl && (
          <div className="liquid-glass rounded-[26px] border-sky-300/80 bg-sky-50/80 p-4 text-xs text-sky-950">
            <div className="flex items-start justify-between gap-2">
              <p className="font-semibold leading-relaxed">
                Tu Google Form incluye carga de archivos a Google Drive, por lo
                que requiere confirmar con tu sesión de Google. Toca abajo para
                abrirlo con <strong>todos tus campos ya llenos</strong>:
              </p>
              <button
                type="button"
                onClick={() => setPendingGoogleFormUrl(null)}
                className="shrink-0 text-sky-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <a
              href={pendingGoogleFormUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="liquid-btn-emerald mt-3 inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-bold text-white"
            >
              <ExternalLink className="h-4 w-4" />
              Confirmar envío en Google Forms
            </a>
          </div>
        )}

        {apiError && (
          <div className="liquid-glass rounded-[24px] border-rose-300/80 bg-rose-50/75 px-4 py-3.5 text-xs text-rose-950">
            <strong className="font-semibold">Error: </strong>
            {apiError}
          </div>
        )}

        <div key={activeTab} className="animate-ios-section">
          {activeTab === "form" ? (
            <DynamicVoiceForm
              values={values}
              recentlyUpdated={recentlyUpdated}
              assistantSummary={assistantSummary}
              transcripts={transcripts}
              isProcessing={isProcessing}
              isSaving={isSaving}
              onChangeField={handleFieldChange}
              onSubmitForm={handleSubmitForm}
              onOpenPrefilledGoogleForm={handleOpenPrefilledGoogleForm}
              onResetForm={handleResetForm}
              onTryExample={(text) => processVoiceOrText({ manualText: text })}
            />
          ) : (
            <SubmissionsHistory
              records={records}
              onLoadToForm={handleLoadRecordToForm}
              onDeleteRecord={handleDeleteRecord}
            />
          )}
        </div>
      </main>

      {activeTab === "form" && (
        <VoiceRecorderDock
          isProcessing={isProcessing}
          onAudioReady={(recording) => processVoiceOrText({ recording })}
        />
      )}
      </div>
    </div>
  );
}
