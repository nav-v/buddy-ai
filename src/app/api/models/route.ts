import { NextResponse } from "next/server";
import { provider } from "@/lib/llm/provider";

export async function GET() {
  const models = await provider.listModels();
  return NextResponse.json({ models });
}
