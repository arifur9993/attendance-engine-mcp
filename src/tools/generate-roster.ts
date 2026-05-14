import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { generateRoster } from '@attendance-engine/core';
import { z } from 'zod';
import { RosterPatternSchema } from '../schemas.js';
import { jsonText } from '../util.js';

export function registerGenerateRoster(server: McpServer): void {
  server.tool(
    'generate_roster',
    "Generate a rotating roster from a built-in pattern ('2-2-3', '4-on-4-off', 'dupont', 'pitman') or a custom day cycle. Returns one assignment per calendar date with shift label and HH:MM window, or null on rest days.",
    {
      pattern: RosterPatternSchema,
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
      days: z.number().int().min(0),
    },
    async ({ pattern, startDate, days }) => {
      const roster = generateRoster(pattern, startDate, days);
      return { content: [jsonText(roster)] };
    },
  );
}
