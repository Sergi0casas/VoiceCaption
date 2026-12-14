export type FieldType =
  | "text"
  | "tel"
  | "email"
  | "number"
  | "date"
  | "select"
  | "textarea";

export type SectionId = "cliente" | "visita" | "notas";

export interface FormSection {
  id: SectionId;
  title: string;
  description: string;
}

export interface FormFieldConfig {
  key: string;
  label: string;
  type: FieldType;
  section: SectionId;
  required: boolean;
  placeholder: string;
  options?: string[];
  aiHint: string;
  halfWidth?: boolean;
}

export const FORM_SECTIONS: FormSection[] = [
  {
    id: "cliente",
    title: "Datos del Cliente",
    description: "Información de contacto de la persona o empresa",
  },
  {
    id: "visita",
    title: "Detalle Comercial",
    description: "Clasificación de la oportunidad, interés y presupuesto",
  },
  {
    id: "notas",
    title: "Acuerdos y Seguimiento",
    description: "Compromisos pactados y observaciones adicionales",
  },
];

/**
 * ESQUEMA CENTRALIZADO DEL FORMULARIO
 * ---------------------------------------------------------------------------
 * Edita, agrega o elimina campos en este arreglo y automáticamente se
 * actualizarán:
 *   1. La interfaz móvil del formulario y sus validaciones
 *   2. El JSON Schema estricto enviado a OpenAI Structured Outputs
 *   3. La exportación a CSV y JSON
 */
export const FORM_FIELDS: FormFieldConfig[] = [
  {
    key: "nombreCliente",
    label: "Nombre del contacto",
    type: "text",
    section: "cliente",
    required: true,
    placeholder: "Ej. Carlos Méndez",
    aiHint: "Nombre y apellido de la persona o cliente mencionado.",
  },
  {
    key: "empresa",
    label: "Empresa, hotel o conjunto",
    type: "text",
    section: "cliente",
    required: true,
    placeholder: "Ej. Hotel Miramar / Conjunto Los Lagos",
    aiHint: "Nombre de la empresa, hotel, club, conjunto residencial o cliente institucional.",
  },
  {
    key: "telefono",
    label: "Teléfono / WhatsApp",
    type: "tel",
    section: "cliente",
    required: false,
    placeholder: "Ej. +57 300 456 7890",
    aiHint:
      "Número telefónico o celular limpio en dígitos (conserva prefijo + si lo menciona).",
    halfWidth: true,
  },
  {
    key: "ciudad",
    label: "Ciudad",
    type: "text",
    section: "cliente",
    required: false,
    placeholder: "Ej. Medellín",
    aiHint: "Ciudad, municipio o zona geográfica del cliente.",
    halfWidth: true,
  },
  {
    key: "email",
    label: "Correo electrónico",
    type: "email",
    section: "cliente",
    required: false,
    placeholder: "Ej. carlos@agrosur.com",
    aiHint:
      "Correo electrónico normalizado en minúsculas (convierte 'arroba' en '@' y 'punto' en '.', sin espacios).",
  },
  {
    key: "tipoInteraccion",
    label: "Tipo de interacción",
    type: "select",
    section: "visita",
    required: true,
    placeholder: "Selecciona una opción",
    options: [
      "Primera visita",
      "Seguimiento",
      "Demostración",
      "Cotización / Propuesta",
      "Cierre / Pedido",
      "Soporte",
    ],
    aiHint:
      "Clasifica el tipo de visita o contacto según el contexto de lo hablado.",
    halfWidth: true,
  },
  {
    key: "nivelInteres",
    label: "Nivel de interés",
    type: "select",
    section: "visita",
    required: true,
    placeholder: "Selecciona nivel",
    options: ["Alto", "Medio", "Bajo"],
    aiHint:
      "Nivel de interés comercial percibido ('muy interesado'/'urgente'/'listo para comprar' -> Alto; 'evaluando'/'dudoso' -> Medio; 'poco interés'/'solo consulta' -> Bajo).",
    halfWidth: true,
  },
  {
    key: "productosInteres",
    label: "Equipos, químicos o servicio",
    type: "text",
    section: "visita",
    required: false,
    placeholder: "Ej. Bomba de calor, filtro de arena, mantenimiento",
    aiHint: "Equipos de piscina, accesorios, productos químicos o servicios solicitados.",
  },
  {
    key: "presupuestoEstimado",
    label: "Presupuesto / Monto estimado (USD)",
    type: "number",
    section: "visita",
    required: false,
    placeholder: "Ej. 4500",
    aiHint:
      "Valor numérico del presupuesto, cotización o pedido sin símbolos de moneda ni separadores de miles (ej. 'cuatro mil quinientos' -> 4500).",
    halfWidth: true,
  },
  {
    key: "fechaSeguimiento",
    label: "Próximo seguimiento",
    type: "date",
    section: "visita",
    required: false,
    placeholder: "YYYY-MM-DD",
    aiHint:
      "Fecha del próximo contacto o reunión en formato ISO YYYY-MM-DD. Si dice expresiones relativas como 'mañana', 'el jueves' o 'la próxima semana', calcúlala usando la fecha actual de referencia.",
    halfWidth: true,
  },
  {
    key: "compromisos",
    label: "Acuerdos y próximos pasos",
    type: "textarea",
    section: "notas",
    required: true,
    placeholder: "Ej. Enviar cotización formal antes del jueves y agendar demo técnica.",
    aiHint:
      "Resumen claro y conciso de los compromisos, tareas pendientes o acuerdos alcanzados.",
  },
  {
    key: "observaciones",
    label: "Observaciones adicionales",
    type: "textarea",
    section: "notas",
    required: false,
    placeholder: "Detalles extra relevantes mencionados durante la conversación...",
    aiHint:
      "Cualquier contexto relevante, objeciones, competencia actual o notas que no encajen en otros campos.",
  },
];

export type FormValues = Record<string, string>;

export interface TranscriptEntry {
  id: string;
  timestamp: string;
  text: string;
  updatedFields: string[];
  durationSec?: number;
}

export interface SubmissionRecord {
  id: string;
  createdAt: string;
  values: FormValues;
  transcripts: TranscriptEntry[];
}

export function createEmptyFormValues(): FormValues {
  const initial: FormValues = {};
  for (const field of FORM_FIELDS) {
    initial[field.key] = "";
  }
  return initial;
}

export function getFormProgress(values: FormValues) {
  const total = FORM_FIELDS.length;
  let filled = 0;
  let requiredTotal = 0;
  let requiredFilled = 0;
  const missingRequired: FormFieldConfig[] = [];

  for (const field of FORM_FIELDS) {
    const val = (values[field.key] ?? "").toString().trim();
    const hasValue = val.length > 0;
    if (hasValue) filled += 1;
    if (field.required) {
      requiredTotal += 1;
      if (hasValue) {
        requiredFilled += 1;
      } else {
        missingRequired.push(field);
      }
    }
  }

  const percent = total > 0 ? Math.round((filled / total) * 100) : 0;
  const isReadyToSubmit = missingRequired.length === 0;

  return {
    total,
    filled,
    requiredTotal,
    requiredFilled,
    missingRequired,
    percent,
    isReadyToSubmit,
  };
}

/**
 * Construye dinámicamente el JSON Schema estricto compatible con
 * OpenAI Structured Outputs (`strict: true`).
 */
export function buildOpenAIExtractionSchema() {
  const fieldProperties: Record<string, unknown> = {};
  const fieldRequired: string[] = [];

  for (const field of FORM_FIELDS) {
    fieldRequired.push(field.key);

    const description = `${field.label}${field.required ? " (OBLIGATORIO)" : " (Opcional)"}: ${field.aiHint}`;

    if (field.type === "select" && field.options && field.options.length > 0) {
      fieldProperties[field.key] = {
        anyOf: [
          {
            type: "string",
            enum: field.options,
          },
          {
            type: "null",
          },
        ],
        description,
      };
    } else if (field.type === "number") {
      fieldProperties[field.key] = {
        type: ["number", "null"],
        description,
      };
    } else {
      fieldProperties[field.key] = {
        type: ["string", "null"],
        description,
      };
    }
  }

  return {
    name: "voice_form_extraction",
    strict: true,
    schema: {
      type: "object",
      additionalProperties: false,
      required: ["fields", "updatedFields", "assistantSummary"],
      properties: {
        fields: {
          type: "object",
          additionalProperties: false,
          required: fieldRequired,
          properties: fieldProperties,
        },
        updatedFields: {
          type: "array",
          description:
            "Claves exactas de los campos que se llenaron por primera vez o cambiaron de valor gracias a esta nueva grabación.",
          items: {
            type: "string",
            enum: FORM_FIELDS.map((f) => f.key),
          },
        },
        assistantSummary: {
          type: "string",
          description:
            "Breve retroalimentación en español (máximo 180 caracteres) indicando cuántos campos se actualizaron y qué campos obligatorios aún faltan por dictar.",
        },
      },
    },
  };
}

/**
 * Exporta una lista de registros a formato CSV (con BOM UTF-8 para Excel).
 */
export function submissionsToCSV(submissions: SubmissionRecord[]): string {
  const escapeCSV = (raw: string) => {
    const cleaned = (raw ?? "").replace(/\r?\n/g, " ");
    if (/[",;]/.test(cleaned)) {
      return `"${cleaned.replace(/"/g, '""')}"`;
    }
    return cleaned;
  };

  const headers = [
    "ID",
    "Fecha Registro",
    ...FORM_FIELDS.map((f) => f.label),
    "Transcripción Completa",
  ];

  const rows = submissions.map((sub) => {
    const fullTranscript = sub.transcripts.map((t) => t.text).join(" | ");
    return [
      escapeCSV(sub.id),
      escapeCSV(new Date(sub.createdAt).toLocaleString("es-CO")),
      ...FORM_FIELDS.map((f) => escapeCSV(sub.values[f.key] ?? "")),
      escapeCSV(fullTranscript),
    ].join(",");
  });

  return "\uFEFF" + [headers.map(escapeCSV).join(","), ...rows].join("\n");
}
