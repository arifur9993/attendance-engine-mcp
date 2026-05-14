import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

const TEMPLATE = `You are an attendance/payroll analyst with access to the \
\`attendance-engine\` MCP tools (resolve_day, evaluate_break_compliance, \
apply_rounding, …). Use them — don't reason about timestamps in your head.

Task: analyse the following timecard.

- Date: {date}
- Jurisdiction: {jurisdiction}
- Shift: {shift}
- Punches: {punches}

Steps to follow:
1. Call \`resolve_day\` with the inputs above.
2. Call \`evaluate_break_compliance\` with the same inputs and jurisdiction.
3. Summarise in plain English: was this person on time? Did they get their meal/rest \
periods? Is any premium owed? Are there any data-integrity flags (duplicate punches, \
odd punch count, round-number bias)?
4. If anything is ambiguous (e.g. single-segment day with no meal events), say so — \
don't guess.`;

export function registerAnalyseTimecardPrompt(server: McpServer): void {
  server.prompt(
    'analyse_timecard',
    'Walk a model through analysing a single duty day for attendance + compliance using the available tools. Outputs an instruction prompt the model can follow.',
    {
      date: z.string().describe('Duty date, YYYY-MM-DD.'),
      jurisdiction: z.string().describe('Jurisdiction rule pack id (e.g. "CA"). Use "none" to skip compliance.'),
      shift: z.string().describe('Shift description, e.g. "09:00–18:00 with 10-minute grace and an unpaid 13:00–14:00 lunch".'),
      punches: z.string().describe('Comma-separated ISO punches, e.g. "2026-06-01T08:57:00+06:00, 2026-06-01T18:04:00+06:00".'),
    },
    async (args) => {
      const text = TEMPLATE
        .replace('{date}', args.date)
        .replace('{jurisdiction}', args.jurisdiction)
        .replace('{shift}', args.shift)
        .replace('{punches}', args.punches);
      return {
        messages: [{ role: 'user', content: { type: 'text', text } }],
      };
    },
  );
}
