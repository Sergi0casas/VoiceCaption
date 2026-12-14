import { NextRequest, NextResponse } from "next/server";
import OpenAI, { toFile } from "openai";
import {
  buildOpenAIExtractionSchema,
  createEmptyFormValues,
  FORM_FIELDS,
  FormValues,
  isFieldFilled,
  normalizeFieldValue,
} from "@/lib/form-schema";

export const runtime = "nodejs";

function resolveAudioFormat(file: File): { fileName: string; mimeType: string } {
  const rawType = (file.type || "").toLowerCase();
  const baseMime = rawType.split(";")[0].trim();
  const originalName = (file.name || "").toLowerCase();

  if (baseMime.includes("webm") || originalName.endsWith(".webm")) {
    return { fileName: "dictado.webm", mimeType: "audio/webm" };
  }
  if (
    baseMime.includes("mp4") ||
    baseMime.includes("m4a") ||
    baseMime.includes("aac") ||
    originalName.endsWith(".mp4") ||
    originalName.endsWith(".m4a")
  ) {
    return { fileName: "dictado.m4a", mimeType: "audio/mp4" };
  }
  if (baseMime.includes("ogg") || originalName.endsWith(".ogg")) {
    return { fileName: "dictado.ogg", mimeType: "audio/ogg" };
  }
  if (baseMime.includes("wav") || originalName.endsWith(".wav")) {
    return { fileName: "dictado.wav", mimeType: "audio/wav" };
  }
  if (
    baseMime.includes("mpeg") ||
    baseMime.includes("mp3") ||
    originalName.endsWith(".mp3")
  ) {
    return { fileName: "dictado.mp3", mimeType: "audio/mpeg" };
  }

  return { fileName: "dictado.webm", mimeType: "audio/webm" };
}

async function transcribeMobileAudio(
  openai: OpenAI,
  audioFile: File
): Promise<string> {
  const arrayBuffer = await audioFile.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  if (buffer.byteLength < 256) {
    throw new Error(
      "El clip de audio es demasiado corto o está vacío. Intenta hablar durante al menos 1 segundo."
    );
  }

  const { fileName, mimeType } = resolveAudioFormat(audioFile);
  const uploadable = await toFile(buffer, fileName, { type: mimeType });

  const preferredModel =
    process.env.OPENAI_STT_MODEL?.trim() || "gpt-transcribe";

  const domainPrompt =
    "Reporte comercial en español para Inteligencia de Mercado de SuPiscina en Ecuador. " +
    "Ciudades: Guayaquil, Quito, Cuenca, Manta, Machala, Ambato, Santo Domingo, Samborondón. " +
    "Productos: Hipocalcio 70%, hipoclorito de calcio, TCCA, tricloro, pastillas 200g, pastillas 20g, dicloro, clarificador, alguicida, desengrasante, pH menos, pH más. " +
    "Competidores: Quimpac, Solvesa, Chem Tech, Adisol, Provequim, Disprodquim, Resiquim, Materquim, Produalipac, Dimap.";

  try {
    const response = await openai.audio.transcriptions.create({
      file: uploadable,
      model: preferredModel,
      language: "es",
      prompt: domainPrompt,
    });
    return (response.text || "").trim();
  } catch (err: unknown) {
    const status = (err as { status?: number })?.status;
    if (
      preferredModel !== "gpt-4o-transcribe" &&
      (status === 404 || status === 403 || status === 400)
    ) {
      const fallbackFile = await toFile(buffer, fileName, { type: mimeType });
      const fallback = await openai.audio.transcriptions.create({
        file: fallbackFile,
        model: "gpt-4o-transcribe",
        language: "es",
        prompt: domainPrompt,
      });
      return (fallback.text || "").trim();
    }
    throw err;
  }
}

function valuesAreEqual(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((v, i) => v === b[i]);
  }
  return String(a ?? "") === String(b ?? "");
}

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey || apiKey.includes("tu_clave_aqui")) {
      return NextResponse.json(
        {
          error:
            "Falta configurar OPENAI_API_KEY en las variables de entorno del servidor.",
          code: "MISSING_API_KEY",
        },
        { status: 500 }
      );
    }

    const formData = await req.formData();
    const audioEntry = formData.get("audio");
    const manualText = (formData.get("manualText")?.toString() || "").trim();
    const rawCurrentValues = formData.get("currentValues")?.toString() || "{}";
    const clientDate =
      formData.get("clientDate")?.toString() ||
      new Date().toISOString().slice(0, 10);

    let currentValues: FormValues = createEmptyFormValues();
    try {
      const parsed = JSON.parse(rawCurrentValues);
      if (parsed && typeof parsed === "object") {
        for (const field of FORM_FIELDS) {
          if (field.key in parsed) {
            currentValues[field.key] = normalizeFieldValue(
              field,
              parsed[field.key]
            );
          }
        }
      }
    } catch {
      // Mantiene valores iniciales vacíos
    }

    const openai = new OpenAI({ apiKey });

    let transcript = manualText;
    if (!transcript) {
      if (!audioEntry || !(audioEntry instanceof File)) {
        return NextResponse.json(
          {
            error: "No se recibió ningún archivo de audio ni texto para procesar.",
          },
          { status: 400 }
        );
      }
      transcript = await transcribeMobileAudio(openai, audioEntry);
    }

    if (!transcript) {
      return NextResponse.json(
        {
          error:
            "No se detectó voz clara en la grabación. Acércate al micrófono e inténtalo de nuevo.",
        },
        { status: 422 }
      );
    }

    const llmModel = process.env.OPENAI_LLM_MODEL?.trim() || "gpt-4o-mini";
    const jsonSchema = buildOpenAIExtractionSchema();

    const fieldCatalog = FORM_FIELDS.map((f) => {
      // Solo incrustamos listas cortas en el prompt; las largas (54 ciudades, 222 clientes SAP) ya viven en el JSON Schema enum
      const opts =
        f.options && f.options.length <= 25
          ? ` | Opciones: [${f.options.join(" | ")}]${f.hasOther ? " (+ Otro)" : ""}`
          : f.options
          ? ` | (${f.options.length} opciones exactas en el esquema)`
          : "";
      return `- ${f.key} (${f.label}): ${f.aiHint}${opts}`;
    }).join("\n");

    const referenceDate = new Date(`${clientDate}T12:00:00`);
    const weekdayEs = isNaN(referenceDate.getTime())
      ? ""
      : referenceDate.toLocaleDateString("es-EC", { weekday: "long" });

    const completion = await openai.chat.completions.create({
      model: llmModel,
      temperature: 0.1,
      response_format: {
        type: "json_schema",
        json_schema: jsonSchema,
      },
      messages: [
        {
          role: "system",
          content: `Eres el asistente oficial de Inteligencia de Mercado de SuPiscina.
Fecha actual de referencia: ${clientDate}${weekdayEs ? ` (${weekdayEs})` : ""}.

GUÍA DE CAMPOS DEL FORMULARIO:
${fieldCatalog}

REGLAS OBLIGATORIAS DEL FORMULARIO SUPISCINA:
1. TEXTO EN MAYÚSCULAS: Todos los campos de texto abierto (nombreInformante, nombreProducto, origen, fabricante, observaciones) y cualquier valor personalizado "Otro" DEBEN devolverse en MAYÚSCULAS.
2. PRECIO CON COMA DECIMAL: En "precioPorKg" usa siempre COMA para decimales y sin símbolo de moneda (ej. "2,45" o "1,80"). Si el usuario menciona el precio total de un saco/caneca y su peso en kilos (ej. "caneca de 45 kilos a 108 dólares"), calcula el precio por kg (108 / 45 = "2,40").
3. COINCIDENCIA INTELIGENTE SAP / COMPETENCIA / CIUDAD: Si el vendedor menciona de forma abreviada o hablada un cliente SAP (ej. "Aquapools" -> "AQUAPOOLS S.A.", "Purocloro" -> "PUROCLORO S.A.", "Comermanta" -> "COMERCIAL MOREIRA S.A. COMERMANTA") o un competidor (ej. "Quimpac" -> "QUIMPAC ECUADOR S A QUIMPACSA", "Solvesa" -> "SOLVESA ECUADOR S A"), selecciona el nombre oficial correspondiente del catálogo.
4. FUSIÓN INCREMENTAL:
   - Recibes ESTADO_ACTUAL y NUEVO_DICTADO.
   - Conserva intactos los campos que ya tienen valor en ESTADO_ACTUAL, salvo que NUEVO_DICTADO los corrija explícitamente o aporte elementos nuevos (en campos multiselect o de observaciones integra lo nuevo sin perder lo previo relevante).
   - Si un campo está vacío en ESTADO_ACTUAL y no se menciona ni se infiere claramente del NUEVO_DICTADO, devuelve null (o [] si es multiselect). No inventes información.
5. En "updatedFields" lista únicamente las claves que cambiaron respecto a ESTADO_ACTUAL.`,
        },
        {
          role: "user",
          content: JSON.stringify(
            {
              ESTADO_ACTUAL: currentValues,
              NUEVO_DICTADO: transcript,
            },
            null,
            2
          ),
        },
      ],
    });

    const rawContent = completion.choices[0]?.message?.content;
    if (!rawContent) {
      throw new Error("OpenAI no devolvió contenido estructurado.");
    }

    const parsedResult = JSON.parse(rawContent) as {
      fields: Record<string, unknown>;
      updatedFields: string[];
      assistantSummary: string;
    };

    const mergedValues: FormValues = { ...currentValues };
    const actuallyUpdated: string[] = [];

    for (const field of FORM_FIELDS) {
      const nextNormalized = normalizeFieldValue(
        field,
        parsedResult.fields[field.key]
      );
      const prevVal = currentValues[field.key];

      if (isFieldFilled(nextNormalized)) {
        mergedValues[field.key] = nextNormalized;
        if (!valuesAreEqual(nextNormalized, prevVal)) {
          actuallyUpdated.push(field.key);
        }
      } else if (
        isFieldFilled(prevVal) &&
        parsedResult.updatedFields.includes(field.key)
      ) {
        mergedValues[field.key] = field.type === "multiselect" ? [] : "";
        actuallyUpdated.push(field.key);
      }
    }

    return NextResponse.json({
      transcript,
      values: mergedValues,
      updatedFields: actuallyUpdated,
      assistantSummary: parsedResult.assistantSummary,
    });
  } catch (error: unknown) {
    console.error("[voice-to-form] Error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Ocurrió un error inesperado al procesar el dictado con OpenAI.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
