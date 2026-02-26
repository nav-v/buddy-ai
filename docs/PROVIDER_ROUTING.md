# Provider Routing

## Overview

`/settings` lets you map app capabilities to provider and model defaults.

Capability keys:

- `main_chat` — which provider's models appear in the main chat picker
- `buddy_chat` — which model powers Buddy coaching responses
- `image_generation` — which model handles image generation

## How routing works

- **`main_chat`**
  - Controls which provider's models appear in the main chat model picker.
  - Sets the preferred default model when the app loads.
  - Does not hard-lock the model — users can still pick another model from that provider.
- **`buddy_chat`**
  - Controls the backend model used for Buddy responses.
- **`image_generation`**
  - Controls the dedicated image generation model.

## Providers

Supported providers:

- Gemini
- OpenAI
- OpenRouter
- Anthropic

Providers appear disabled in the UI if the corresponding API key is missing from `.env`.

## API keys

- `GEMINI_API_KEY`
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `OPENROUTER_API_KEY`

## API endpoints

- `GET /api/providers/catalog`
- `GET /api/settings/provider-routing`
- `PATCH /api/settings/provider-routing`

## Search / Deep Research

- Main chat Search and Deep Research use the currently selected main-chat model with search tools enabled.
- Deep Research turns on Search automatically and adds research-style instructions.
- Buddy chat attempts web search grounding on all providers with graceful fallback if unsupported.

## Troubleshooting

- **Search/Deep Research auth error:** The selected main chat model likely belongs to a provider with a missing or invalid API key.
- **Buddy auth error:** Check the `buddy_chat` routing target and the corresponding provider key in `.env`.
