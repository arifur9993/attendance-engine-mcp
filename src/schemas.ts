/**
 * Zod schemas mirroring the public types of @attendance-engine/core.
 *
 * These are kept in sync with the engine's TypeScript types but live here so the MCP
 * server can produce clean JSON-schema descriptions for tool clients. When the engine
 * adds a field, mirror it here.
 */

import { z } from 'zod';

export const PunchSchema = z.object({
  at: z
    .string()
    .describe('ISO-8601 instant with an explicit offset, e.g. "2026-06-01T08:57:00+06:00".'),
  source: z.enum(['biometric', 'mobile', 'manual', 'web']).optional(),
  location: z.string().optional(),
});

export const BreakWindowSchema = z.object({
  start: z.string().regex(/^\d{2}:\d{2}$/),
  end: z.string().regex(/^\d{2}:\d{2}$/),
  paid: z.boolean(),
});

export const ShiftConfigSchema = z.object({
  start: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .describe('Scheduled start, HH:MM, worksite local wall-clock.'),
  end: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .describe('Scheduled end, HH:MM. If <= start, the shift is overnight and ends on the next day.'),
  breaks: z.array(BreakWindowSchema).optional(),
  graceIn: z.number().int().min(0).optional(),
  graceOut: z.number().int().min(0).optional(),
  minHalfDayMinutes: z.number().int().min(0).optional(),
  flexible: z.boolean().optional(),
});

export const AttendancePolicySchema = z.object({
  pairing: z.enum(['first-last', 'in-out-pairs']).optional(),
  treatMissingOutAs: z.enum(['absent', 'shift-end', 'half-day', 'flag-only']).optional(),
  midnightCutover: z.enum(['shift-anchored', 'calendar-day']).optional(),
  lateAfterGrace: z.enum(['mark-late', 'deduct', 'ignore']).optional(),
  otThresholdMinutes: z.number().int().min(0).optional(),
  otRoundingUnit: z.number().int().min(1).optional(),
  otMode: z.enum(['shift-based', 'fixed-hours', 'daily-cap']).optional(),
  standardDayMinutes: z.number().int().min(0).optional(),
  dedupeSeconds: z.number().int().min(0).optional(),
  tzOffsetMinutes: z.number().int().optional(),
});

export const LeaveDaySchema = z.object({
  type: z.string().optional(),
  halfDay: z.boolean().optional(),
});

export const ResolveDayInputSchema = z.object({
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .describe('Duty date in worksite local wall-clock, YYYY-MM-DD.'),
  punches: z.array(PunchSchema),
  shift: ShiftConfigSchema,
  policy: AttendancePolicySchema.optional(),
  leave: LeaveDaySchema.nullable().optional(),
  holiday: z.boolean().optional(),
  weekend: z.boolean().optional(),
});

export const RosterPatternSchema = z.union([
  z.enum(['2-2-3', '4-on-4-off', 'dupont', 'pitman']),
  z.object({
    custom: z.array(
      z.union([
        z.literal('off'),
        z.object({
          label: z.string(),
          start: z.string().regex(/^\d{2}:\d{2}$/),
          end: z.string().regex(/^\d{2}:\d{2}$/),
        }),
      ]),
    ),
  }),
]);

export const RoundingOptionsSchema = z.object({
  unit: z.number().int().min(1),
  mode: z.enum(['nearest', 'up', 'down']).optional(),
  applyTo: z
    .array(z.enum(['workedMinutes', 'otMinutes', 'lateByMinutes', 'earlyOutMinutes', 'breaksDeducted']))
    .optional(),
});
