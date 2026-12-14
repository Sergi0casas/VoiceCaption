import {
  CANTIDAD_KG_OPTIONS,
  CIUDAD_OPTIONS,
  CLASIFICACION_OPTIONS,
  CLIENTE_SAP_OPTIONS,
  COMERCIAL_OPTIONS,
  COMO_OBTUVO_OPTIONS,
  COMPETENCIA_OPTIONS,
  CONDICION_PAGO_OPTIONS,
  ESCALA_1_5_OPTIONS,
  GOOGLE_FORM_RESPONSE_URL,
  GOOGLE_FORM_VIEW_URL,
  PRESENTACION_OPTIONS,
  RIESGOS_OPTIONS,
  TIPO_INFORMACION_OPTIONS,
} from "@/lib/supiscina-catalog";

export type FieldType =
  | "text"
  | "date"
  | "select"
  | "combobox"
  | "radio"
  | "multiselect"
  | "scale"
  | "textarea";

export type SectionId = "general" | "mercado" | "riesgos" | "evidencia";

export interface FormSection {
  id: SectionId;
  title: string;
  description: string;
}

export interface FormFieldConfig {
  key: string;
  /** ID numérico de Google Forms: entry.<entryId> */
  entryId: string;
  label: string;
  type: FieldType;
  section: SectionId;
  required: boolean;
  placeholder: string;
  options?: readonly string[];
  /** Permite valor libre en la casilla "Otro:" de Google Forms (__other_option__) */
  hasOther?: boolean;
  /** Convierte automáticamente el texto a MAYÚSCULAS según instrucción del formulario */
  uppercase?: boolean;
  /** Formatea números decimales usando coma (ej. 2,45) */
  commaDecimal?: boolean;
  /** Etiquetas de los extremos para escalas lineales 1..5 */
  scaleLabels?: { low: string; mid: string; high: string };
  aiHint: string;
  halfWidth?: boolean;
}

export const FORM_TITLE = "Inteligencia de Mercado – Supiscina";
export const FORM_DESCRIPTION =
  "Recopilación de información del mercado, precios de la competencia, oportunidades y riesgos obtenidos durante contactos comerciales.";

export const FORM_SECTIONS: FormSection[] = [
  {
    id: "general",
    title: "1. Datos del Contacto Comercial",
    description: "Zona comercial, ciudad, cliente SAP y fuente del contacto",
  },
  {
    id: "mercado",
    title: "2. ¿Qué Información Encontró?",
    description:
      "Textos en MAYÚSCULAS y precios/números con coma decimal (ej. 2,45)",
  },
  {
    id: "riesgos",
    title: "3. Riesgos Detectados",
    description: "Amenazas competitivas y nivel de riesgo de pérdida de negocio",
  },
  {
    id: "evidencia",
    title: "4. Evidencia y Observaciones",
    description: "Notas adicionales y soporte documental para Google Forms",
  },
];

export const FORM_FIELDS: FormFieldConfig[] = [
  // --- SECCIÓN 1: DATOS GENERALES ---
  {
    key: "comercial",
    entryId: "558341688",
    label: "Comercial",
    type: "select",
    section: "general",
    required: false,
    placeholder: "Selecciona zona comercial",
    options: COMERCIAL_OPTIONS,
    aiHint:
      "Zona o área del asesor comercial ('Sierra', 'Oriente' -> 'Quim. Sierra/Oriente'; 'Costa' -> 'Quim. Costa'; 'Gerencia' -> 'Gerencia Comercial - SP').",
    halfWidth: true,
  },
  {
    key: "ciudad",
    entryId: "398607677",
    label: "Ciudad",
    type: "combobox",
    section: "general",
    required: false,
    placeholder: "Buscar ciudad (ej. GUAYAQUIL, QUITO...)",
    options: CIUDAD_OPTIONS,
    aiHint:
      "Ciudad del cliente dentro del catálogo en MAYÚSCULAS. Si menciona una ciudad que no existe en la lista, usa 'OTRO'.",
    halfWidth: true,
  },
  {
    key: "nombreClienteSap",
    entryId: "1608566472",
    label: "Nombre del Cliente (Registrado en SAP)",
    type: "combobox",
    section: "general",
    required: false,
    placeholder: "Buscar entre los 222 clientes SAP...",
    options: CLIENTE_SAP_OPTIONS,
    aiHint:
      "Busca la coincidencia más exacta dentro del listado oficial de clientes registrados en SAP (ej. si dice 'Aquapools' -> 'AQUAPOOLS S.A.', 'Comermanta' -> 'COMERCIAL MOREIRA S.A. COMERMANTA'). Si no coincide con ninguno del listado, devuelve null.",
  },
  {
    key: "nombreInformante",
    entryId: "949256005",
    label: "Nombre de quién nos da la información",
    type: "text",
    section: "general",
    required: false,
    placeholder: "EJ. CARLOS PÉREZ (COMPRAS)",
    uppercase: true,
    aiHint:
      "Nombre (y cargo si se menciona) de la persona que entregó la información, SIEMPRE EN MAYÚSCULAS.",
  },

  // --- SECCIÓN 2: ¿QUÉ INFORMACIÓN ENCONTRÓ? ---
  {
    key: "competencia",
    entryId: "419421480",
    label: "Competencia",
    type: "combobox",
    section: "mercado",
    required: false,
    placeholder: "Buscar competidor (ej. QUIMPAC, SOLVESA...)",
    options: COMPETENCIA_OPTIONS,
    aiHint:
      "Empresa competidora mencionada, mapeada al nombre exacto de la lista (ej. 'Quimpac' -> 'QUIMPAC ECUADOR S A QUIMPACSA', 'Solvesa' -> 'SOLVESA ECUADOR S A', 'Chem Tech' -> 'CHEM TECH S A', 'Adisol' -> 'ADITIVOS SOLVENTES Y SUSTANCIAS QUIMICAS ADISOL CIA LTD').",
  },
  {
    key: "clasificacion",
    entryId: "2031967183",
    label: "Clasificación",
    type: "radio",
    section: "mercado",
    required: false,
    placeholder: "Selecciona clasificación",
    options: CLASIFICACION_OPTIONS,
    aiHint:
      "Clasificación del producto: 'HIPOCALCIO  70%' (hipoclorito de calcio 70%), 'TCCA' (tricloro / ácido tricloroisocianúrico), 'AUXILIARES', 'QUIMICOS' o 'ACCESORIOS'.",
  },
  {
    key: "presentacion",
    entryId: "1367626019",
    label: "Presentación",
    type: "radio",
    section: "mercado",
    required: false,
    placeholder: "Selecciona presentación",
    options: PRESENTACION_OPTIONS,
    hasOther: true,
    aiHint:
      "Presentación del producto. Usa exactamente una de las opciones estándar si coincide (Granel, Bolsa de Kilo, Pastillas 20g, Pastillas 200g, Dicloro, Clarificador, Clarificador + Alguicida, Alguicida, Desengrasante, Ph-Menos, Ph Mas, ACCESORIOS); si menciona otra presentación (ej. 'CANECA 45 KG' o 'SACO 25 KG'), escríbela en MAYÚSCULAS para el campo Otro.",
  },
  {
    key: "nombreProducto",
    entryId: "2100850821",
    label: "Nombre del producto",
    type: "text",
    section: "mercado",
    required: false,
    placeholder: "EJ. HIPOCLORITO DE CALCIO 70% GRANULADO",
    uppercase: true,
    aiHint:
      "Nombre comercial o específico del producto mencionado, SIEMPRE EN MAYÚSCULAS.",
  },
  {
    key: "origen",
    entryId: "1234734566",
    label: "Origen",
    type: "text",
    section: "mercado",
    required: false,
    placeholder: "EJ. CHINA / EEUU / PERÚ",
    uppercase: true,
    halfWidth: true,
    aiHint:
      "País o procedencia de origen del producto (ej. CHINA, ESTADOS UNIDOS, PERÚ, ECUADOR, INDIA), SIEMPRE EN MAYÚSCULAS.",
  },
  {
    key: "fabricante",
    entryId: "2131390831",
    label: "Fabricante",
    type: "text",
    section: "mercado",
    required: false,
    placeholder: "EJ. SINOPEC / AQUAFIT",
    uppercase: true,
    halfWidth: true,
    aiHint: "Nombre de la fábrica o marca fabricante, SIEMPRE EN MAYÚSCULAS.",
  },
  {
    key: "precioPorKg",
    entryId: "555990656",
    label: "Precio por kg (usar coma)",
    type: "text",
    section: "mercado",
    required: false,
    placeholder: "Ej. 2,45",
    commaDecimal: true,
    halfWidth: true,
    aiHint:
      "Precio por kilogramo expresado únicamente con números y COMA decimal, sin símbolo $ (ej. 'dos dólares con cuarenta y cinco' o '2.45' -> '2,45'). Si le dieron precio por caneca/saco y dijo cuántos kilos trae, divide para obtener el precio por kg con coma.",
  },
  {
    key: "fechaInformacion",
    entryId: "1482668871",
    label: "Fecha de la información",
    type: "date",
    section: "mercado",
    required: false,
    placeholder: "YYYY-MM-DD",
    halfWidth: true,
    aiHint:
      "Fecha de la factura, cotización o contacto en formato YYYY-MM-DD. Si dice 'hoy', 'ayer' o 'la semana pasada', calcúlala respecto a la fecha actual.",
  },
  {
    key: "cantidadKg",
    entryId: "1972425588",
    label: "Cantidad Kg.",
    type: "radio",
    section: "mercado",
    required: false,
    placeholder: "Rango en kilos",
    options: CANTIDAD_KG_OPTIONS,
    aiHint:
      "Rango de volumen en kilogramos: '1 - 200', '200 - 500', '500 -1000', '1000 - 2000', o '> 2000'. Si menciona toneladas conviértelas a kilos (1 tonelada = 1000 kg) y elige el rango donde cae.",
  },
  {
    key: "condicionPago",
    entryId: "480069608",
    label: "Condición de pago",
    type: "radio",
    section: "mercado",
    required: false,
    placeholder: "Condición de pago",
    options: CONDICION_PAGO_OPTIONS,
    hasOther: true,
    aiHint:
      "Plazo o condición de pago: usa exactamente 'Anticipado', 'Contado', '30 días' o '60 días' si coincide; si menciona otro plazo (ej. '45 DÍAS', '90 DÍAS'), escríbelo en MAYÚSCULAS.",
  },
  {
    key: "comoObtuvoInfo",
    entryId: "1837442049",
    label: "¿Cómo obtuvo la información?",
    type: "radio",
    section: "mercado",
    required: false,
    placeholder: "Medio de obtención",
    options: COMO_OBTUVO_OPTIONS,
    aiHint:
      "Fuente por la cual se obtuvo el dato: 'Cotización.', 'Lista de precios.', 'Visita Cliente.', 'Fotografía.', 'Competidor.' o 'Conversación  por WhatsApp'.",
  },
  {
    key: "nivelConfianza",
    entryId: "388282457",
    label: "Nivel de confianza",
    type: "scale",
    section: "mercado",
    required: false,
    placeholder: "1 a 5",
    options: ESCALA_1_5_OPTIONS,
    scaleLabels: { low: "Baja (1)", mid: "Media (3)", high: "Alta (5)" },
    aiHint:
      "Escala del '1' al '5' sobre qué tan confiable es el dato ('1'-'2' rumor/baja, '3' media, '4'-'5' alta/vio factura o cotización directa).",
  },
  {
    key: "tipoInformacion",
    entryId: "978643408",
    label: "¿Qué tipo de información obtuvo?",
    type: "multiselect",
    section: "mercado",
    required: false,
    placeholder: "Selecciona una o varias opciones",
    options: TIPO_INFORMACION_OPTIONS,
    hasOther: true,
    aiHint:
      "Lista de hallazgos aplicables (puede elegir varias). Usa exactamente las opciones estándar cuando apliquen: 'Bajó precios.', 'Subió precios.', 'Nuevo producto.', 'Nuevo distribuidor.', 'Problemas de inventario.', 'Entrega rápida.', 'Ofrece crédito.', 'Perdió clientes.', 'Ganó clientes', 'Precio de la competencia', 'Competidor', 'Producto nuevo', 'Marca nueva'. Solo agrega un texto adicional si hay un hallazgo distinto para 'Otro'.",
  },

  // --- SECCIÓN 3: RIESGOS ---
  {
    key: "riesgosSeleccionados",
    entryId: "602208484",
    label: "Seleccione el riesgo",
    type: "multiselect",
    section: "riesgos",
    required: false,
    placeholder: "Selecciona uno o varios riesgos",
    options: RIESGOS_OPTIONS,
    hasOther: true,
    aiHint:
      "Riesgos comerciales detectados (selección múltiple). Opciones estándar exactas: 'Competidor bajó precios.', 'Nuevo importador.', 'Guerra de precios.', 'Disponibilidad'. Solo añade otro string si menciona un riesgo distinto para 'Otro'.",
  },
  {
    key: "nivelRiesgoPerdida",
    entryId: "595736982",
    label: "Nivel Riesgo Pérdida de Negocio",
    type: "scale",
    section: "riesgos",
    required: false,
    placeholder: "1 a 5",
    options: ESCALA_1_5_OPTIONS,
    scaleLabels: { low: "Bajo (1)", mid: "Medio (3)", high: "Alto (5)" },
    aiHint:
      "Escala del '1' al '5' de riesgo de perder el negocio/cliente ('1' bajo, '3' medio, '5' alto/crítico).",
  },

  // --- SECCIÓN 4: EVIDENCIA Y OBSERVACIONES ---
  {
    key: "observaciones",
    entryId: "1973657795",
    label: "Observaciones",
    type: "textarea",
    section: "evidencia",
    required: false,
    placeholder: "DETALLES ADICIONALES EN MAYÚSCULAS...",
    uppercase: true,
    aiHint:
      "Resumen adicional relevante de la conversación, detalles de negociación o contexto extra, REDACTADO EN MAYÚSCULAS.",
  },
];

export type FormFieldValue = string | string[];
export type FormValues = Record<string, FormFieldValue>;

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
  googleFormSubmitted?: boolean;
  googleFormPrefillUrl?: string;
}

export function createEmptyFormValues(): FormValues {
  const initial: FormValues = {};
  for (const field of FORM_FIELDS) {
    initial[field.key] = field.type === "multiselect" ? [] : "";
  }
  return initial;
}

export function isFieldFilled(val: FormFieldValue | undefined): boolean {
  if (Array.isArray(val)) {
    return val.some((item) => (item ?? "").trim().length > 0);
  }
  return ((val ?? "") as string).toString().trim().length > 0;
}

export function formatFieldValueForDisplay(
  val: FormFieldValue | undefined
): string {
  if (Array.isArray(val)) {
    return val.filter((x) => x && x.trim()).join(", ");
  }
  return ((val ?? "") as string).toString();
}

/**
 * Normaliza un valor según las reglas del formulario SuPiscina:
 * - Coincidencia exacta (case-insensitive / sin tildes) contra opciones oficiales
 * - Texto en MAYÚSCULAS en campos abiertos
 * - Números con coma decimal en Precio por kg
 */
export function normalizeSingleValue(
  field: FormFieldConfig,
  raw: string
): string {
  let trimmed = (raw ?? "").trim();
  if (!trimmed) return "";

  if (field.options && field.options.length > 0) {
    const simplify = (s: string) =>
      s
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/\s+/g, " ")
        .replace(/\.$/, "")
        .trim()
        .toLowerCase();

    const target = simplify(trimmed);
    const exactMatch = field.options.find((opt) => opt === trimmed);
    if (exactMatch) return exactMatch;

    const fuzzyMatch = field.options.find((opt) => simplify(opt) === target);
    if (fuzzyMatch) return fuzzyMatch;
  }

  if (field.commaDecimal) {
    // Quita símbolos de moneda y cambia punto decimal por coma
    const numeric = trimmed.replace(/[^0-9.,-]/g, "").replace(/\./g, ",");
    return numeric || trimmed;
  }

  if (field.uppercase || field.hasOther) {
    trimmed = trimmed.toUpperCase();
  }

  return trimmed;
}

export function normalizeFieldValue(
  field: FormFieldConfig,
  raw: unknown
): FormFieldValue {
  if (field.type === "multiselect") {
    const arr = Array.isArray(raw)
      ? raw
      : typeof raw === "string" && raw.trim()
      ? raw.split(",").map((s) => s.trim())
      : [];
    const normalized = arr
      .map((item) => normalizeSingleValue(field, String(item ?? "")))
      .filter((item) => item.length > 0);
    return Array.from(new Set(normalized));
  }

  if (raw === null || raw === undefined) return "";
  return normalizeSingleValue(field, String(raw));
}

export function getFormProgress(values: FormValues) {
  const total = FORM_FIELDS.length;
  let filled = 0;
  let requiredTotal = 0;
  let requiredFilled = 0;
  const missingRequired: FormFieldConfig[] = [];

  for (const field of FORM_FIELDS) {
    const hasValue = isFieldFilled(values[field.key]);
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
  const isReadyToSubmit = filled > 0 && missingRequired.length === 0;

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
 * Construye los parámetros URLSearchParams compatibles tanto con:
 *  - POST directo a /formResponse (incluyendo pageHistory=0,1,2,3 y fvv=1)
 *  - Enlace pre-llenado /viewform?usp=pp_url&...
 */
export function buildGoogleFormSearchParams(
  values: FormValues,
  mode: "post" | "prefill"
): URLSearchParams {
  const params = new URLSearchParams();

  if (mode === "post") {
    params.append("fvv", "1");
    params.append("pageHistory", "0,1,2,3");
  } else {
    params.append("usp", "pp_url");
  }

  for (const field of FORM_FIELDS) {
    const rawVal = values[field.key];
    if (!isFieldFilled(rawVal)) continue;

    const entryKey = `entry.${field.entryId}`;

    if (field.type === "multiselect") {
      const items = Array.isArray(rawVal) ? rawVal : [String(rawVal)];
      let customOtherParts: string[] = [];

      for (const item of items) {
        const trimmed = item.trim();
        if (!trimmed) continue;

        if (field.options && field.options.includes(trimmed)) {
          params.append(entryKey, trimmed);
        } else if (field.hasOther) {
          customOtherParts.push(trimmed);
        } else {
          params.append(entryKey, trimmed);
        }
      }

      if (customOtherParts.length > 0) {
        params.append(entryKey, "__other_option__");
        params.append(
          `${entryKey}.other_option_response`,
          customOtherParts.join(" / ")
        );
      }
      continue;
    }

    const strVal = String(rawVal).trim();
    if (!strVal) continue;

    if (field.type === "date" && mode === "post") {
      // Google Forms /formResponse acepta tanto entry.ID como _year, _month, _day
      const [yyyy, mm, dd] = strVal.split("-");
      if (yyyy && mm && dd) {
        params.append(`${entryKey}_year`, yyyy);
        params.append(`${entryKey}_month`, String(Number(mm)));
        params.append(`${entryKey}_day`, String(Number(dd)));
      }
      params.append(entryKey, strVal);
      continue;
    }

    if (
      field.options &&
      field.options.length > 0 &&
      !field.options.includes(strVal) &&
      field.hasOther
    ) {
      params.append(entryKey, "__other_option__");
      params.append(`${entryKey}.other_option_response`, strVal);
    } else {
      params.append(entryKey, strVal);
    }
  }

  return params;
}

export function buildGoogleFormPrefillUrl(values: FormValues): string {
  const params = buildGoogleFormSearchParams(values, "prefill");
  return `${GOOGLE_FORM_VIEW_URL}?${params.toString()}`;
}

export { GOOGLE_FORM_RESPONSE_URL, GOOGLE_FORM_VIEW_URL };

/**
 * Construye dinámicamente el JSON Schema estricto (`strict: true`) para OpenAI Structured Outputs.
 */
export function buildOpenAIExtractionSchema() {
  const fieldProperties: Record<string, unknown> = {};
  const fieldRequired: string[] = [];

  for (const field of FORM_FIELDS) {
    fieldRequired.push(field.key);

    if (field.type === "multiselect") {
      const optsNote = field.options
        ? ` Opciones estándar exactas: [${field.options.join(" | ")}].`
        : "";
      fieldProperties[field.key] = {
        type: "array",
        description: `${field.label}: ${field.aiHint}${optsNote} Devuelve [] si no se menciona nada.`,
        items: field.hasOther
          ? { type: "string" }
          : {
              type: "string",
              enum: field.options ? [...field.options] : [],
            },
      };
    } else if (
      field.options &&
      field.options.length > 0 &&
      !field.hasOther
    ) {
      fieldProperties[field.key] = {
        anyOf: [
          {
            type: "string",
            enum: [...field.options],
          },
          {
            type: "null",
          },
        ],
        description: `${field.label}: ${field.aiHint}`,
      };
    } else {
      const optsNote =
        field.options && field.hasOther
          ? ` Opciones estándar exactas: [${field.options.join(" | ")}] (o valor en MAYÚSCULAS para 'Otro' si no encaja en ninguna).`
          : "";
      fieldProperties[field.key] = {
        type: ["string", "null"],
        description: `${field.label}: ${field.aiHint}${optsNote}`,
      };
    }
  }

  return {
    name: "supiscina_market_intel_extraction",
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
            "Claves exactas de los campos que se agregaron o cambiaron en esta grabación.",
          items: {
            type: "string",
            enum: FORM_FIELDS.map((f) => f.key),
          },
        },
        assistantSummary: {
          type: "string",
          description:
            "Breve confirmación en español (máximo 180 caracteres) indicando cuántos datos de inteligencia de mercado se capturaron y sugiriendo qué dato clave falta si aplica (ej. precio por kg, competidor o cliente SAP).",
        },
      },
    },
  };
}

/**
 * Exporta los registros guardados a CSV (con BOM UTF-8 para Excel).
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
    "Estado Google Forms",
    ...FORM_FIELDS.map((f) => f.label),
    "Transcripción Completa",
  ];

  const rows = submissions.map((sub) => {
    const fullTranscript = sub.transcripts.map((t) => t.text).join(" | ");
    const gformStatus = sub.googleFormSubmitted
      ? "Enviado directo"
      : "Pre-llenado / Local";
    return [
      escapeCSV(sub.id),
      escapeCSV(new Date(sub.createdAt).toLocaleString("es-EC")),
      escapeCSV(gformStatus),
      ...FORM_FIELDS.map((f) =>
        escapeCSV(formatFieldValueForDisplay(sub.values[f.key]))
      ),
      escapeCSV(fullTranscript),
    ].join(",");
  });

  return "\uFEFF" + [headers.map(escapeCSV).join(","), ...rows].join("\n");
}
