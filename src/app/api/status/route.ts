import { NextResponse } from "next/server";

export async function GET() {
  const rawKey = process.env.OPENAI_API_KEY?.trim() ?? "";
  const configured =
    rawKey.length > 15 && !rawKey.includes("tu_clave_aqui");

  return NextResponse.json({
    configured,
    sttModel: process.env.OPENAI_STT_MODEL || "gpt-transcribe",
    llmModel: process.env.OPENAI_LLM_MODEL || "gpt-4o-mini",
  });
}
