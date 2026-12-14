import { NextRequest, NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { SubmissionRecord } from "@/lib/form-schema";

export const runtime = "nodejs";

const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "submissions.json");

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
    // En entornos serverless de solo lectura (ej. Vercel sin DB externa), el cliente conserva copia en localStorage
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

    const existing = await readServerSubmissions();
    const filtered = existing.filter((item) => item.id !== body.id);
    const updated = [body, ...filtered];
    const savedOnServer = await writeServerSubmissions(updated);

    return NextResponse.json({
      record: body,
      savedOnServer,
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
