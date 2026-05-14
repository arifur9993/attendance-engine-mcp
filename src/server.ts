/**
 * Build a fully-registered McpServer.
 *
 * Exported for embedding (and for the test suite to wire an in-memory transport).
 * The CLI module connects this to stdio; you can also connect it to any other
 * transport (HTTP/SSE, WebSocket) if the SDK provides one.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { registerResolveDay } from './tools/resolve-day.js';
import { registerResolvePeriod } from './tools/resolve-period.js';
import { registerEvaluateBreakCompliance } from './tools/evaluate-break-compliance.js';
import { registerApplyRounding } from './tools/apply-rounding.js';
import { registerGenerateRoster } from './tools/generate-roster.js';
import { registerListRulePacks } from './tools/list-rule-packs.js';
import { registerAuditPeriodCompliance } from './tools/audit-period-compliance.js';
import { registerDiagnosePunches } from './tools/diagnose-punches.js';
import { registerDocsResources } from './resources/docs.js';
import { registerAnalyseTimecardPrompt } from './prompts/analyse-timecard.js';
import { registerRosterPlannerPrompt } from './prompts/roster-planner.js';

export interface CreateServerOptions {
  /** Override the advertised server name (default: 'attendance-engine'). */
  name?: string;
  /** Override the advertised server version (default: matches package.json). */
  version?: string;
}

export function createServer(options: CreateServerOptions = {}): McpServer {
  const server = new McpServer({
    name: options.name ?? 'attendance-engine',
    version: options.version ?? '0.1.0',
  });

  // Tools — the work surface.
  registerResolveDay(server);
  registerResolvePeriod(server);
  registerEvaluateBreakCompliance(server);
  registerApplyRounding(server);
  registerGenerateRoster(server);
  registerListRulePacks(server);
  registerAuditPeriodCompliance(server);
  registerDiagnosePunches(server);

  // Resources — docs + rule packs.
  registerDocsResources(server);

  // Prompts — guided workflows.
  registerAnalyseTimecardPrompt(server);
  registerRosterPlannerPrompt(server);

  return server;
}
