import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { resolveDay } from '@attendance-engine/core';
import { ResolveDayInputSchema } from '../schemas.js';
import { jsonText } from '../util.js';

export function registerResolveDay(server: McpServer): void {
  server.tool(
    'resolve_day',
    "Resolve a single duty day from raw clock punches and a shift definition. Returns a structured DayResult with status, worked minutes, lateness, early-out, overtime, overnight handling, breaks-deducted minutes, data-integrity flags, and the resolved in/out segments.",
    ResolveDayInputSchema.shape,
    async (input) => {
      const result = resolveDay(input);
      return { content: [jsonText(result)] };
    },
  );
}
