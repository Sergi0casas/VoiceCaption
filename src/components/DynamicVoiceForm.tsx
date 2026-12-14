"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  MessageSquareQuote,
  RotateCcw,
  Save,
  Sparkles,
} from "lucide-react";
import {
  FORM_FIELDS,
  FORM_SECTIONS,
  FormFieldConfig,
  FormValues,
  getFormProgress,
  TranscriptEntry,
} from "@/lib/form-schema";

interface DynamicVoiceFormProps {
  values: FormValues;
  recentlyUpdated: string[];
  assistantSummary: string | null;
  transcripts: TranscriptEntry[];
  isProcessing: boolean;
  isSaving: boolean;
  onChangeField: (key: string, value: string) => void;
  onSubmitForm: (e: React.FormEvent) => void;
  onResetForm: () => void;
  onTryExample: (exampleText: string) => void;
}

const EXAMPLE_SPEECH =
  "Hoy visité a Laura Gómez del Hotel Miramar en Cartagena, su celular es 310 555 8920 y su correo es laura arroba hotelmiramar punto com. Fue una primera visita, tiene un interés alto en bomba de calor, filtro de arena y químicos de mantenimiento con un presupuesto estimado de 4200 dólares. Quedamos en enviarle la cotización formal mañana y agendar visita técnica.";

export function DynamicVoiceForm({
  values,
  recentlyUpdated,
  assistantSummary,
  transcripts,
  isProcessing,
  isSaving,
  onChangeField,
  onSubmitForm,
  onResetForm,
  onTryExample,
}: DynamicVoiceFormProps) {
  const [showTranscripts, setShowTranscripts] = useState(false);
  const progress = getFormProgress(values);

  const renderInput = (field: FormFieldConfig) => {
    const val = values[field.key] ?? "";
    const isUpdated = recentlyUpdated.includes(field.key);

    const baseClasses = `w-full rounded-2xl px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 ${
      isUpdated ? "liquid-input-ai" : "liquid-input"
    }`;

    if (field.type === "select" && field.options) {
      return (
        <div className="relative">
          <select
            id={field.key}
            value={val}
            onChange={(e) => onChangeField(field.key, e.target.value)}
            className={`${baseClasses} appearance-none pr-9`}
          >
            <option value="">{field.placeholder}</option>
            {field.options.map((opt) => (
              <option key={opt} value={opt}>
                {opt}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
        </div>
      );
    }

    if (field.type === "textarea") {
      return (
        <textarea
          id={field.key}
          rows={3}
          value={val}
          placeholder={field.placeholder}
          onChange={(e) => onChangeField(field.key, e.target.value)}
          className={baseClasses}
        />
      );
    }

    return (
      <input
        id={field.key}
        type={field.type}
        inputMode={
          field.type === "tel"
            ? "tel"
            : field.type === "number"
            ? "decimal"
            : field.type === "email"
            ? "email"
            : "text"
        }
        value={val}
        placeholder={field.placeholder}
        onChange={(e) => onChangeField(field.key, e.target.value)}
        className={baseClasses}
      />
    );
  };

  return (
    <div className="space-y-4">
      {/* Tarjeta Liquid Glass de progreso y campos pendientes */}
      <div className="liquid-glass rounded-[28px] p-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2.5">
          <span>
            Completado:{" "}
            <strong className="font-bold text-slate-900">
              {progress.filled}
            </strong>{" "}
            / {progress.total} campos
          </span>
          <span
            className={
              progress.isReadyToSubmit
                ? "rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-800 border border-emerald-400/30"
                : "rounded-full bg-sky-500/12 px-2.5 py-0.5 font-semibold text-sky-900 border border-white/70"
            }
          >
            {progress.isReadyToSubmit
              ? "Listo para guardar"
              : `Faltan ${progress.missingRequired.length} obligatorios`}
          </span>
        </div>

        {/* Tubo de progreso translúcido con brillo líquido */}
        <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/[0.06] p-0.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.1)]">
          <div
            style={{ width: `${Math.max(progress.percent, progress.filled > 0 ? 6 : 0)}%` }}
            className={`h-full rounded-full transition-all duration-500 ${
              progress.isReadyToSubmit
                ? "bg-gradient-to-r from-emerald-500 to-teal-400 shadow-[0_0_10px_rgba(16,185,129,0.5)]"
                : "bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 shadow-[0_0_10px_rgba(14,165,233,0.45)]"
            }`}
          />
        </div>

        {progress.missingRequired.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-medium text-slate-500 mr-0.5">
              Faltan por dictar:
            </span>
            {progress.missingRequired.map((f) => (
              <label
                key={f.key}
                htmlFor={f.key}
                className="cursor-pointer rounded-full bg-white/65 border border-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-sky-900 shadow-[0_2px_6px_rgba(2,132,199,0.08),inset_0_1px_0_rgba(255,255,255,0.9)] active:scale-95 transition"
              >
                {f.label}
              </label>
            ))}
          </div>
        )}
      </div>

      {/* Tarjeta Liquid Glass de sugerencia cuando el formulario está en blanco */}
      {progress.filled === 0 && transcripts.length === 0 && (
        <div className="liquid-glass rounded-[28px] p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            <Sparkles className="h-4 w-4" />
            <span>¿Cómo hablarle a la app?</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Habla con naturalidad. Si te falta algún dato, vuelve a tocar el
            micrófono después para agregarlo o corregirlo:
          </p>
          <blockquote className="mt-2.5 rounded-2xl bg-white/55 border border-white/80 p-3 text-xs italic leading-relaxed text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            &ldquo;{EXAMPLE_SPEECH}&rdquo;
          </blockquote>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => onTryExample(EXAMPLE_SPEECH)}
            className="liquid-btn-secondary mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-800 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
            Simular este dictado con IA
          </button>
        </div>
      )}

      {/* Resumen inteligente devuelto por la IA */}
      {assistantSummary && (
        <div className="liquid-glass flex items-start gap-2.5 rounded-[24px] border-emerald-300/75 bg-emerald-50/60 p-3.5 text-xs text-emerald-950">
          <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          <div className="flex-1 font-medium leading-relaxed">
            {assistantSummary}
          </div>
        </div>
      )}

      {/* Historial colapsable de transcripciones en cristal líquido */}
      {transcripts.length > 0 && (
        <div className="liquid-glass rounded-[26px] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowTranscripts((prev) => !prev)}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-semibold text-slate-800 hover:bg-white/30 transition"
          >
            <span className="inline-flex items-center gap-2">
              <MessageSquareQuote className="h-4 w-4 text-sky-600" />
              Transcripción capturada ({transcripts.length}{" "}
              {transcripts.length === 1 ? "grabación" : "grabaciones"})
            </span>
            {showTranscripts ? (
              <ChevronUp className="h-4 w-4 text-slate-500" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500" />
            )}
          </button>

          {showTranscripts && (
            <div className="divide-y divide-white/60 border-t border-white/70 bg-white/35 px-4 py-2">
              {transcripts.map((entry, idx) => (
                <div key={entry.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                    <span>
                      Toma #{idx + 1} •{" "}
                      {new Date(entry.timestamp).toLocaleTimeString("es-CO", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <span className="text-sky-800">
                      {entry.updatedFields.length} campos actualizados
                    </span>
                  </div>
                  <p className="text-slate-800 leading-relaxed">
                    &ldquo;{entry.text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Secciones del formulario en paneles Liquid Glass */}
      <form onSubmit={onSubmitForm} className="space-y-4">
        {FORM_SECTIONS.map((section) => {
          const sectionFields = FORM_FIELDS.filter(
            (f) => f.section === section.id
          );

          return (
            <section
              key={section.id}
              className="liquid-glass rounded-[28px] p-4 sm:p-5"
            >
              <div className="mb-4 border-b border-white/70 pb-2.5">
                <h2 className="text-[15px] font-bold tracking-tight text-slate-900">
                  {section.title}
                </h2>
                <p className="text-xs text-slate-500">{section.description}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {sectionFields.map((field) => {
                  const isUpdated = recentlyUpdated.includes(field.key);
                  return (
                    <div
                      key={field.key}
                      className={
                        field.halfWidth ? "sm:col-span-1" : "sm:col-span-2"
                      }
                    >
                      <div className="mb-1.5 flex items-center justify-between gap-2 px-0.5">
                        <label
                          htmlFor={field.key}
                          className="text-xs font-semibold text-slate-700"
                        >
                          {field.label}
                          {field.required && (
                            <span className="ml-0.5 text-rose-500">*</span>
                          )}
                        </label>
                        {isUpdated && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]">
                            <Sparkles className="h-2.5 w-2.5" />
                            IA
                          </span>
                        )}
                      </div>
                      {renderInput(field)}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Botones de acción en cápsulas Liquid Glass */}
        <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
          <button
            type="submit"
            disabled={!progress.isReadyToSubmit || isSaving || isProcessing}
            className={`flex flex-1 items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold transition ${
              progress.isReadyToSubmit
                ? "liquid-btn-emerald text-white"
                : "liquid-glass text-slate-400 cursor-not-allowed opacity-80"
            }`}
          >
            {progress.isReadyToSubmit ? (
              <CheckCircle2 className="h-4 w-4" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            <span>
              {isSaving
                ? "Guardando registro..."
                : progress.isReadyToSubmit
                ? "Confirmar y guardar registro"
                : "Completa los campos obligatorios (*)"}
            </span>
          </button>

          {progress.filled > 0 && (
            <button
              type="button"
              onClick={onResetForm}
              className="liquid-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-full px-5 py-3 text-sm font-semibold text-slate-700"
            >
              <RotateCcw className="h-4 w-4" />
              Limpiar
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
