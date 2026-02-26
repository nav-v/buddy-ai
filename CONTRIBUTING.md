# Contributing to buddy.ai

## Local development setup

```bash
npm install
cp .env.example .env
npm run setup
npm run dev
```

## Before opening a PR

Run:

```bash
npm run typecheck
npm test
```

If you changed Prisma models:

```bash
npm run prisma:generate
```

## Project conventions

- Keep Buddy prompt customization file-only (`src/server/prompts/buddy-system.prompt.md`)
- Prefer small, reviewable PRs
- Document new env vars in `.env.example` and `README.md`
