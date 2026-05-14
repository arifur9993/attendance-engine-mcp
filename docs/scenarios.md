# Scenarios — real conversations, real tool calls

Five end-to-end conversations with an MCP host (Claude Desktop here). Each shows the prompt, the tool call Claude made, the JSON the server returned, and the answer the user got back. Use these as a script for your own demo recordings, or paste them into a deck.

> If you want to follow along live, the install snippet for your host is in the [main README](../README.md#-install--pick-your-host).

---

## 1. *"Did the night-shift nurse get her meal break?"*

The classic. Overnight shifts trip up every product that tries to answer this with a simple `BETWEEN` query. Sara's clock-out lands on the *next* calendar day, but it belongs to the *previous* duty.

### Conversation

> **You:** Sara is on the 22:00→06:00 shift, duty date June 1st 2026, in Bangladesh (+06:00). Her punches were:
>
> - 2026-06-01T21:54:00+06:00 *(arrived)*
> - 2026-06-02T02:00:00+06:00 *(meal out)*
> - 2026-06-02T02:30:00+06:00 *(meal in)*
> - 2026-06-02T06:18:00+06:00 *(left)*
>
> Apply California rules. Did she get her meal break? Any overtime?

### What Claude did

Called `evaluate_break_compliance` with:

```jsonc
{
  "input": {
    "date": "2026-06-01",
    "punches": [
      { "at": "2026-06-01T21:54:00+06:00" },
      { "at": "2026-06-02T02:00:00+06:00" },
      { "at": "2026-06-02T02:30:00+06:00" },
      { "at": "2026-06-02T06:18:00+06:00" }
    ],
    "shift": { "start": "22:00", "end": "06:00" },
    "policy": { "pairing": "in-out-pairs", "midnightCutover": "shift-anchored" }
  },
  "jurisdiction": "CA"
}
```

The server resolved her day:

```jsonc
{
  "result": {
    "status": "present",
    "spansMidnight": true,
    "workedMinutes": 474,           // 7h54m on-clock, 30-min meal deducted = 7h54m worked
    "lateByMinutes": 0,
    "otMinutes": 18,                // 06:00 → 06:18
    "segments": [
      { "in": "2026-06-01T21:54:00+06:00", "out": "2026-06-02T02:00:00+06:00", "minutes": 246 },
      { "in": "2026-06-02T02:30:00+06:00", "out": "2026-06-02T06:18:00+06:00", "minutes": 228 }
    ]
  },
  "compliance": {
    "meals": [{ "index": 1, "status": "compliant", "startedAtWorkedHour": 4.1, "durationMin": 30, "premiumOwed": false }],
    "rest": { "expected": 2, "status": "compliant", "premiumOwed": false },
    "premiumsOwed": { "meal": 0, "rest": 0 },
    "presumptionRisk": "low"
  }
}
```

### What you saw

> **Claude:** Sara worked 7h54m net on her June 1st duty date. Her shift crossed midnight — the clock-out at 06:18 on June 2nd is correctly attributed to the June 1st duty. She took a 30-minute meal beginning at her 4-hour mark, which is compliant under California's "before the end of the 5th hour" rule. Two paid rest periods can be inferred from the gap pattern. She left 18 minutes past schedule — that's 18 minutes of overtime. No premiums owed. Risk: low.

---

## 2. *"Audit June for employee EMP-007"*

The big one. Pre-payroll triage. You have 30 days of punches; you want to know which days a human needs to look at *before* you cut paychecks.

### Conversation

> **You:** Run an `audit_period_compliance` for employee `EMP-007` covering the 22 working days of June 2026. Use California rules. I'm attaching the punch data as JSON.

### What Claude did

Called `audit_period_compliance` with the array of 22 `ResolveDayInput` entries. Server response (abridged):

```jsonc
{
  "employeeId": "EMP-007",
  "jurisdiction": "CA",
  "daysAnalysed": 22,
  "workedHours": 178.5,
  "overtimeHours": 7.25,
  "totalPremiumHours": { "meal": 3, "rest": 0 },
  "daysAtRisk": 5,
  "highRiskDays": ["2026-06-04", "2026-06-12", "2026-06-22"],
  "presumptionRiskCounts": { "low": 17, "medium": 2, "high": 3 },
  "daysByStatus": { "present": 18, "late": 3, "absent": 1 },
  "flagCounts": { "duplicate-punch": 2, "round-number-bias": 1 },
  "waiverIssues": [],
  "perDay": [/* 22 entries with result + compliance per day */]
}
```

### What you saw

> **Claude:** 3 high-risk days in June for EMP-007 — June 4, June 12, June 22. All three are late meals (meal started after the 5th hour). Total meal-period premium hours owed: **3 hours at the regular rate**. No rest violations. Two duplicate punches were dropped on June 8 (worth a quick look at the device dedup window). One day flagged for round-number bias — every punch on a 5-minute boundary — which usually means manual entry. Recommend: review June 4 / 12 / 22 with the employee before payroll, and audit the June 17 manual-entry source.

This is the conversation an HR ops lead wants to have on the 25th of every month.

---

## 3. *"Can I trust these punches?"*

Triage *before* you commit. Useful when ingesting from a flaky device, after a migration, or when a manager re-enters punches manually.

### Conversation

> **You:** Quick gut check. Date 2026-06-01. I have punches at 09:00, 13:00, and 14:00. Should I trust them?

### What Claude did

Called `diagnose_punches`. Server returned:

```jsonc
{
  "date": "2026-06-01",
  "count": 3,
  "firstIn": "2026-06-01T09:00:00+06:00",
  "lastOut": "2026-06-01T14:00:00+06:00",
  "segments": 1,
  "longestGapMinutes": 60,
  "shortestGapMinutes": 60,
  "flags": ["odd-punch-count", "round-number-bias"],
  "issues": [
    "Odd punch count — at least one in or out is missing.",
    "Every punch lands on a 5-minute boundary with zero seconds — likely manual entry, not a device read."
  ],
  "recommendation": "reject"
}
```

### What you saw

> **Claude:** **Don't trust them as-is.** The count is odd — one in or out is missing, so worked time would be a guess. Worse: every punch lands exactly on a 5-minute boundary with zero seconds. That pattern almost always means manual entry, not a device read. I'd flag this for the manager: ask whether the 14:00 was a clock-in (meaning a missing clock-out) or a clock-out (meaning a missing meal-in). Once corrected, I can re-resolve.

---

## 4. *"Build a 4-on-4-off roster for July"*

A continuous-operations roster — common for clinics, security teams, manufacturing. 12-hour day shifts.

### Conversation

> **You:** Build me a 4-on-4-off rotation for July 2026. Day shifts only.

### What Claude did

Called `generate_roster({ pattern: '4-on-4-off', startDate: '2026-07-01', days: 31 })`. Server returned a 31-entry array — work days July 1–4, 9–12, 17–20, 25–28; rest days fill the rest.

### What you saw

A nicely-formatted markdown table:

| Date | Day | Shift | Window |
|---|---|---|---|
| 2026-07-01 | Wed | day | 07:00–19:00 |
| 2026-07-02 | Thu | day | 07:00–19:00 |
| ... | ... | ... | ... |
| 2026-07-05 | Sun | — | off |
| ... | ... | ... | ... |

> **Claude:** Here's the 4-on-4-off rotation. Two natural team rotations — Team A starts July 1, Team B starts July 5 (offset by 4 days). Want me to assign actual employees or a different cycle (Pitman, DuPont, 2-2-3)?

---

## 5. *"Round to 15 minutes — but show me the exact too"*

The compliance-friendly version of time-clock rounding. California (*Donohue v. AMN*, *Camp v. Home Depot*) effectively bans rounding for meal periods and requires neutrality across populations. The pattern: keep the exact result, also compute the rounded one, prove the rounded view doesn't favor the employer.

### Conversation

> **You:** Apply 15-minute rounding (round down) to worked and OT for these punches: 08:57 and 18:04 on June 1st 2026 +06:00. Shift 09:00–18:00, graceIn 10.

### What Claude did

Called `apply_rounding`. Server returned:

```jsonc
{
  "exact":   { "workedMinutes": 547, "otMinutes": 4,  "lateByMinutes": 0, "earlyOutMinutes": 0 },
  "rounded": { "workedMinutes": 540, "otMinutes": 0,  "lateByMinutes": 0, "earlyOutMinutes": 0 }
}
```

### What you saw

> **Claude:** Exact: 547 worked minutes, 4 OT minutes. Rounded (15-min, down): 540 worked, 0 OT. **Note**: this single day's rounding *favors the employer* by 7 worked minutes and 4 OT minutes. Under California rules, you should keep both views and confirm across the full population that rounding nets out neutral or employee-favorable. If you'd like, I can audit a whole month at once.

---

## How to use these in your own demos

Each scenario above maps to one screenshot in [`screenshots/`](screenshots/). Capture them in order, and they become a 5-slide deck or a 90-second tour video that walks a viewer from "what is this" to "I get it, where do I install it."
