"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type ProviderId = "gemini" | "openai" | "openrouter" | "anthropic";

type ProviderModel = {
  id: string;
  label: string;
  provider: ProviderId;
  supportsVision: boolean;
  supportsImageGeneration?: boolean;
  supportsSearch?: boolean;
  supportsBuddy?: boolean;
};

type ProviderCatalogEntry = {
  id: ProviderId;
  label: string;
  enabled: boolean;
  models: ProviderModel[];
};

type RoutingConfig = {
  version: 1;
  capabilities: Record<
    "main_chat" | "buddy_chat" | "search_research" | "image_generation",
    { provider: ProviderId; model: string }
  >;
};

const capabilityLabels: Array<{ key: keyof RoutingConfig["capabilities"]; label: string; deprecated?: boolean }> = [
  { key: "main_chat", label: "Main chat" },
  { key: "buddy_chat", label: "Buddy chat" },
  { key: "search_research", label: "Search / Deep research", deprecated: true },
  { key: "image_generation", label: "Image generation" }
];

const fetchJson = async <T,>(url: string, init?: RequestInit): Promise<T> => {
  const response = await fetch(url, init);
  if (!response.ok) {
    const payload = await response.json().catch(() => ({}));
    throw new Error(payload.error ?? `Request failed (${response.status})`);
  }
  return response.json() as Promise<T>;
};

export default function SettingsPage() {
  const [providers, setProviders] = useState<ProviderCatalogEntry[]>([]);
  const [routing, setRouting] = useState<RoutingConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    setLoading(true);
    try {
      const payload = await fetchJson<{ providers: ProviderCatalogEntry[]; routing: RoutingConfig }>(
        "/api/providers/catalog"
      );
      setProviders(payload.providers);
      setRouting(payload.routing);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const updateCapability = (capability: keyof RoutingConfig["capabilities"], nextModelId: string) => {
    if (!routing) return;
    const selectedModel = providers.flatMap((provider) => provider.models).find((model) => model.id === nextModelId);
    if (!selectedModel) return;

    setRouting({
      ...routing,
      capabilities: {
        ...routing.capabilities,
        [capability]: {
          provider: selectedModel.provider,
          model: selectedModel.id
        }
      }
    });
  };

  const saveRouting = async () => {
    if (!routing) return;
    setSaving(true);
    setError(null);
    try {
      const payload = await fetchJson<{ config: RoutingConfig }>("/api/settings/provider-routing", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ capabilities: routing.capabilities })
      });
      setRouting(payload.config);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save routing.");
    } finally {
      setSaving(false);
    }
  };

  const allModels = providers.flatMap((provider) => provider.models);

  return (
    <main className="min-h-screen bg-[#FAF9F6] text-[#302B25]">
      <div className="mx-auto max-w-5xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8C8379]">buddy.ai settings</p>
            <h1 className="mt-1 text-2xl font-semibold">Settings</h1>
            <p className="mt-1 text-sm text-[#6E655C]">Local configuration for your downloaded install.</p>
          </div>
          <Link
            href="/"
            className="rounded-full border border-[#DFDCD5] bg-white px-4 py-2 text-sm font-medium shadow-sm transition hover:bg-[#F6F2EC]"
          >
            Back to chat
          </Link>
        </div>

        {error ? (
          <div className="mb-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>
        ) : null}

        <section className="rounded-2xl border border-[#DFDCD5] bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8C8379]">Buddy prompt</p>
          <p className="mt-2 text-sm leading-relaxed text-[#554A40]">
            Buddy personalization is file-only. Edit the system prompt at:
          </p>
          <code className="mt-2 block rounded-lg bg-[#F8F6F2] px-3 py-2 text-[12px] text-[#302B25]">
            src/server/prompts/buddy-system.prompt.md
          </code>
        </section>

        <section className="mt-6 rounded-2xl border border-[#DFDCD5] bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8C8379]">Provider routing</p>
              <p className="mt-1 text-sm text-[#554A40]">
                Map capabilities to providers/models. Providers missing API keys appear disabled.
              </p>
            </div>
            <button
              onClick={() => void saveRouting()}
              disabled={saving || !routing || loading}
              className="rounded-full bg-[#A07B59] px-4 py-2 text-sm font-medium text-white shadow-sm disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save routing"}
            </button>
          </div>

          {loading ? (
            <p className="text-sm text-[#6E655C]">Loading settings...</p>
          ) : !routing ? (
            <p className="text-sm text-[#6E655C]">No routing config available.</p>
          ) : (
            <div className="space-y-4">
              {capabilityLabels.map(({ key, label, deprecated }) => (
                <div key={key} className="rounded-xl border border-[#EAE6DF] bg-[#FCFBF9] p-4">
                  <label className="mb-2 block text-sm font-medium">
                    {label}
                    {deprecated ? <span className="ml-2 text-[11px] font-normal text-[#8C8379]">(legacy / unused)</span> : null}
                  </label>
                  <select
                    value={routing.capabilities[key].model}
                    onChange={(event) => updateCapability(key, event.target.value)}
                    className="h-10 w-full rounded-lg border border-[#DDD7CE] bg-white px-3 text-sm"
                  >
                    {providers.map((provider) => (
                      <optgroup
                        key={provider.id}
                        label={`${provider.label}${provider.enabled ? "" : " (missing API key)"}`}
                      >
                        {provider.models.map((model) => (
                          <option key={model.id} value={model.id} disabled={!provider.enabled}>
                            {model.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <p className="mt-2 text-xs text-[#7A7066]">
                    Current target: {routing.capabilities[key].provider} / {routing.capabilities[key].model}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="mt-6 rounded-2xl border border-[#DFDCD5] bg-white p-5 shadow-sm">
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#8C8379]">Providers</p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {providers.map((provider) => (
              <div key={provider.id} className="rounded-xl border border-[#EAE6DF] bg-[#FCFBF9] p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-medium">{provider.label}</p>
                  <span
                    className={`rounded-full px-2 py-1 text-[11px] font-medium ${
                      provider.enabled ? "bg-[#EAF5EA] text-[#2F6A2F]" : "bg-[#F3ECE5] text-[#7A7066]"
                    }`}
                  >
                    {provider.enabled ? "Enabled" : "Disabled"}
                  </span>
                </div>
                <p className="mt-2 text-xs text-[#7A7066]">{provider.models.length} models available in catalog</p>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-[#7A7066]">Total catalog models: {allModels.length}</p>
        </section>
      </div>
    </main>
  );
}
