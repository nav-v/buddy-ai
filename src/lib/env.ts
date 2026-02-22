export const env = {
  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
  geminiDefaultModel: process.env.GEMINI_MODEL_DEFAULT ?? "gemini-2.0-flash",
  authMode: process.env.AUTH_MODE ?? "optional",
  authSharedPassword: process.env.AUTH_SHARED_PASSWORD ?? "changeme",
  appName: process.env.NEXT_PUBLIC_APP_NAME ?? "AI Tutor"
};

export const isAuthRequired = env.authMode === "required";
