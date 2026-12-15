"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  MessageSquareQuote,
  Paperclip,
  RotateCcw,
  Search,
  Send,
  Sparkles,
  X,
} from "lucide-react";
import {
  FORM_FIELDS,
  FORM_SECTIONS,
  FormFieldConfig,
  FormFieldValue,
  FormValues,
  getFormProgress,
  TranscriptEntry,
} from "@/lib/form-schema";
import { playUiFeedback } from "@/lib/voice-sound";

interface DynamicVoiceFormProps {
  values: FormValues;
  recentlyUpdated: string[];
  assistantSummary: string | null;
  transcripts: TranscriptEntry[];
  isProcessing: boolean;
  isSaving: boolean;
  onChangeField: (key: string, value: FormFieldValue) => void;
  onSubmitForm: (e: React.FormEvent) => void;
  onOpenPrefilledGoogleForm: () => void;
  onResetForm: () => void;
  onTryExample: (exampleText: string) => void;
}

const EXAMPLE_SPEECH =
  "Soy de Química Costa en Guayaquil. Estuve en visita cliente con Aquapools y conversé con Roberto Andrade. Encontré que Quimpac está ofreciendo Hipocalcio 70% en presentación granel de origen China, fabricante Sinopec, a un precio de 2,35 por kilo en cantidades entre 1000 y 2000 kilos con condición de pago a 30 días. Me mostró una cotización con fecha de hoy, nivel de confianza 5. Ellos bajaron precios y ofrecen crédito. Veo riesgo porque el competidor bajó precios y guerra de precios, nivel de riesgo 4. Observaciones: cliente pide igualar condiciones para el pedido del mes.";

/**
 * Contador numérico animado suave (ej. 0 -> 16 campos capturados).
 */
function useAnimatedCount(target: number): number {
  const [display, setDisplay] = useState(target);
  const currentRef = useRef(target);

  useEffect(() => {
    const from = currentRef.current;
    if (from === target) return;

    const start = performance.now();
    const duration = 380;
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      const next = Math.round(from + (target - from) * eased);
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [target]);

  return display;
}

function SearchableCombobox({
  field,
  value,
  isUpdated,
  onChange,
}: {
  field: FormFieldConfig;
  value: string;
  isUpdated: boolean;
  onChange: (next: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const options = field.options ?? [];

  const filtered = useMemo(() => {
    const q = query
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .trim()
      .toLowerCase();
    if (!q) return options.slice(0, 60);
    return options
      .filter((opt) =>
        opt
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .includes(q)
      )
      .slice(0, 60);
  }, [options, query]);

  const toggleDropdown = () => {
    void playUiFeedback("tap");
    setOpen((prev) => !prev);
    setQuery("");
  };

  return (
    <div className="relative">
      <div
        className={`flex items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5 text-base transition-all duration-200 ${
          isUpdated ? "liquid-input-ai" : "liquid-input"
        } ${open ? "ring-4 ring-sky-400/20 border-sky-400/70 bg-white/95" : ""}`}
      >
        <button
          type="button"
          onClick={toggleDropdown}
          className="flex-1 text-left truncate min-w-0"
        >
          {value ? (
            <span className="text-slate-900 font-medium">{value}</span>
          ) : (
            <span className="text-slate-400">{field.placeholder}</span>
          )}
        </button>

        <div className="flex items-center gap-1 shrink-0">
          {value && (
            <button
              type="button"
              onClick={() => {
                void playUiFeedback("tap");
                onChange("");
              }}
              aria-label="Limpiar selección"
              className="rounded-full p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700 active:scale-90 transition"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={toggleDropdown}
            aria-label="Abrir lista"
            className="rounded-full p-1 text-slate-500 active:scale-90 transition"
          >
            <ChevronDown
              className={`h-4 w-4 transition-transform duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] ${
                open ? "rotate-180 text-sky-600" : ""
              }`}
            />
          </button>
        </div>
      </div>

      {open && (
        <div className="animate-ios-popover mt-1.5 rounded-2xl border border-white/90 bg-white/95 backdrop-blur-xl p-2 shadow-[0_18px_40px_-10px_rgba(2,132,199,0.28)] z-30">
          <div className="relative mb-2">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              autoFocus
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Filtrar (${options.length} opciones)...`}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/90 pl-9 pr-3 py-2 text-base text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none transition"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <div className="px-3 py-3 text-xs text-slate-500 text-center">
                Sin coincidencias para &ldquo;{query}&rdquo;
              </div>
            ) : (
              filtered.map((opt) => {
                const selected = opt === value;
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => {
                      void playUiFeedback("select");
                      onChange(opt);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs font-medium transition-all duration-150 active:scale-[0.98] ${
                      selected
                        ? "bg-sky-50 text-sky-900 font-bold"
                        : "text-slate-700 hover:bg-sky-50/50 hover:pl-3.5"
                    }`}
                  >
                    <span className="leading-snug">{opt}</span>
                    {selected && (
                      <Check className="h-3.5 w-3.5 text-sky-600 shrink-0 animate-ai-badge" />
                    )}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function DynamicVoiceForm({
  values,
  recentlyUpdated,
  assistantSummary,
  transcripts,
  isProcessing,
  isSaving,
  onChangeField,
  onSubmitForm,
  onOpenPrefilledGoogleForm,
  onResetForm,
  onTryExample,
}: DynamicVoiceFormProps) {
  const [showTranscripts, setShowTranscripts] = useState(false);
  const [otherRadioActive, setOtherRadioActive] = useState<
    Record<string, boolean>
  >({});
  const progress = getFormProgress(values);
  const animatedFilled = useAnimatedCount(progress.filled);

  const renderFieldControl = (field: FormFieldConfig) => {
    const rawVal = values[field.key];
    const strVal = Array.isArray(rawVal) ? "" : String(rawVal ?? "");
    const arrVal = Array.isArray(rawVal) ? rawVal : [];
    const isUpdated = recentlyUpdated.includes(field.key);

    const baseInputClasses = `w-full rounded-2xl px-3.5 py-2.5 text-base text-slate-900 placeholder:text-slate-400 ${
      isUpdated ? "liquid-input-ai" : "liquid-input"
    }`;

    if (field.type === "combobox") {
      return (
        <div className={isUpdated ? "ai-shimmer-wrap" : ""}>
          <SearchableCombobox
            field={field}
            value={strVal}
            isUpdated={isUpdated}
            onChange={(next) => onChangeField(field.key, next)}
          />
        </div>
      );
    }

    if (field.type === "select" && field.options) {
      return (
        <div className={`relative ${isUpdated ? "ai-shimmer-wrap" : ""}`}>
          <select
            id={field.key}
            value={strVal}
            onChange={(e) => {
              void playUiFeedback("select");
              onChangeField(field.key, e.target.value);
            }}
            className={`${baseInputClasses} appearance-none pr-9`}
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

    if (field.type === "radio" && field.options) {
      const isCustomOther =
        Boolean(field.hasOther) &&
        ((strVal !== "" && !field.options.includes(strVal)) ||
          Boolean(otherRadioActive[field.key]));

      return (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {field.options.map((opt) => {
              const selected = strVal === opt && !otherRadioActive[field.key];
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => {
                    void playUiFeedback("select");
                    setOtherRadioActive((p) => ({ ...p, [field.key]: false }));
                    onChangeField(field.key, selected ? "" : opt);
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
                    selected
                      ? "bg-sky-600 text-white -translate-y-0.5 shadow-[0_6px_14px_rgba(2,132,199,0.32)] border border-sky-400"
                      : isUpdated
                      ? "bg-emerald-50/80 text-slate-700 border border-emerald-300 hover:-translate-y-0.5"
                      : "bg-white/65 text-slate-700 border border-white/90 hover:bg-white/90 hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
                  }`}
                >
                  {opt}
                </button>
              );
            })}

            {field.hasOther && (
              <button
                type="button"
                onClick={() => {
                  void playUiFeedback("select");
                  const nextActive = !isCustomOther;
                  setOtherRadioActive((p) => ({
                    ...p,
                    [field.key]: nextActive,
                  }));
                  if (!nextActive) {
                    onChangeField(field.key, "");
                  } else if (field.options?.includes(strVal)) {
                    onChangeField(field.key, "");
                  }
                }}
                className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
                  isCustomOther
                    ? "bg-sky-600 text-white -translate-y-0.5 shadow-[0_6px_14px_rgba(2,132,199,0.32)] border border-sky-400"
                    : "bg-white/65 text-slate-700 border border-white/90 hover:bg-white/90 hover:-translate-y-0.5"
                }`}
              >
                Otro...
              </button>
            )}
          </div>

          {isCustomOther && (
            <input
              type="text"
              value={field.options.includes(strVal) ? "" : strVal}
              onChange={(e) =>
                onChangeField(field.key, e.target.value.toUpperCase())
              }
              placeholder="ESPECIFICAR OTRO EN MAYÚSCULAS..."
              className={`${baseInputClasses} animate-ios-popover`}
            />
          )}
        </div>
      );
    }

    if (field.type === "multiselect" && field.options) {
      const standardSelected = arrVal.filter((v) => field.options?.includes(v));
      const customValues = arrVal.filter((v) => !field.options?.includes(v));
      const customStr = customValues.join(", ");

      const toggleOption = (opt: string) => {
        void playUiFeedback("select");
        const exists = arrVal.includes(opt);
        const next = exists
          ? arrVal.filter((item) => item !== opt)
          : [...arrVal, opt];
        onChangeField(field.key, next);
      };

      const updateCustomOther = (rawOther: string) => {
        const upper = rawOther.toUpperCase();
        const next = upper.trim()
          ? [...standardSelected, upper]
          : [...standardSelected];
        onChangeField(field.key, next);
      };

      return (
        <div className="space-y-2">
          <div className="flex flex-wrap gap-1.5">
            {field.options.map((opt) => {
              const checked = arrVal.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-90 ${
                    checked
                      ? "bg-sky-600 text-white -translate-y-0.5 shadow-[0_6px_14px_rgba(2,132,199,0.3)] border border-sky-400"
                      : isUpdated
                      ? "bg-emerald-50/80 text-slate-700 border border-emerald-300 hover:-translate-y-0.5"
                      : "bg-white/65 text-slate-700 border border-white/90 hover:bg-white/90 hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
                  }`}
                >
                  {checked && (
                    <Check className="h-3 w-3 stroke-[3] animate-ai-badge" />
                  )}
                  <span>{opt}</span>
                </button>
              );
            })}
          </div>

          {field.hasOther && (
            <input
              type="text"
              value={customStr}
              onChange={(e) => updateCustomOther(e.target.value)}
              placeholder="OTRO (OPCIONAL, EN MAYÚSCULAS)..."
              className={`${baseInputClasses} text-sm`}
            />
          )}
        </div>
      );
    }

    if (field.type === "scale" && field.options) {
      return (
        <div>
          <div className="grid grid-cols-5 gap-2">
            {field.options.map((num) => {
              const selected = strVal === num;
              return (
                <button
                  key={num}
                  type="button"
                  onClick={() => {
                    void playUiFeedback("select");
                    onChangeField(field.key, selected ? "" : num);
                  }}
                  className={`flex h-11 items-center justify-center rounded-2xl text-sm font-bold transition-all duration-200 ease-[cubic-bezier(0.34,1.56,0.64,1)] active:scale-85 ${
                    selected
                      ? "bg-sky-600 text-white -translate-y-0.5 scale-[1.03] shadow-[0_8px_18px_rgba(2,132,199,0.38)] border border-sky-400"
                      : isUpdated
                      ? "liquid-input-ai text-emerald-900 hover:-translate-y-0.5"
                      : "bg-white/70 text-slate-800 border border-white/90 hover:bg-white hover:-translate-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.95)]"
                  }`}
                >
                  {num}
                </button>
              );
            })}
          </div>
          {field.scaleLabels && (
            <div className="mt-1.5 flex items-center justify-between px-1 text-[11px] font-medium text-slate-500">
              <span>{field.scaleLabels.low}</span>
              <span>{field.scaleLabels.mid}</span>
              <span>{field.scaleLabels.high}</span>
            </div>
          )}
        </div>
      );
    }

    if (field.type === "textarea") {
      return (
        <div className={isUpdated ? "ai-shimmer-wrap" : ""}>
          <textarea
            id={field.key}
            rows={3}
            value={strVal}
            placeholder={field.placeholder}
            onChange={(e) =>
              onChangeField(
                field.key,
                field.uppercase ? e.target.value.toUpperCase() : e.target.value
              )
            }
            className={baseInputClasses}
          />
        </div>
      );
    }

    return (
      <div className={isUpdated ? "ai-shimmer-wrap" : ""}>
        <input
          id={field.key}
          type={field.type === "date" ? "date" : "text"}
          inputMode={field.commaDecimal ? "decimal" : "text"}
          value={strVal}
          placeholder={field.placeholder}
          onChange={(e) => {
            let v = e.target.value;
            if (field.commaDecimal) {
              v = v.replace(/\./g, ",");
            } else if (field.uppercase) {
              v = v.toUpperCase();
            }
            onChangeField(field.key, v);
          }}
          className={baseInputClasses}
        />
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Tarjeta compacta de progreso con contador animado y onda de luz */}
      <div className="liquid-glass animate-ios-section rounded-[28px] p-4">
        <div>
          <div className="flex items-center justify-between text-xs font-medium text-slate-600 mb-2">
            <span>
              Campos capturados:{" "}
              <strong className="inline-block min-w-[1.1rem] text-center font-bold text-slate-900 tabular-nums">
                {animatedFilled}
              </strong>{" "}
              de {progress.total}
            </span>
            <span
              className={`transition-all duration-300 ${
                progress.filled > 0
                  ? "rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-semibold text-emerald-800 border border-emerald-400/30"
                  : "rounded-full bg-sky-500/12 px-2.5 py-0.5 font-semibold text-sky-900 border border-white/70"
              }`}
            >
              {progress.filled > 0 ? "Listo para enviar" : "Esperando dictado"}
            </span>
          </div>

          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-900/[0.06] p-0.5 shadow-[inset_0_1px_2px_rgba(15,23,42,0.1)]">
            <div
              style={{
                width: `${Math.max(
                  progress.percent,
                  progress.filled > 0 ? 8 : 0
                )}%`,
              }}
              className={`relative h-full overflow-hidden rounded-full bg-gradient-to-r from-sky-600 via-sky-400 to-cyan-300 shadow-[0_0_10px_rgba(14,165,233,0.45)] transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                progress.filled > 0 ? "progress-sheen" : ""
              }`}
            />
          </div>
        </div>
      </div>

      {progress.filled === 0 && transcripts.length === 0 && (
        <div
          style={{ animationDelay: "40ms" }}
          className="liquid-glass animate-ios-section rounded-[28px] p-4"
        >
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-sky-700">
            <Sparkles className="h-4 w-4" />
            <span>Ejemplo de dictado comercial</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
            Toca el botón circular del micrófono abajo a la derecha y habla de
            corrido. La IA seleccionará el cliente SAP, competidor, mayúsculas y
            precio con coma automáticamente:
          </p>
          <blockquote className="mt-2.5 rounded-2xl bg-white/55 border border-white/80 p-3 text-xs italic leading-relaxed text-slate-700 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
            &ldquo;{EXAMPLE_SPEECH}&rdquo;
          </blockquote>
          <button
            type="button"
            disabled={isProcessing}
            onClick={() => {
              void playUiFeedback("tap");
              onTryExample(EXAMPLE_SPEECH);
            }}
            className="liquid-btn-secondary mt-3 inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-800 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5 text-sky-600" />
            Probar ejemplo con IA
          </button>
        </div>
      )}

      {assistantSummary && (
        <div className="liquid-glass animate-dynamic-toast flex items-start gap-2.5 rounded-[24px] border-emerald-300/75 bg-emerald-50/60 p-3.5 text-xs text-emerald-950">
          <Sparkles className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5 animate-ai-badge" />
          <div className="flex-1 font-medium leading-relaxed">
            {assistantSummary}
          </div>
        </div>
      )}

      {transcripts.length > 0 && (
        <div className="liquid-glass animate-ios-section rounded-[26px] overflow-hidden">
          <button
            type="button"
            onClick={() => {
              void playUiFeedback("tap");
              setShowTranscripts((prev) => !prev);
            }}
            className="flex w-full items-center justify-between px-4 py-3.5 text-left text-xs font-semibold text-slate-800 hover:bg-white/35 active:bg-white/50 transition"
          >
            <span className="inline-flex items-center gap-2">
              <MessageSquareQuote className="h-4 w-4 text-sky-600" />
              Transcripción capturada ({transcripts.length}{" "}
              {transcripts.length === 1 ? "grabación" : "grabaciones"})
            </span>
            {showTranscripts ? (
              <ChevronUp className="h-4 w-4 text-slate-500 transition-transform" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-500 transition-transform" />
            )}
          </button>

          {showTranscripts && (
            <div className="animate-ios-popover divide-y divide-white/60 border-t border-white/70 bg-white/35 px-4 py-2">
              {transcripts.map((entry, idx) => (
                <div key={entry.id} className="py-2.5 text-xs">
                  <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 mb-1">
                    <span>
                      Toma #{idx + 1} •{" "}
                      {new Date(entry.timestamp).toLocaleTimeString("es-EC", {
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

      {/* Las 4 secciones con entrada escalonada y elevación de cristal al enfocar */}
      <form onSubmit={onSubmitForm} className="space-y-4">
        {FORM_SECTIONS.map((section, sectionIdx) => {
          const sectionFields = FORM_FIELDS.filter(
            (f) => f.section === section.id
          );

          return (
            <section
              key={section.id}
              style={{ animationDelay: `${(sectionIdx + 1) * 55}ms` }}
              className="liquid-glass liquid-glass-interactive animate-ios-section rounded-[28px] p-4 sm:p-5"
            >
              <div className="mb-4 border-b border-white/70 pb-2.5">
                <h3 className="text-[15px] font-bold tracking-tight text-slate-900">
                  {section.title}
                </h3>
                <p className="text-xs text-slate-500">{section.description}</p>
              </div>

              {section.id === "evidencia" && (
                <div className="mb-3.5 flex items-start gap-2.5 rounded-2xl bg-sky-50/70 border border-white/85 p-3 text-xs text-sky-950">
                  <Paperclip className="h-4 w-4 text-sky-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    <strong>Adjuntar archivos / fotos:</strong> Al tocar{" "}
                    <em>Enviar a Google Forms</em> podrás adjuntar fotos de
                    facturas o cotizaciones directamente en el selector oficial
                    de Google Drive con todos estos datos ya pre-llenados.
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {sectionFields.map((field) => {
                  const updateIdx = recentlyUpdated.indexOf(field.key);
                  const isUpdated = updateIdx !== -1;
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
                        </label>
                        {isUpdated && (
                          <span
                            style={{
                              animationDelay: `${Math.min(updateIdx * 45, 450)}ms`,
                            }}
                            className="animate-ai-badge inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-400/40 px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-[inset_0_1px_0_rgba(255,255,255,0.7)]"
                          >
                            <Sparkles className="h-2.5 w-2.5" />
                            IA
                          </span>
                        )}
                      </div>
                      {renderFieldControl(field)}
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="submit"
            disabled={!progress.isReadyToSubmit || isSaving || isProcessing}
            className={`flex w-full items-center justify-center gap-2 rounded-full px-5 py-3.5 text-sm font-semibold transition ${
              progress.isReadyToSubmit
                ? "liquid-btn-emerald text-white"
                : "liquid-glass text-slate-400 cursor-not-allowed opacity-80"
            }`}
          >
            {progress.isReadyToSubmit ? (
              <Send className="h-4 w-4" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>
              {isSaving
                ? "Enviando a Google Forms..."
                : progress.isReadyToSubmit
                ? "Enviar a Google Forms y Guardar"
                : "Dicta o llena al menos un campo para enviar"}
            </span>
          </button>

          {progress.filled > 0 && (
            <div className="animate-ios-popover flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  void playUiFeedback("tap");
                  onOpenPrefilledGoogleForm();
                }}
                className="liquid-btn-secondary flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-sky-900"
              >
                <ExternalLink className="h-3.5 w-3.5 text-sky-600" />
                Abrir en Google Forms (adjuntar foto)
              </button>

              <button
                type="button"
                onClick={() => {
                  void playUiFeedback("tap");
                  onResetForm();
                }}
                className="liquid-btn-secondary inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-xs font-semibold text-slate-700"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Limpiar
              </button>
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
