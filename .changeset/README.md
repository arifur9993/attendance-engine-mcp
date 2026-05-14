# Changesets

Managed by [Changesets](https://github.com/changesets/changesets).

When you make a publishable change:

```bash
pnpm changeset
```

Pick the bump type (`patch` / `minor` / `major`), write a one-line summary, commit the generated markdown with your PR.

On merge to `main`, the release workflow opens a **"chore: version packages"** PR. Merging that PR publishes to npm via OIDC (no `NPM_TOKEN` needed — see `.github/workflows/release.yml` and the [npm Trusted Publisher config](https://www.npmjs.com/package/@attendance-engine/mcp/access)).
