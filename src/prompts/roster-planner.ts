import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';

export function registerRosterPlannerPrompt(server: McpServer): void {
  server.prompt(
    'roster_planner',
    'Walk a model through building a rotating roster using the generate_roster tool.',
    {
      pattern: z
        .string()
        .describe('Pattern name ("2-2-3", "4-on-4-off", "dupont", "pitman") or a description of a custom cycle.'),
      startDate: z.string().describe('Start date, YYYY-MM-DD.'),
      days: z.string().describe('How many days to generate, e.g. "28".'),
    },
    async (args) => ({
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: `You have access to the \`attendance-engine\` MCP tools. Build a \
${args.pattern} roster starting ${args.startDate} for ${args.days} days by calling \
\`generate_roster\`. Then format the result as a Markdown table with columns: Date, \
Day of week, Shift label, Start, End. Highlight rest days.`,
          },
        },
      ],
    }),
  );
}
