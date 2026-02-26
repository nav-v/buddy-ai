import { NextRequest, NextResponse } from "next/server";
import { getProviderRoutingConfig, saveProviderRoutingConfig } from "@/server/provider-routing";

export async function GET() {
  const config = await getProviderRoutingConfig();
  return NextResponse.json({ config });
}

export async function PATCH(request: NextRequest) {
  try {
    const payload = await request.json();
    const config = await saveProviderRoutingConfig(payload);
    return NextResponse.json({ ok: true, config });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed to update provider routing.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
