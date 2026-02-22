import type { BuddyJsonResponse } from "@/lib/schemas";

export const shouldPersistBuddyMemory = (payload: BuddyJsonResponse) => {
  if (!payload.memory_update.should_update) {
    return false;
  }

  const summary = payload.memory_update.summary?.trim() ?? "";

  if (!summary || summary.length < 24) {
    return false;
  }

  if (summary.toLowerCase().includes("no significant change")) {
    return false;
  }

  return true;
};

export const estimateMemorySignificance = (summary: string) => {
  const len = summary.trim().length;

  if (len > 220) return 0.95;
  if (len > 120) return 0.75;
  if (len > 60) return 0.55;
  return 0.35;
};
