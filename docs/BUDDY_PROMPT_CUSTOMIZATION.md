# Buddy Prompt Customization

## Only customization surface

Buddy personalization is intentionally simplified.

The only supported customization surface is the Buddy system prompt file:

- `src/server/prompts/buddy-system.prompt.md`

## How it works

- The file is treated as the editable base prompt.
- Runtime context (recent Buddy interactions + current UI snapshot) is appended by the server.
- There is no in-app prompt editor.

## Editing guidelines

- Keep Buddy focused on prompt technique and AI-tool usage, not task execution.
- Preserve the JSON output contract fields used by the UI:
  - `technique`
  - `advice`
  - `next_step_prompt`
  - `skip_ai_flag`
  - `highlight_controls`
  - `reason`
- Avoid adding markdown or prose outside the JSON output contract instructions.
