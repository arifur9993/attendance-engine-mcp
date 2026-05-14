---
"@attendance-engine/mcp": minor
---

Initial release. Model Context Protocol server giving AI agents tools for workforce attendance, overtime, overnight handling, rosters, and California meal/rest compliance via [`@attendance-engine/core`](https://www.npmjs.com/package/@attendance-engine/core).

Tools: `resolve_day`, `resolve_period`, `evaluate_break_compliance`, `apply_rounding`, `generate_roster`, `list_rule_packs`. Resources: project overview, API reference, California rule pack JSON. Prompts: `analyse_timecard`, `roster_planner`.

Ships with a stdio transport CLI (`npx -y @attendance-engine/mcp`) and an embeddable `createServer()` factory for custom hosts. Compatible with Claude Desktop, Cursor, Windsurf, and any MCP client.
