# Contributing to @attendance-engine/mcp

Thanks for helping. This server is a thin agent surface over [`@attendance-engine/core`](https://github.com/arifur9993/attendance-engine). Business logic lives there; MCP shape, tool ergonomics, prompts, and host integration live here.

## Setup

```bash
git clone https://github.com/arifur9993/attendance-engine-mcp.git
cd attendance-engine-mcp
corepack enable
pnpm install
pnpm build
pnpm typecheck
pnpm test:cov
```

## What goes where

- **Engine logic** (new policy options, new compliance rule packs, new resolvers) → land it in `@attendance-engine/core` first, then expose it here.
- **MCP shape** (tools, resources, prompts, transport ergonomics) → land it here.
- **Host integration** (sample `claude_desktop_config.json` snippets, Cursor / Windsurf docs, npx launch tweaks) → land it here.

## Adding a tool

1. Add a Zod input schema to `src/schemas.ts` (or inline if tiny).
2. Create `src/tools/your-tool.ts` exporting a `registerYourTool(server)` function.
3. Register it in `src/server.ts`.
4. Add a roundtrip test in `test/server.spec.ts`.
5. Document it in README under the tools list.
6. Add a changeset (`pnpm changeset`).

## Adding a resource or prompt

Same pattern, but `src/resources/` or `src/prompts/`. Resources should be content-stable (don't read live data). Prompts should specify the tools the model should call to fulfil the task.

## PR checklist

- [ ] `pnpm build` clean
- [ ] `pnpm typecheck` clean
- [ ] `pnpm test:cov` green
- [ ] README + JSDoc updated for public API changes
- [ ] Changeset added with an honest bump type
- [ ] Pre-1.0: a `minor` that may break callers is explicitly noted

## Scope

This server is a calculator surface — it does not gain leave-balance accounting, money math, biometric device protocols, or UI. PRs broadening scope will be politely declined.

## License

MIT — same as the underlying engine. By contributing you agree your work is licensed under MIT.
