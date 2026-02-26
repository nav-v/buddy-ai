import { NextResponse } from "next/server";
import { provider } from "@/lib/llm/provider";
import { getProviderRoutingConfig } from "@/server/provider-routing";

export async function GET() {
  const [providers, models, routing] = await Promise.all([
    provider.listProviderCatalog(),
    provider.listModels(),
    getProviderRoutingConfig()
  ]);

  return NextResponse.json({
    providers,
    models,
    routing
  });
}
