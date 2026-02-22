# AI Literacy Markdown Pack Format

This folder contains curriculum material that Buddy uses to coach learners.

## Required layout
- `content/literacy/index.md`: registry of modules/resources.
- `content/literacy/profile.template.md`: profile schema guidance.
- `content/literacy/modules/*.md`: module files with required frontmatter.
- `content/literacy/resources/*.md`: supporting resource notes and links.

## Module frontmatter contract
Every module file in `modules/` must include:
- `id` (string, unique)
- `title` (string)
- `proficiency_range` (string)
- `learning_goals` (array of strings)
- `grading_signals` (array of strings)
- `resource_paths` (array of repo-relative paths)

## Why this format
- Easy for AI grading pipelines to parse and score.
- Easy for other teams to replace with their own conceptions of AI literacy.
- Paths are explicit so Buddy can link users to actionable reading.
