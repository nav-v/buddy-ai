# AI Tutor Chatbot

Three-pane AI chatbot with a fixed Buddy tutor panel for AI literacy coaching.

## Features
- Screenshot-matched warm neutral layout and UI density.
- Left pane with `Skills` and `Threads`.
- Main composer with `Reasoning`, `Model`, `Search`, and `+` image upload.
- `+` drop-up tools menu with `Upload file`, `Upload photo`, and `Deep research mode`.
- Fixed right Buddy pane with:
  - large circular avatar,
  - pinned latest Buddy message,
  - scrollable full Buddy chat history,
  - Buddy input for sending messages.
- Buddy is scoped 1:1 to each main chat thread (not shared globally across threads).
- Main chat response pipeline is Buddy-first: Buddy processes the turn before the main assistant response is returned.
- Buddy receives live UI context (selected model, reasoning/search/deep-research state, uploads, recent control actions).
- Buddy can return `highlight_controls` to visually emphasize relevant controls in the main composer.
- Gemini-first model adapter with structured Buddy JSON contract.
- Markdown curriculum pack in `content/literacy` for drop-in replacement.
- SQLite local persistence with Prisma.
- Optional auth toggle (`AUTH_MODE=required`) for hosted deployments.

## Stack
- Next.js (App Router, TypeScript)
- Tailwind CSS
- Prisma + SQLite
- Zod

## Quick Start (Local)
1. Install dependencies:
```bash
npm install
```
2. Copy environment file:
```bash
cp .env.example .env
```
3. Set required values in `.env`:
- `DATABASE_URL="file:./dev.db"`
- `GEMINI_API_KEY="<your_key>"` (optional for mock fallback)
4. Generate Prisma client:
```bash
npm run prisma:generate
```
5. Create tables:
```bash
npm run prisma:push
```
6. Start app:
```bash
npm run dev
```

## Docker
1. Create `.env` from `.env.example`.
2. Run:
```bash
docker compose up --build
```
3. Open `http://localhost:3000`.

## Vercel Deployment
1. Import this repository into Vercel.
2. Set environment variables from `.env.example`.
3. For public non-technical users, keep `AUTH_MODE=optional`.
4. For protected deployments, set:
- `AUTH_MODE=required`
- `AUTH_SHARED_PASSWORD=<secure value>`

## API Endpoints
- `POST /api/chat/main`
- `POST /api/chat/buddy`
- `GET|POST /api/threads`
- `PATCH|DELETE /api/threads/[threadId]`
- `GET /api/threads/[threadId]/buddy`
- `GET|POST /api/buddy/threads`
- `PATCH|DELETE /api/buddy/threads/[threadId]`
- `POST /api/upload/image`
- `GET /api/models`
- `GET /api/literacy/modules`

## Buddy Prompt + Markdown
- Prompt template: `src/server/prompts/buddy-system.prompt.md`
- Markdown scaffolding: `content/literacy/*`

To customize curriculum, replace module/resource markdown files while keeping frontmatter keys:
- `id`
- `title`
- `proficiency_range`
- `learning_goals`
- `grading_signals`
- `resource_paths`

## Testing
- Unit + integration:
```bash
npm test
```
- E2E:
```bash
npm run test:e2e
```

## Notes
- If `GEMINI_API_KEY` is unset, model calls use local fallback logic so chat and Buddy remain usable.
- Uploaded files are written under `uploads/`.
- Main chat accepts both image and non-image attachments; non-image attachments are passed as file context hints.
