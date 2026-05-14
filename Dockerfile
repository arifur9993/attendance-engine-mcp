# syntax=docker/dockerfile:1
#
# Container image for @attendance-engine/mcp.
# Two-stage build: pnpm install + tsup build, then a slim runtime layer.
# Speaks MCP JSON-RPC over stdio — Glama / Smithery / Claude Desktop / Cursor compatible.

# ─── builder ────────────────────────────────────────────────────────────────
FROM node:20-alpine AS builder

WORKDIR /app

# pnpm via corepack (matches the packageManager field in package.json).
RUN corepack enable

# Install deps first — best layer caching.
COPY package.json pnpm-lock.yaml* ./
RUN pnpm install --prefer-offline --no-frozen-lockfile

# Then build.
COPY tsconfig.json tsup.config.ts ./
COPY src ./src
RUN pnpm build

# ─── runtime ────────────────────────────────────────────────────────────────
FROM node:20-alpine

WORKDIR /app

# tini = correct PID-1 signal handling for the stdio entrypoint.
RUN apk add --no-cache tini

# Copy only what the runtime needs.
COPY --from=builder /app/package.json ./
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/node_modules ./node_modules

# No shell shenanigans — exec straight into the MCP server.
ENTRYPOINT ["/sbin/tini", "--", "node", "/app/dist/cli.js"]
