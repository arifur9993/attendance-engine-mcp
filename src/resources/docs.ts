import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { CA_BREAK_RULES } from '@attendance-engine/core';

const OVERVIEW_MARKDOWN = `# attendance-engine

Pure-function workforce attendance resolver. Punches in → resolved day out: status,
worked minutes, lateness, early-out, overtime, overnight handling, segments, and
data-integrity flags. Zero runtime dependencies, framework-agnostic, time-zone-safe.

This MCP server exposes the core engine as tools your AI agent can call:

- **resolve_day**     — one duty day
- **resolve_period**  — a pay period, with optional summary
- **evaluate_break_compliance** — California meal/rest analysis (more packs coming)
- **apply_rounding**  — produce a rounded view alongside the exact one
- **generate_roster** — rotating-roster generation (2-2-3, 4-on-4-off, dupont, pitman, custom)
- **list_rule_packs** — discover available jurisdictions

Time-zone rule: every ISO timestamp must carry an explicit offset. The engine never
reads the host timezone. DST days work because offsets are explicit.

Source: https://github.com/arifur9993/attendance-engine
`;

const API_MARKDOWN = `# attendance-engine — quick API reference

## resolve_day(input)

\`\`\`
input = {
  date: 'YYYY-MM-DD',
  punches: [{ at: 'ISO with offset', source?, location? }, ...],
  shift: { start: 'HH:MM', end: 'HH:MM', breaks?, graceIn?, graceOut?, minHalfDayMinutes?, flexible? },
  policy?: { pairing?, treatMissingOutAs?, midnightCutover?, lateAfterGrace?,
             otThresholdMinutes?, otRoundingUnit?, otMode?, standardDayMinutes?,
             dedupeSeconds?, tzOffsetMinutes? },
  leave?, holiday?, weekend?
}
\`\`\`

Returns \`DayResult\`: status, firstIn, lastOut, workedMinutes, lateByMinutes,
earlyOutMinutes, otMinutes, spansMidnight, breaksDeducted, flags, segments.

## evaluate_break_compliance({ input, jurisdiction, waivers? })

Returns per-meal and per-rest analysis with hour-premiums owed (capped 1 + 1 per day
under CA) and presumption risk per Donohue v. AMN. Waivers can be \`first-meal\` (valid
on shifts ≤ 6h) or \`second-meal\` (≤ 12h, only if first not waived).

## More

Full docs: https://github.com/arifur9993/attendance-engine/blob/main/packages/core/docs/api.md
`;

export function registerDocsResources(server: McpServer): void {
  server.resource(
    'overview',
    'attendance://docs/overview',
    {
      title: 'attendance-engine — overview',
      description: 'Project overview, time-zone rules, list of available tools.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: OVERVIEW_MARKDOWN,
        },
      ],
    }),
  );

  server.resource(
    'api',
    'attendance://docs/api',
    {
      title: 'attendance-engine — API quick reference',
      description: 'Compact reference for the tools exposed by this MCP server.',
      mimeType: 'text/markdown',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'text/markdown',
          text: API_MARKDOWN,
        },
      ],
    }),
  );

  server.resource(
    'rules-ca',
    'attendance://rules/CA',
    {
      title: 'California meal & rest rule pack',
      description:
        'The California (Labor Code §§ 226.7, 512; IWC wage orders) meal/rest rule pack used by evaluate_break_compliance.',
      mimeType: 'application/json',
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: 'application/json',
          text: JSON.stringify(CA_BREAK_RULES, null, 2),
        },
      ],
    }),
  );
}
