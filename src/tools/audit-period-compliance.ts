import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import {
  resolveDay,
  evaluateBreakCompliance,
  BREAK_RULE_SETS,
  type DayResult,
  type BreakComplianceResult,
} from '@attendance-engine/core';
import { z } from 'zod';
import { ResolveDayInputSchema } from '../schemas.js';
import { jsonText } from '../util.js';

/**
 * The big one: run a multi-day wage-and-hour compliance audit and return a single
 * actionable report. This is what an HR / payroll / legal-ops agent actually wants —
 * "tell me which days are at risk, total premiums owed, and who needs follow-up."
 */
export function registerAuditPeriodCompliance(server: McpServer): void {
  server.tool(
    'audit_period_compliance',
    "Run a wage-and-hour compliance audit across multiple days. For each day, resolves attendance and evaluates meal/rest compliance under the chosen jurisdiction rule pack. Returns per-day breakdown plus period totals: hours of premium owed (meal + rest), days at risk, days with rebuttable-presumption exposure, and a flag-count heatmap. Use this for monthly payroll review, pre-audit triage, or a manager dashboard.",
    {
      employeeId: z
        .string()
        .optional()
        .describe('Optional employee identifier. Echoed in the report for downstream routing.'),
      jurisdiction: z
        .enum(['CA'])
        .describe('Jurisdiction rule pack. Currently CA only; more arrive in subsequent minor versions.'),
      days: z
        .array(ResolveDayInputSchema)
        .describe('One ResolveDayInput per duty date in the audit window. Order is preserved.'),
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
    async ({ employeeId, jurisdiction, days, waivers = [] }) => {
      const rules = BREAK_RULE_SETS[jurisdiction];

      type PerDay = {
        date: string;
        result: DayResult;
        compliance: BreakComplianceResult;
      };

      const perDay: PerDay[] = days.map((input) => {
        const result = resolveDay(input);
        const compliance = evaluateBreakCompliance({ result, rules, waivers });
        return { date: input.date, result, compliance };
      });

      const totalPremiumHours = perDay.reduce(
        (acc, d) => ({
          meal: acc.meal + d.compliance.premiumsOwed.meal,
          rest: acc.rest + d.compliance.premiumsOwed.rest,
        }),
        { meal: 0, rest: 0 },
      );

      const daysByStatus = perDay.reduce<Record<string, number>>((acc, d) => {
        acc[d.result.status] = (acc[d.result.status] ?? 0) + 1;
        return acc;
      }, {});

      const flagCounts = perDay.reduce<Record<string, number>>((acc, d) => {
        for (const f of d.result.flags) acc[f] = (acc[f] ?? 0) + 1;
        return acc;
      }, {});

      const highRiskDays = perDay
        .filter((d) => d.compliance.presumptionRisk === 'high')
        .map((d) => d.date);

      const daysAtRisk = perDay.filter((d) => d.compliance.presumptionRisk !== 'low').length;

      const presumptionRiskCounts = perDay.reduce<Record<string, number>>((acc, d) => {
        acc[d.compliance.presumptionRisk] = (acc[d.compliance.presumptionRisk] ?? 0) + 1;
        return acc;
      }, {});

      const waiverIssuesAll = perDay.flatMap((d) =>
        d.compliance.waiverIssues.map((issue) => ({ date: d.date, issue })),
      );

      const totalWorkedMinutes = perDay.reduce((acc, d) => acc + d.result.workedMinutes, 0);
      const totalOtMinutes = perDay.reduce((acc, d) => acc + d.result.otMinutes, 0);

      return {
        content: [
          jsonText({
            employeeId: employeeId ?? null,
            jurisdiction,
            daysAnalysed: days.length,
            workedHours: +(totalWorkedMinutes / 60).toFixed(2),
            overtimeHours: +(totalOtMinutes / 60).toFixed(2),
            totalPremiumHours,
            daysAtRisk,
            highRiskDays,
            presumptionRiskCounts,
            daysByStatus,
            flagCounts,
            waiverIssues: waiverIssuesAll,
            perDay,
          }),
        ],
      };
    },
  );
}
