import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { resolveDay } from '@attendance-engine/core';
import { z } from 'zod';
import { PunchSchema, ShiftConfigSchema } from '../schemas.js';
import { jsonText } from '../util.js';

/**
 * Triage helper. Takes raw punches and (optionally) a shift, returns a focused
 * report on data-integrity issues before you trust the timecard.
 *
 * Implementation reuses resolveDay against a wide synthetic shift so all of the
 * engine's flag detection runs without us re-implementing dedup / parsing.
 */
export function registerDiagnosePunches(server: McpServer): void {
  server.tool(
    'diagnose_punches',
    "Triage raw clock punches before trusting them: count, sort, dedup, surface duplicates / odd-punch counts / round-number bias, report longest and shortest gaps, and (when an expected shift is provided) flag punches that fall outside it. Returns a recommendation: 'usable', 'review', or 'reject'.",
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .describe('Duty date for the punches, YYYY-MM-DD.'),
      punches: z.array(PunchSchema),
      expectedShift: ShiftConfigSchema.optional().describe(
        'Optional shift definition. When provided, the report flags punches outside [start - 4h, end + 4h] as off-shift.',
      ),
      dedupeSeconds: z.number().int().min(0).optional(),
    },
    async ({ date, punches, expectedShift, dedupeSeconds }) => {
      const shift = expectedShift ?? { start: '00:00', end: '23:59' };
      const result = resolveDay({
        date,
        punches,
        shift,
        policy: { pairing: 'in-out-pairs', dedupeSeconds: dedupeSeconds ?? 60 },
      });

      const flagSet = new Set(result.flags);

      // Gap analysis from the resolved segments + interstitial gaps.
      const segs = result.segments;
      const gaps: number[] = [];
      for (let i = 0; i < segs.length - 1; i += 1) {
        const a = segs[i]!.out;
        const b = segs[i + 1]!.in;
        const minutes = Math.round((Date.parse(b) - Date.parse(a)) / 60_000);
        if (minutes > 0) gaps.push(minutes);
      }

      const longestGapMinutes = gaps.length === 0 ? 0 : Math.max(...gaps);
      const shortestGapMinutes = gaps.length === 0 ? 0 : Math.min(...gaps);

      const issues: string[] = [];
      if (flagSet.has('duplicate-punch')) issues.push('Duplicate punches were dropped — review your device dedupe window.');
      if (flagSet.has('odd-punch-count')) issues.push('Odd punch count — at least one in or out is missing.');
      if (flagSet.has('round-number-bias')) issues.push('Every punch lands on a 5-minute boundary with zero seconds — likely manual entry, not a device read.');
      if (flagSet.has('no-punches')) issues.push('No usable punches.');
      if (flagSet.has('missing-out-resolved')) issues.push("Engine synthesised a punch-out at shift end to recover — original record is incomplete.");

      const recommendation: 'usable' | 'review' | 'reject' =
        flagSet.has('no-punches') || flagSet.has('odd-punch-count')
          ? 'reject'
          : (flagSet.has('round-number-bias') || flagSet.has('duplicate-punch'))
            ? 'review'
            : 'usable';

      return {
        content: [
          jsonText({
            date,
            count: punches.length,
            firstIn: result.firstIn,
            lastOut: result.lastOut,
            segments: result.segments.length,
            longestGapMinutes,
            shortestGapMinutes,
            flags: result.flags,
            issues,
            recommendation,
            workedMinutesEstimate: result.workedMinutes,
            spansMidnight: result.spansMidnight,
          }),
        ],
      };
    },
  );
}
