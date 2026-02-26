# Local Setup

## Goal

Run `buddy.ai` locally with optional provider keys and configure provider routing in-app.

## Steps

1. Install dependencies

```bash
npm install
```

2. Create env file

```bash
cp .env.example .env
```

3. Add provider keys you want to use

- `GEMINI_API_KEY`
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `OPENROUTER_API_KEY`

Providers without keys appear disabled in `/settings`.

4. Generate Prisma client and initialize local DB

```bash
npm run setup
```

5. Start the app

```bash
npm run dev
```

## Notes

- No authentication is required.
- Provider routing config is persisted in SQLite (`AppSetting` table).
- `main_chat` routing controls the provider shown in the main model picker (and the preferred default model).
- Search / Deep Research uses the currently selected main-chat model (not a separate hidden routed model).
- Buddy prompt customization is file-only via `src/server/prompts/buddy-system.prompt.md`.
