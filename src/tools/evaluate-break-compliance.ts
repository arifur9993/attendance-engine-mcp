import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  resolveDay,
  evaluateBreakCompliance,
  BREAK_RULE_SETS,
} from '@attendance-engine/core';
import { z } from 'zod';
import { ResolveDayInputSchema } from '../schemas.js';
import { jsonText } from '../util.js';

export function registerEvaluateBreakCompliance(server: McpServer): void {
  server.tool(
    'evaluate_break_compliance',
    "Analyse meal & rest period compliance for a duty day under a jurisdiction rule pack. v0.1 ships the California pack (Labor Code §§ 226.7, 512; IWC wage orders). Returns per-meal/rest analysis, premium hours owed at the regular rate, waiver issues, and rebuttable-presumption risk per Donohue v. AMN.",
    {
      input: ResolveDayInputSchema.describe('Raw inputs for the day under review.'),
      jurisdiction: z
        .enum(['CA'])
        .describe('Bundled jurisdiction rule pack to apply. Currently CA only; more arrive in subsequent minor versions.'),
      waivers: z
        .array(
          z.object({
            applies: z.enum(['first-meal', 'second-meal']),
            date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
            signed: z.boolean(),
            fileRef: z.string().optional(),
          }),
        )
        .optional(),
    },
    async ({ input, jurisdiction, waivers }) => {
      const result = resolveDay(input);
      const compliance = evaluateBreakCompliance({
        result,
        rules: BREAK_RULE_SETS[jurisdiction],
        waivers: waivers ?? [],
      });
      return { content: [jsonText({ result, compliance })] };
    },
  );
}
