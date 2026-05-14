# Security Policy

This MCP server is a pure thin wrapper over `@attendance-engine/core` — no network calls, no filesystem writes, no child processes, no DB.

## Reporting

- **Preferred:** open a private advisory via the repo's GitHub Security Advisories.
- **Or:** email **arifur.rahman210@gmail.com** with details and a reproducing tool call.

Please don't open a public issue for security reports. Acknowledgement in a few days; coordinated disclosure thereafter.

## Supported versions

Until `1.0.0`, only the latest `0.x` minor receives fixes.

## Scope notes

- Inputs are assumed to come from a trusted MCP host (Claude Desktop, Cursor, your own Client). Malformed inputs must fail fast through Zod schema validation, not produce garbage.
- Runtime deps: `@modelcontextprotocol/sdk`, `zod`. `@attendance-engine/core` is a peer.
- Dependabot watches dev dependencies.
