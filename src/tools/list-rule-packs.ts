import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { BREAK_RULE_SETS } from '@attendance-engine/core';
import { jsonText } from '../util.js';

export function registerListRulePacks(server: McpServer): void {
  server.tool(
    'list_rule_packs',
    'List bundled jurisdiction rule packs (meal/rest compliance). Returns each pack with id, human label, citation source, and full rule definitions.',
    {},
    async () => {
      const packs = Object.values(BREAK_RULE_SETS).map((pack) => ({
        id: pack.id,
        label: pack.label,
        source: pack.source,
        rules: { meal: pack.meal, rest: pack.rest },
      }));
      return { content: [jsonText({ packs })] };
    },
  );
}
