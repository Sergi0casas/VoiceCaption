import { NextRequest, NextResponse } from "next/server";
import OpenAI, { toFile } from "openai";
import {
  buildOpenAIExtractionSchema,
  createEmptyFormValues,
  FORM_FIELDS,
  FormValues,
} from "@/lib/form-schema";

export const runtime = "nodejs";

/**
 * Normaliza extensión y MIME type provenientes de distintos navegadores móviles
 * (Safari iOS -> audio/mp4 o audio/aac, Chrome Android -> audio/webm;codecs=opus).
 */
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

  // Fallback seguro compatible con la API de transcripción de OpenAI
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
    "Dictado en español para SuPiscina (equipos de piscinas, químicos, mantenimiento y clientes). " +
    "Puede incluir nombres propios, empresas, hoteles, conjuntos, ciudades, teléfonos, correos electrónicos, fechas y montos.";

  try {
    const response = await openai.audio.transcriptions.create({
      file: uploadable,
      model: preferredModel,
      language: "es",
      prompt: domainPrompt,
    });
    return (response.text || "").trim();
  } catch (err: unknown) {
    // Respaldo automático si el proyecto aún no tiene acceso al modelo primario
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

export async function POST(req: NextRequest) {
  try {
    const apiKey = process.env.OPENAI_API_KEY?.trim();
    if (!apiKey || apiKey.includes("tu_clave_aqui")) {
      return NextResponse.json(
        {
          error:
            "Falta configurar OPENAI_API_KEY en el archivo .env.local del servidor.",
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
        currentValues = { ...currentValues, ...parsed };
      }
    } catch {
      // Usa valores vacíos por defecto si el JSON es inválido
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
      const opts = f.options ? ` | Opciones válidas: [${f.options.join(", ")}]` : "";
      const reqTag = f.required ? "OBLIGATORIO" : "OPCIONAL";
      return `- ${f.key} (${f.label} - ${reqTag}): ${f.aiHint}${opts}`;
    }).join("\n");

    const referenceDate = new Date(`${clientDate}T12:00:00`);
    const weekdayEs = isNaN(referenceDate.getTime())
      ? ""
      : referenceDate.toLocaleDateString("es-ES", { weekday: "long" });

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
          content: `Eres un motor experto de autocompletado de formularios por voz en español.
Fecha actual de referencia del usuario: ${clientDate}${weekdayEs ? ` (${weekdayEs})` : ""}.

CATÁLOGO DE CAMPOS:
${fieldCatalog}

REGLAS DE FUSIÓN INCREMENTAL:
1. Recibirás el ESTADO_ACTUAL del formulario y el NUEVO_DICTADO del usuario.
2. Conserva intactos los valores que ya existen en ESTADO_ACTUAL, SALVO que en NUEVO_DICTADO el usuario:
   - aporte información nueva para un campo que estaba vacío,
   - corrija explícitamente un dato previo (ej. "perdón, el presupuesto es 6000", "cambia la ciudad a Bogotá"), o
   - agregue detalles adicionales a campos de notas/acuerdos (en cuyo caso integra ambos de forma limpia y redactada).
3. Si un campo está vacío en ESTADO_ACTUAL y NO se menciona en NUEVO_DICTADO, devuelve null en ese campo. No inventes datos.
4. Normaliza correos hablados ("juan arroba empresa punto com" -> "juan@empresa.com"), números hablados ("cuatro mil quinientos" -> 4500) y fechas relativas ("mañana", "el próximo martes") a formato YYYY-MM-DD.
5. En "updatedFields" incluye ÚNICAMENTE las claves cuyo valor final cambió respecto a ESTADO_ACTUAL.
6. En "assistantSummary" escribe un mensaje corto y útil en español indicando qué se actualizó y, si aún faltan campos OBLIGATORIOS, nómbralos brevemente para que el usuario sepa qué dictar a continuación.`,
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
      fields: Record<string, string | number | null>;
      updatedFields: string[];
      assistantSummary: string;
    };

    const mergedValues: FormValues = { ...currentValues };
    const actuallyUpdated: string[] = [];

    for (const field of FORM_FIELDS) {
      const rawVal = parsedResult.fields[field.key];
      const nextStr =
        rawVal === null || rawVal === undefined ? "" : String(rawVal).trim();
      const prevStr = (currentValues[field.key] ?? "").trim();

      if (nextStr !== "") {
        mergedValues[field.key] = nextStr;
        if (nextStr !== prevStr) {
          actuallyUpdated.push(field.key);
        }
      } else if (
        prevStr !== "" &&
        parsedResult.updatedFields.includes(field.key)
      ) {
        // Permite borrar un campo si el usuario pidió explícitamente limpiarlo
        mergedValues[field.key] = "";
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
