"use client";

import React, { useCallback, useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  History,
} from "lucide-react";
import {
  createEmptyFormValues,
  FormValues,
  SubmissionRecord,
  TranscriptEntry,
} from "@/lib/form-schema";
import { RecordedAudio } from "@/hooks/useAudioRecorder";
import { DynamicVoiceForm } from "@/components/DynamicVoiceForm";
import { VoiceRecorderDock } from "@/components/VoiceRecorderDock";

// Carga diferida de módulos secundarios y WebGL2 para acelerar First Contentful Paint en móviles
const SubmissionsHistory = dynamic(
  () =>
    import("@/components/SubmissionsHistory").then(
      (mod) => mod.SubmissionsHistory
    ),
  { ssr: false }
);

const SuPiscinaGlassIntro = dynamic(
  () =>
    import("@/components/SuPiscinaGlassIntro").then(
      (mod) => mod.SuPiscinaGlassIntro
    ),
  { ssr: false }
);

const STORAGE_RECORDS_KEY = "voicecaption_submissions_v1";
const STORAGE_DRAFT_KEY = "voicecaption_draft_v1";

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
  const [apiConfigured, setApiConfigured] = useState<boolean | null>(null);
  const [records, setRecords] = useState<SubmissionRecord[]>([]);
  const [showLogoReveal, setShowLogoReveal] = useState(false);
  const [shouldMountIntro, setShouldMountIntro] = useState(false);

  useEffect(() => {
    try {
      if (!sessionStorage.getItem("supiscina_glass_intro_seen_v1")) {
        setShouldMountIntro(true);
      }
    } catch {}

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
    } catch {
      // Ignora almacenamiento corrupto
    }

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

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((current) => (current === msg ? null : current));
    }, 3500);
  }, []);

  const processVoiceOrText = useCallback(
    async (payload: { recording?: RecordedAudio; manualText?: string }) => {
      setIsProcessing(true);
      setApiError(null);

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

  const handleFieldChange = (key: string, nextVal: string) => {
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

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setApiError(null);

    const newRecord: SubmissionRecord = {
      id: `reg-${Date.now()}`,
      createdAt: new Date().toISOString(),
      values: { ...values },
      transcripts: [...transcripts],
    };

    try {
      const updatedList = [newRecord, ...records];
      setRecords(updatedList);
      try {
        localStorage.setItem(STORAGE_RECORDS_KEY, JSON.stringify(updatedList));
      } catch {}

      await fetch("/api/submissions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newRecord),
      }).catch(() => {});

      handleResetForm();
      setActiveTab("history");
      showToast("Registro guardado correctamente");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLoadRecordToForm = (record: SubmissionRecord) => {
    setValues({ ...createEmptyFormValues(), ...record.values });
    setTranscripts(record.transcripts || []);
    setRecentlyUpdated([]);
    setAssistantSummary(
      "Registro cargado. Puedes tocar el micrófono para modificar o añadir información."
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
      {/* El motor WebGL2 del logo solo se descarga si es la primera apertura o si el usuario toca el logo */}
      {(shouldMountIntro || showLogoReveal) && (
        <SuPiscinaGlassIntro
          forceOpen={showLogoReveal}
          onClose={() => {
            setShowLogoReveal(false);
            setShouldMountIntro(false);
          }}
        />
      )}

      {/* Orbes pre-difuminados por gradiente radial (0 costo de filtro Gaussian Blur en GPU móvil) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        <div className="liquid-orb-sky absolute -top-28 -left-24 h-96 w-96 rounded-full" />
        <div className="liquid-orb-cyan absolute top-1/4 -right-28 h-[420px] w-[420px] rounded-full" />
        <div className="liquid-orb-blue absolute -bottom-16 left-1/5 h-96 w-96 rounded-full" />
      </div>

      {/* Cápsula superior flotante estilo iPhone Liquid Glass Island */}
      <header className="sticky top-0 z-30 pt-[max(0.65rem,env(safe-area-inset-top))] px-3">
        <div className="liquid-glass-bar mx-auto flex max-w-xl items-center justify-between gap-2 rounded-full px-3.5 py-2">
          <button
            type="button"
            onClick={() => setShowLogoReveal(true)}
            title="Ver efecto Liquid Glass de SuPiscina"
            className="flex items-center pl-1 rounded-full active:scale-95 transition"
          >
            <Image
              src="/logo-supiscina.png"
              alt="SuPiscina - Servicio y calidad, desde 1976"
              width={126}
              height={44}
              priority
              className="h-9 w-auto object-contain drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]"
            />
          </button>

          {/* Control segmentado Liquid Glass estilo iOS */}
          <nav className="flex items-center rounded-full bg-sky-950/[0.06] p-1 shadow-[inset_0_1px_2px_rgba(15,23,42,0.08)] border border-white/60">
            <button
              type="button"
              onClick={() => setActiveTab("form")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                activeTab === "form"
                  ? "bg-white/95 text-sky-950 shadow-[0_2px_10px_rgba(2,132,199,0.16),inset_0_1px_0_rgba(255,255,255,1)]"
                  : "text-slate-600 hover:text-sky-950"
              }`}
            >
              <ClipboardList className="h-3.5 w-3.5 text-sky-600" />
              Formulario
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("history")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                activeTab === "history"
                  ? "bg-white/95 text-sky-950 shadow-[0_2px_10px_rgba(2,132,199,0.16),inset_0_1px_0_rgba(255,255,255,1)]"
                  : "text-slate-600 hover:text-sky-950"
              }`}
            >
              <History className="h-3.5 w-3.5 text-sky-600" />
              Registros
              {records.length > 0 && (
                <span className="rounded-full bg-sky-500/15 px-1.5 py-0.5 text-[10px] font-bold leading-none text-sky-800">
                  {records.length}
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
                  Edita el archivo{" "}
                  <code className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono">
                    .env.local
                  </code>{" "}
                  con{" "}
                  <code className="rounded-md bg-white/70 px-1.5 py-0.5 font-mono">
                    OPENAI_API_KEY=sk-...
                  </code>{" "}
                  y reinicia el servidor.
                </p>
              </div>
            </div>
          </div>
        )}

        {toastMessage && (
          <div className="liquid-glass flex items-center gap-2.5 rounded-full border-emerald-300/80 bg-emerald-50/75 px-4 py-3 text-xs font-semibold text-emerald-950">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>{toastMessage}</span>
          </div>
        )}

        {apiError && (
          <div className="liquid-glass rounded-[24px] border-rose-300/80 bg-rose-50/75 px-4 py-3.5 text-xs text-rose-950">
            <strong className="font-semibold">Error: </strong>
            {apiError}
          </div>
        )}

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
      </main>

      {activeTab === "form" && (
        <VoiceRecorderDock
          isProcessing={isProcessing}
          onAudioReady={(recording) => processVoiceOrText({ recording })}
        />
      )}
    </div>
  );
}
