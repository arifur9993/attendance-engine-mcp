import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { resolveDay, applyRounding } from '@attendance-engine/core';
import { ResolveDayInputSchema, RoundingOptionsSchema } from '../schemas.js';
import { jsonText } from '../util.js';

export function registerApplyRounding(server: McpServer): void {
  server.tool(
    'apply_rounding',
    "Produce a rounded view of a resolved day's worked & overtime minutes without losing the exact-minute result. Useful for the California-style 'exact-minute is the baseline; rounding must be provably neutral' pattern — keep both views and compare across populations.",
    {
      input: ResolveDayInputSchema,
      rounding: RoundingOptionsSchema,
    },
    async ({ input, rounding }) => {
      const exact = resolveDay(input);
      const rounded = applyRounding(exact, rounding);
      return { content: [jsonText({ exact, rounded })] };
    },
  );
}
