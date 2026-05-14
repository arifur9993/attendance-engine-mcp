---
"@attendance-engine/mcp": minor
---

Two new tools that turn this from a thin proxy into a real audit surface:

- **`audit_period_compliance`** — composite tool that runs `resolveDay` + `evaluateBreakCompliance` across many days and rolls up the answers an HR / payroll lead actually wants: total premium hours owed (meal + rest), high-risk days, days-by-status, per-flag counts, and a per-day breakdown. Use it for monthly pre-payroll review or audit prep.
- **`diagnose_punches`** — triage tool that takes raw punches and returns a focused report: count, duplicates dropped, odd-count detection, round-number bias, longest/shortest gaps, and a recommendation (`usable` / `review` / `reject`). For "can I trust this device feed?" moments.

Also: humanised the README with scenario walkthroughs, a Mermaid architecture diagram, host-config snippets in collapsible sections, and a screenshot-capture guide at `docs/screenshots/README.md`. New scenarios doc at `docs/scenarios.md` shows full tool transcripts.
