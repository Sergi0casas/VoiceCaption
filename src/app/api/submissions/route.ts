import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import {
  buildGoogleFormPrefillUrl,
  buildGoogleFormSearchParams,
  GOOGLE_FORM_RESPONSE_URL,
  SubmissionRecord,
} from "@/lib/form-schema";

export const runtime = "nodejs";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "submissions-market-intel.json");

async function readServerSubmissions(): Promise<SubmissionRecord[]> {
  try {
    const content = await fs.readFile(DATA_FILE, "utf-8");
    const parsed = JSON.parse(content);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeServerSubmissions(
  records: SubmissionRecord[]
): Promise<boolean> {
  try {
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(records, null, 2), "utf-8");
    return true;
  } catch {
    return false;
  }
}

/**
 * Intenta enviar directamente el formulario a Google Forms (/formResponse).
 * Si el Google Form tiene activo "Adjuntar archivos" o exige sesión Google (HTTP 401/302 a ServiceLogin),
 * devuelve false para que el móvil abra el enlace pre-llenado con la sesión Google del usuario.
 */
async function tryDirectGoogleFormPost(
  record: SubmissionRecord
): Promise<boolean> {
  try {
    const params = buildGoogleFormSearchParams(record.values, "post");
    const res = await fetch(GOOGLE_FORM_RESPONSE_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: params.toString(),
      redirect: "manual",
    });

    if (res.status === 200) {
      const html = await res.text();
      // Verifica que Google Forms haya registrado la respuesta y no pida login
      if (
        !html.includes("ServiceLogin") &&
        !html.includes("accounts.google.com")
      ) {
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

export async function GET() {
  const records = await readServerSubmissions();
  return NextResponse.json({ records });
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as SubmissionRecord;
    if (!body || !body.id || !body.values) {
      return NextResponse.json(
        { error: "Formato de registro inválido." },
        { status: 400 }
      );
    }

    const prefillUrl = buildGoogleFormPrefillUrl(body.values);
    const googleFormSubmitted = await tryDirectGoogleFormPost(body);

    const enrichedRecord: SubmissionRecord = {
      ...body,
      googleFormSubmitted,
      googleFormPrefillUrl: prefillUrl,
    };

    const existing = await readServerSubmissions();
    const filtered = existing.filter((item) => item.id !== enrichedRecord.id);
    const updated = [enrichedRecord, ...filtered];
    const savedOnServer = await writeServerSubmissions(updated);

    return NextResponse.json({
      record: enrichedRecord,
      savedOnServer,
      googleFormSubmitted,
      requiresBrowserAuth: !googleFormSubmitted,
      prefillUrl,
    });
  } catch {
    return NextResponse.json(
      { error: "No fue posible procesar el registro." },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const id = searchParams.get("id");

  const existing = await readServerSubmissions();
  const nextRecords = id ? existing.filter((r) => r.id !== id) : [];
  const savedOnServer = await writeServerSubmissions(nextRecords);

  return NextResponse.json({ ok: true, savedOnServer });
}
