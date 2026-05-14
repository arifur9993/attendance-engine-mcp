# @attendance-engine/mcp

## 0.2.0

### Minor Changes

- 33f2954: Two new tools that turn this from a thin proxy into a real audit surface:

  - **`audit_period_compliance`** — composite tool that runs `resolveDay` + `evaluateBreakCompliance` across many days and rolls up the answers an HR / payroll lead actually wants: total premium hours owed (meal + rest), high-risk days, days-by-status, per-flag counts, and a per-day breakdown. Use it for monthly pre-payroll review or audit prep.
  - **`diagnose_punches`** — triage tool that takes raw punches and returns a focused report: count, duplicates dropped, odd-count detection, round-number bias, longest/shortest gaps, and a recommendation (`usable` / `review` / `reject`). For "can I trust this device feed?" moments.

  Also: humanised the README with scenario walkthroughs, a Mermaid architecture diagram, host-config snippets in collapsible sections, and a screenshot-capture guide at `docs/screenshots/README.md`. New scenarios doc at `docs/scenarios.md` shows full tool transcripts.

- 33f2954: Initial release. Model Context Protocol server giving AI agents tools for workforce attendance, overtime, overnight handling, rosters, and California meal/rest compliance via [`@attendance-engine/core`](https://www.npmjs.com/package/@attendance-engine/core).

  Tools: `resolve_day`, `resolve_period`, `evaluate_break_compliance`, `apply_rounding`, `generate_roster`, `list_rule_packs`. Resources: project overview, API reference, California rule pack JSON. Prompts: `analyse_timecard`, `roster_planner`.

  Ships with a stdio transport CLI (`npx -y @attendance-engine/mcp`) and an embeddable `createServer()` factory for custom hosts. Compatible with Claude Desktop, Cursor, Windsurf, and any MCP client.
