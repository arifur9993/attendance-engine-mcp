<!-- Keep PRs focused — one concern per PR. -->

## What & why

<!-- What does this change, and what does it solve? -->

## Checklist

- [ ] `pnpm build` clean
- [ ] `pnpm typecheck` clean (strict, no `any`)
- [ ] `pnpm test:cov` green (coverage thresholds held)
- [ ] If a tool / resource / prompt was added → server.spec.ts covers it
- [ ] If the public API changed → README + JSDoc updated
- [ ] A changeset added (`pnpm changeset`) with an honest bump type
- [ ] Pre-1.0: if a `minor` bump might break callers, the changeset summary says so
