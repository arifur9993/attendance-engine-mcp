/**
 * Library entry. Lets users embed the server in their own host (e.g. an HTTP/SSE
 * adapter, a test harness, a custom Claude Agent SDK setup) without spawning the CLI.
 *
 *   import { createServer } from '@attendance-engine/mcp';
 *   import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
 *
 *   const server = createServer();
 *   await server.connect(new StdioServerTransport());
 */

export { createServer } from './server.js';
export type { CreateServerOptions } from './server.js';
