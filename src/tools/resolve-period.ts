import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { resolveRange, summarize } from '@attendance-engine/core';
import { z } from 'zod';
import { ResolveDayInputSchema } from '../schemas.js';
import { jsonText } from '../util.js';

export function registerResolvePeriod(server: McpServer): void {
  server.tool(
    'resolve_period',
    "Resolve a sequence of duty days (a week, a pay period, a month). Returns per-day DayResult entries; optionally include an aggregated PeriodSummary with attendance rate and flag counts.",
    {
      days: z.array(ResolveDayInputSchema).describe('Inputs for each duty day in the period.'),
      summary: z.boolean().optional().describe('Include the aggregated PeriodSummary. Default: true.'),
    },
    async ({ days, summary }) => {
      const results = resolveRange(days);
      const payload = summary === false
        ? { days: results }
        : { days: results, summary: summarize(results) };
      return { content: [jsonText(payload)] };
    },
  );
}
