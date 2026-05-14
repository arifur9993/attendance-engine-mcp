/**
 * End-to-end roundtrip: spin up the MCP server with an in-memory transport,
 * connect a client, and exercise each tool / resource / prompt.
 *
 * No stdio, no subprocess — fully in-process and deterministic.
 */

import { describe, expect, it } from 'vitest';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { createServer } from '../src/server.js';

async function connected(): Promise<Client> {
  const server = createServer();
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  return client;
}

/** Parse the first text-content block as JSON. */
function parsed<T>(result: { content: Array<{ type: string; text?: string }> }): T {
  const block = result.content[0];
  if (!block || block.type !== 'text' || typeof block.text !== 'string') {
    throw new Error('Expected a text content block in tool result.');
  }
  return JSON.parse(block.text) as T;
}

describe('attendance-engine MCP server', () => {
  it('lists all registered tools', async () => {
    const client = await connected();
    const { tools } = await client.listTools();
    const names = tools.map((t) => t.name).sort();
    expect(names).toEqual([
      'apply_rounding',
      'audit_period_compliance',
      'diagnose_punches',
      'evaluate_break_compliance',
      'generate_roster',
      'list_rule_packs',
      'resolve_day',
      'resolve_period',
    ]);
  });

  it('lists resources (overview, api, CA rules)', async () => {
    const client = await connected();
    const { resources } = await client.listResources();
    const uris = resources.map((r) => r.uri).sort();
    expect(uris).toEqual([
      'attendance://docs/api',
      'attendance://docs/overview',
      'attendance://rules/CA',
    ]);
  });

  it('lists prompts', async () => {
    const client = await connected();
    const { prompts } = await client.listPrompts();
    const names = prompts.map((p) => p.name).sort();
    expect(names).toEqual(['analyse_timecard', 'roster_planner']);
  });

  it('resolve_day returns a structured DayResult', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'resolve_day',
      arguments: {
        date: '2026-06-01',
        punches: [
          { at: '2026-06-01T08:57:00+06:00' },
          { at: '2026-06-01T18:04:00+06:00' },
        ],
        shift: { start: '09:00', end: '18:00', graceIn: 10 },
        policy: { pairing: 'first-last' },
      },
    });
    const result = parsed<{
      status: string;
      workedMinutes: number;
      lateByMinutes: number;
      otMinutes: number;
    }>(raw as never);
    expect(result.status).toBe('present');
    expect(result.workedMinutes).toBe(547);
    expect(result.otMinutes).toBe(4);
    expect(result.lateByMinutes).toBe(0);
  });

  it('resolve_period returns days + summary', async () => {
    const client = await connected();
    const day = {
      date: '2026-06-01',
      punches: [
        { at: '2026-06-01T08:58:00+06:00' },
        { at: '2026-06-01T18:02:00+06:00' },
      ],
      shift: { start: '09:00', end: '18:00', graceIn: 10 },
      policy: { pairing: 'first-last' as const },
    };
    const raw = await client.callTool({
      name: 'resolve_period',
      arguments: { days: [day, { ...day, date: '2026-06-02' }] },
    });
    const result = parsed<{
      days: Array<{ status: string }>;
      summary: { days: number; presentDays: number };
    }>(raw as never);
    expect(result.days).toHaveLength(2);
    expect(result.summary.days).toBe(2);
    expect(result.summary.presentDays).toBe(2);
  });

  it('evaluate_break_compliance flags a late meal under CA', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'evaluate_break_compliance',
      arguments: {
        input: {
          date: '2026-06-01',
          punches: [
            { at: '2026-06-01T09:00:00+06:00' },
            { at: '2026-06-01T14:30:00+06:00' },
            { at: '2026-06-01T15:00:00+06:00' },
            { at: '2026-06-01T18:00:00+06:00' },
          ],
          shift: { start: '09:00', end: '18:00', graceIn: 10 },
          policy: { pairing: 'in-out-pairs' },
        },
        jurisdiction: 'CA',
      },
    });
    const out = parsed<{
      compliance: {
        meals: Array<{ status: string; premiumOwed: boolean }>;
        premiumsOwed: { meal: number; rest: number };
        presumptionRisk: string;
      };
    }>(raw as never);
    expect(out.compliance.meals[0]?.status).toBe('late');
    expect(out.compliance.premiumsOwed.meal).toBe(1);
    expect(out.compliance.presumptionRisk).toBe('high');
  });

  it('apply_rounding returns exact + rounded views', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'apply_rounding',
      arguments: {
        input: {
          date: '2026-06-01',
          punches: [
            { at: '2026-06-01T08:57:00+06:00' },
            { at: '2026-06-01T18:04:00+06:00' },
          ],
          shift: { start: '09:00', end: '18:00', graceIn: 10 },
          policy: { pairing: 'first-last' as const },
        },
        rounding: { unit: 15, mode: 'down' as const },
      },
    });
    const out = parsed<{ exact: { workedMinutes: number }; rounded: { workedMinutes: number } }>(raw as never);
    expect(out.exact.workedMinutes).toBe(547);
    expect(out.rounded.workedMinutes).toBe(540);
  });

  it('generate_roster expands a built-in pattern', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'generate_roster',
      arguments: { pattern: '4-on-4-off', startDate: '2026-06-01', days: 8 },
    });
    const roster = parsed<Array<{ date: string; shift: unknown }>>(raw as never);
    expect(roster).toHaveLength(8);
    expect(roster[0]?.date).toBe('2026-06-01');
    expect(roster[0]?.shift).not.toBeNull();
    expect(roster[4]?.shift).toBeNull();
  });

  it('list_rule_packs surfaces the CA pack', async () => {
    const client = await connected();
    const raw = await client.callTool({ name: 'list_rule_packs', arguments: {} });
    const out = parsed<{ packs: Array<{ id: string; label: string }> }>(raw as never);
    expect(out.packs.map((p) => p.id)).toContain('CA');
  });

  it('resolve_period with summary: false returns days only', async () => {
    const client = await connected();
    const day = {
      date: '2026-06-01',
      punches: [
        { at: '2026-06-01T08:58:00+06:00' },
        { at: '2026-06-01T18:02:00+06:00' },
      ],
      shift: { start: '09:00', end: '18:00', graceIn: 10 },
      policy: { pairing: 'first-last' as const },
    };
    const raw = await client.callTool({
      name: 'resolve_period',
      arguments: { days: [day], summary: false },
    });
    const result = parsed<{ days: Array<{ status: string }>; summary?: unknown }>(raw as never);
    expect(result.days).toHaveLength(1);
    expect(result.summary).toBeUndefined();
  });

  it('reads the api docs resource', async () => {
    const client = await connected();
    const { contents } = await client.readResource({ uri: 'attendance://docs/api' });
    const first = contents[0];
    if (!first || !('text' in first)) throw new Error('expected text resource contents');
    expect(first.mimeType).toBe('text/markdown');
    expect(first.text).toMatch(/resolve_day/);
  });

  it('renders the roster_planner prompt with substitutions', async () => {
    const client = await connected();
    const out = await client.getPrompt({
      name: 'roster_planner',
      arguments: { pattern: '4-on-4-off', startDate: '2026-06-01', days: '28' },
    });
    const first = out.messages[0];
    if (!first || first.content.type !== 'text') throw new Error('expected text message');
    expect(first.content.text).toContain('4-on-4-off');
    expect(first.content.text).toContain('2026-06-01');
    expect(first.content.text).toContain('generate_roster');
  });

  it('reads the overview resource', async () => {
    const client = await connected();
    const { contents } = await client.readResource({ uri: 'attendance://docs/overview' });
    const first = contents[0];
    if (!first || !('text' in first)) throw new Error('expected text resource contents');
    expect(first.mimeType).toBe('text/markdown');
    expect(first.text).toMatch(/attendance-engine/i);
  });

  it('reads the CA rules resource as JSON', async () => {
    const client = await connected();
    const { contents } = await client.readResource({ uri: 'attendance://rules/CA' });
    const first = contents[0];
    if (!first || !('text' in first) || typeof first.text !== 'string') {
      throw new Error('expected text resource contents');
    }
    const parsedRules = JSON.parse(first.text) as { id: string; meal: { mustStartByWorkedHour: number } };
    expect(parsedRules.id).toBe('CA');
    expect(parsedRules.meal.mustStartByWorkedHour).toBe(5);
  });

  it('audit_period_compliance aggregates premiums across days', async () => {
    const client = await connected();
    const cleanDay = {
      date: '2026-06-01',
      punches: [
        { at: '2026-06-01T09:00:00+06:00' },
        { at: '2026-06-01T13:00:00+06:00' },
        { at: '2026-06-01T13:35:00+06:00' },
        { at: '2026-06-01T18:00:00+06:00' },
      ],
      shift: { start: '09:00', end: '18:00', graceIn: 10 },
      policy: { pairing: 'in-out-pairs' as const },
    };
    const lateMealDay = {
      date: '2026-06-02',
      punches: [
        { at: '2026-06-02T09:00:00+06:00' },
        { at: '2026-06-02T14:30:00+06:00' },
        { at: '2026-06-02T15:00:00+06:00' },
        { at: '2026-06-02T18:00:00+06:00' },
      ],
      shift: { start: '09:00', end: '18:00', graceIn: 10 },
      policy: { pairing: 'in-out-pairs' as const },
    };
    const raw = await client.callTool({
      name: 'audit_period_compliance',
      arguments: {
        employeeId: 'EMP-001',
        jurisdiction: 'CA',
        days: [cleanDay, lateMealDay],
      },
    });
    const out = parsed<{
      employeeId: string | null;
      daysAnalysed: number;
      totalPremiumHours: { meal: number; rest: number };
      daysAtRisk: number;
      highRiskDays: string[];
    }>(raw as never);
    expect(out.employeeId).toBe('EMP-001');
    expect(out.daysAnalysed).toBe(2);
    expect(out.totalPremiumHours.meal).toBe(1);
    expect(out.daysAtRisk).toBeGreaterThanOrEqual(1);
    expect(out.highRiskDays).toContain('2026-06-02');
  });

  it('diagnose_punches recommends "usable" for a clean multi-segment day and computes gaps', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'diagnose_punches',
      arguments: {
        date: '2026-06-01',
        punches: [
          { at: '2026-06-01T09:03:00+06:00' },
          { at: '2026-06-01T13:01:00+06:00' },
          { at: '2026-06-01T13:48:00+06:00' },
          { at: '2026-06-01T18:02:00+06:00' },
        ],
      },
    });
    const out = parsed<{
      count: number;
      segments: number;
      longestGapMinutes: number;
      shortestGapMinutes: number;
      flags: string[];
      recommendation: 'usable' | 'review' | 'reject';
    }>(raw as never);
    expect(out.count).toBe(4);
    expect(out.segments).toBe(2);
    expect(out.longestGapMinutes).toBe(47);   // 13:01 → 13:48
    expect(out.shortestGapMinutes).toBe(47);
    expect(out.recommendation).toBe('usable');
    expect(out.flags).not.toContain('odd-punch-count');
  });

  it('diagnose_punches recommends "review" when only duplicate-punch is flagged', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'diagnose_punches',
      arguments: {
        date: '2026-06-01',
        punches: [
          { at: '2026-06-01T09:02:00+06:00' },
          { at: '2026-06-01T09:02:20+06:00' },   // dropped as duplicate
          { at: '2026-06-01T18:03:00+06:00' },
        ],
      },
    });
    const out = parsed<{ recommendation: 'usable' | 'review' | 'reject'; flags: string[] }>(raw as never);
    expect(out.flags).toContain('duplicate-punch');
    expect(out.recommendation).toBe('review');
  });

  it('diagnose_punches flags an odd-count punch set as reject', async () => {
    const client = await connected();
    const raw = await client.callTool({
      name: 'diagnose_punches',
      arguments: {
        date: '2026-06-01',
        punches: [
          { at: '2026-06-01T09:00:00+06:00' },
          { at: '2026-06-01T13:00:00+06:00' },
          { at: '2026-06-01T14:00:00+06:00' },
        ],
      },
    });
    const out = parsed<{
      count: number;
      recommendation: 'usable' | 'review' | 'reject';
      flags: string[];
      issues: string[];
    }>(raw as never);
    expect(out.count).toBe(3);
    expect(out.recommendation).toBe('reject');
    expect(out.flags).toContain('odd-punch-count');
  });

  it('renders the analyse_timecard prompt with substitutions', async () => {
    const client = await connected();
    const out = await client.getPrompt({
      name: 'analyse_timecard',
      arguments: {
        date: '2026-06-01',
        jurisdiction: 'CA',
        shift: '09:00–18:00, 10-min grace',
        punches: '2026-06-01T09:00:00+06:00, 2026-06-01T18:00:00+06:00',
      },
    });
    const first = out.messages[0];
    if (!first || first.content.type !== 'text') throw new Error('expected text message');
    expect(first.content.text).toContain('2026-06-01');
    expect(first.content.text).toContain('CA');
    expect(first.content.text).toContain('resolve_day');
  });
});
