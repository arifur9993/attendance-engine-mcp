#!/usr/bin/env node
/**
 * Stdio entrypoint. Designed to be launched by an MCP host
 * (Claude Desktop, Cursor, Windsurf, custom) and speak JSON-RPC over stdio.
 *
 *   "mcpServers": {
 *     "attendance-engine": {
 *       "command": "npx",
 *       "args": ["-y", "@attendance-engine/mcp"]
 *     }
 *   }
 */

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server.js';

async function main(): Promise<void> {
  const server = createServer();
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // server now owns stdio; the process exits when the host disconnects.
}

main().catch((err: unknown) => {
  // Errors during startup go to stderr — stdio MUST stay clean for the JSON-RPC stream.
  // eslint-disable-next-line no-console
  console.error('[attendance-engine-mcp] fatal:', err);
  process.exit(1);
});
