# buddy.ai

A local-first, open-source AI chat app with a built-in coaching layer. Buddy watches your prompts and gives you real-time feedback on how to use AI more effectively — better prompts, smarter tool choices, and actual fluency instead of copy-paste.

## Key Features

- **Three-pane UI** — main chat + Buddy coaching panel, scoped per thread
- **Multi-provider** — Gemini, OpenAI, Anthropic, and OpenRouter out of the box
- **Tool controls** — model picker, reasoning, search, deep research, uploads, image generation, code execution
- **Provider routing** — configure which provider powers each capability in `/settings`
- **Buddy prompt customization** — edit `src/server/prompts/buddy-system.prompt.md` to change how Buddy coaches
- **Local-first** — SQLite database, no auth required, your data stays on your machine

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Create your env file
cp .env.example .env

# 3. Add at least one provider API key to .env
#    (providers without keys are disabled in /settings)

# 4. Set up the database
npm run setup

# 5. Start the app
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Docker

```bash
cp .env.example .env
# Add your API keys to .env
docker compose up --build
```

## Environment Variables

See `.env.example` for the full list. The essentials:

| Variable | Required | Description |
|----------|----------|-------------|
| `GEMINI_API_KEY` | At least one provider key | Google Gemini API key |
| `OPENAI_API_KEY` | | OpenAI API key |
| `ANTHROPIC_API_KEY` | | Anthropic API key |
| `OPENROUTER_API_KEY` | | OpenRouter API key |
| `DATABASE_URL` | No | SQLite path (defaults to `file:./dev.db`) |
| `GEMINI_MODEL_DEFAULT` | No | Default Gemini model |
| `NEXT_PUBLIC_APP_NAME` | No | App display name |

## Documentation

- [Local Setup](docs/LOCAL_SETUP.md)
- [Provider Routing](docs/PROVIDER_ROUTING.md)
- [Buddy Prompt Customization](docs/BUDDY_PROMPT_CUSTOMIZATION.md)
- [Contributing](CONTRIBUTING.md)
- [Security](SECURITY.md)

## Privacy

All data stays on your machine:

- Database: `prisma/dev.db`
- Uploads: `uploads/`
- Generated images: `public/generated/`

These paths are in `.gitignore` by default.

## Testing

```bash
npm run typecheck
npm test
```

E2E (Playwright):

```bash
npm run test:e2e
```

## License

[MIT](LICENSE)
