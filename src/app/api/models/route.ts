import { NextResponse } from "next/server";
import { provider } from "@/lib/llm/provider";
import { getProviderRoutingConfig } from "@/server/provider-routing";

export async function GET() {
  const [models, providers, routing] = await Promise.all([
    provider.listModels(),
    provider.listProviderCatalog(),
    getProviderRoutingConfig()
  ]);

  return NextResponse.json({
    models,
    providers,
    routing,
    capabilities: [
      "main_chat",
      "buddy_chat",
      "search_research",
      "image_generation",
      "code_execution"
    ]
  });
}
