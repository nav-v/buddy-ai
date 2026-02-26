# Security Policy

## Supported versions

Security fixes target the latest version on the `main` branch.

## Reporting a vulnerability

Please **do not** open a public issue for security-sensitive reports.

Instead, use [GitHub's private vulnerability reporting](https://docs.github.com/en/code-security/security-advisories/guidance-on-reporting-and-writing-information-about-vulnerabilities/privately-reporting-a-security-vulnerability) on this repository's Security tab.

Include:

- Affected route or file
- Reproduction steps
- Impact assessment
- Suggested fix (if available)

## API key handling

Provider API keys are read from environment variables and never committed to git. Keep these private:

- `GEMINI_API_KEY`
- `OPENAI_API_KEY`
- `ANTHROPIC_API_KEY`
- `OPENROUTER_API_KEY`
