"use client";

import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  FileJson,
  FileSpreadsheet,
  FolderOpen,
  PenSquare,
  Trash2,
} from "lucide-react";
import {
  buildGoogleFormPrefillUrl,
  FORM_FIELDS,
  formatFieldValueForDisplay,
  isFieldFilled,
  SubmissionRecord,
  submissionsToCSV,
} from "@/lib/form-schema";

interface SubmissionsHistoryProps {
  records: SubmissionRecord[];
  onLoadToForm: (record: SubmissionRecord) => void;
  onDeleteRecord: (id: string) => void;
}

function triggerFileDownload(
  content: string,
  fileName: string,
  mimeType: string
) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function SubmissionsHistory({
  records,
  onLoadToForm,
  onDeleteRecord,
}: SubmissionsHistoryProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedJsonId, setExpandedJsonId] = useState<string | null>(null);

  const handleCopyJson = async (record: SubmissionRecord) => {
    try {
      await navigator.clipboard.writeText(
        JSON.stringify(record.values, null, 2)
      );
      setCopiedId(record.id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {}
  };

  const handleDownloadCSV = () => {
    const csv = submissionsToCSV(records);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      csv,
      `supiscina-inteligencia-mercado-${stamp}.csv`,
      "text/csv;charset=utf-8;"
    );
  };

  const handleDownloadJSON = () => {
    const json = JSON.stringify(records, null, 2);
    const stamp = new Date().toISOString().slice(0, 10);
    triggerFileDownload(
      json,
      `supiscina-inteligencia-mercado-${stamp}.json`,
      "application/json;charset=utf-8;"
    );
  };

  if (records.length === 0) {
    return (
      <div className="liquid-glass rounded-[28px] p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/70 border border-white text-sky-600 shadow-xs">
          <FolderOpen className="h-6 w-6" />
        </div>
        <h3 className="mt-3 text-sm font-bold text-slate-900">
          Aún no hay reportes guardados
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          Llena el formulario de Inteligencia de Mercado con tu voz y presiona
          &ldquo;Enviar a Google Forms y Guardar&rdquo; para verlos aquí.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="liquid-glass flex flex-wrap items-center justify-between gap-2 rounded-full px-4 py-2.5">
        <div className="text-xs font-medium text-slate-600 pl-1">
          Total:{" "}
          <strong className="font-bold text-slate-900">
            {records.length} {records.length === 1 ? "reporte" : "reportes"}
          </strong>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadCSV}
            className="liquid-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-emerald-800"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            Exportar CSV
          </button>
          <button
            type="button"
            onClick={handleDownloadJSON}
            className="liquid-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-900"
          >
            <Download className="h-3.5 w-3.5 text-sky-600" />
            JSON
          </button>
        </div>
      </div>

      <div className="space-y-3.5">
        {records.map((rec) => {
          const primaryTitle =
            formatFieldValueForDisplay(rec.values.nombreClienteSap) ||
            formatFieldValueForDisplay(rec.values.competencia) ||
            "Reporte de Mercado";
          const secondaryParts = [
            formatFieldValueForDisplay(rec.values.ciudad),
            formatFieldValueForDisplay(rec.values.comercial),
          ].filter(Boolean);
          const secondaryTitle =
            secondaryParts.join(" • ") || "Inteligencia de Mercado";
          const isJsonOpen = expandedJsonId === rec.id;
          const prefillUrl =
            rec.googleFormPrefillUrl || buildGoogleFormPrefillUrl(rec.values);

          return (
            <article
              key={rec.id}
              className="liquid-glass rounded-[28px] p-4 sm:p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        rec.googleFormSubmitted
                          ? "bg-emerald-500/15 text-emerald-800 border border-emerald-400/40"
                          : "bg-sky-500/15 text-sky-900 border border-sky-300/50"
                      }`}
                    >
                      {rec.googleFormSubmitted
                        ? "Enviado directo a Google Forms"
                        : "Listo para Google Forms"}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 leading-snug">
                    {primaryTitle}
                  </h3>
                  <p className="text-xs font-semibold text-sky-700">
                    {secondaryTitle}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {new Date(rec.createdAt).toLocaleString("es-EC", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyJson(rec)}
                    title="Copiar JSON"
                    className="liquid-btn-secondary flex h-8 w-8 items-center justify-center rounded-full text-slate-600"
                  >
                    {copiedId === rec.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedJsonId(isJsonOpen ? null : rec.id)
                    }
                    title="Ver JSON estructurado"
                    className={`liquid-btn-secondary flex h-8 w-8 items-center justify-center rounded-full ${
                      isJsonOpen
                        ? "text-sky-700 ring-2 ring-sky-400/40"
                        : "text-slate-600"
                    }`}
                  >
                    <FileJson className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onLoadToForm(rec)}
                    title="Cargar en formulario para editar con voz"
                    className="liquid-btn-secondary flex h-8 w-8 items-center justify-center rounded-full text-slate-600 hover:text-sky-700"
                  >
                    <PenSquare className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(rec.id)}
                    title="Eliminar reporte"
                    className="liquid-btn-secondary flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="mt-3">
                <a
                  href={prefillUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="liquid-btn-secondary inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold text-sky-900"
                >
                  <ExternalLink className="h-3.5 w-3.5 text-sky-600" />
                  Abrir pre-llenado en Google Forms
                </a>
              </div>

              <dl className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5 border-t border-white/70 pt-3.5 text-xs">
                {FORM_FIELDS.filter(
                  (f) =>
                    f.key !== "nombreClienteSap" &&
                    isFieldFilled(rec.values[f.key])
                ).map((field) => (
                  <div
                    key={field.key}
                    className={
                      field.type === "textarea" || field.type === "multiselect"
                        ? "sm:col-span-2"
                        : "col-span-1"
                    }
                  >
                    <dt className="text-[11px] font-medium text-slate-500">
                      {field.label}
                    </dt>
                    <dd className="font-medium text-slate-800">
                      {formatFieldValueForDisplay(rec.values[field.key])}
                    </dd>
                  </div>
                ))}
              </dl>

              {isJsonOpen && (
                <pre className="liquid-glass-dark mt-3.5 overflow-x-auto rounded-2xl p-3.5 text-[11px] leading-relaxed text-cyan-200">
                  {JSON.stringify(rec.values, null, 2)}
                </pre>
              )}
            </article>
          );
        })}
      </div>
    </div>
  );
}
