# How to capture the demo screenshots

The README and [`docs/scenarios.md`](../scenarios.md) reference five PNG files that live in this folder. They aren't checked in yet — they're yours to capture. This guide tells you exactly what to record, how to frame each shot, and the prompt to paste into Claude Desktop (or any MCP host).

## Quick setup

1. Make sure the server is installed and visible to your host. The [main README](../../README.md#-install--pick-your-host) has one-line config snippets.
2. Open the host. **Hide everything else.** Single window, full screen, no other tools enabled — the screenshot should be unambiguous about which capability is in use.
3. Set the theme you want for the brand: light reads cleaner on LinkedIn; dark looks more "technical."
4. On macOS use `Cmd-Shift-4` then `Spacebar` to capture a single window (no chrome). On Windows use `Win-Shift-S`. Save each at the filename listed below.

## Five shots to take

### `01-night-shift-compliance.png`

**What it shows:** Claude correctly handling an overnight shift that crosses midnight, plus the California meal-break check.

**Prompt to paste:**

> Use `evaluate_break_compliance`. Date `2026-06-01`. Shift `22:00`–`06:00`. Punches: `2026-06-01T21:54:00+06:00`, `2026-06-02T02:00:00+06:00`, `2026-06-02T02:30:00+06:00`, `2026-06-02T06:18:00+06:00`. Policy `pairing: in-out-pairs`, `midnightCutover: shift-anchored`. Jurisdiction `CA`. Walk me through the result in plain English.

**Frame:** the user message + Claude's natural-language reply. Optional: leave the tool-use card visible to prove the engine did the work.

---

### `02-period-audit.png`

**What it shows:** The big `audit_period_compliance` reaching across a month and rolling up premium hours, days at risk, and the flag heatmap.

**Setup:** synthesize 5–10 days of plausible punches in the prompt (you don't need 22 — three risky days and a handful of clean ones reads great in a screenshot).

**Prompt to paste:**

> Run `audit_period_compliance` for `EMP-007` under jurisdiction `CA`. Days:
> [paste a JSON array of 5–10 `ResolveDayInput` entries — mix in one late-meal day]
>
> Summarize in plain English: which days need review, total premium hours owed, and any flags I should worry about.

**Frame:** Claude's summary + the structured highlights ("3 days at high risk", "total premium hours: 3"). The JSON dump is less important than the rolled-up answer.

---

### `03-diagnose-punches.png`

**What it shows:** Pre-flight triage. Catching bad punches *before* trusting them.

**Prompt to paste:**

> I have punches `2026-06-01T09:00:00+06:00`, `2026-06-01T13:00:00+06:00`, `2026-06-01T14:00:00+06:00`. Can I trust these? Use `diagnose_punches`.

**Expected outcome:** recommendation = `reject` (odd punch count + round-number bias). The screenshot's value is the "don't trust these" verdict.

**Frame:** clear visibility of the `reject` recommendation and the two specific reasons.

---

### `04-roster.png`

**What it shows:** A rotating roster generated as a Markdown table.

**Prompt to paste:**

> Build me a 4-on-4-off rotation for July 2026 (`generate_roster`, pattern `4-on-4-off`, startDate `2026-07-01`, days `31`). Render as a Markdown table with columns Date, Day-of-week, Shift, Start, End. Highlight rest days.

**Frame:** the full table in Claude's reply. This one's pure eye-candy — it shows the engine handling something most apps don't (rotating rosters).

---

### `05-rounding-neutrality.png` *(bonus — uses `apply_rounding`)*

**What it shows:** Exact vs rounded side by side, with Claude explaining the neutrality consideration.

**Prompt to paste:**

> Use `apply_rounding`. Inputs: date `2026-06-01`, punches `2026-06-01T08:57:00+06:00` and `2026-06-01T18:04:00+06:00`, shift 09:00–18:00 graceIn 10, pairing `first-last`. Rounding `{ unit: 15, mode: "down" }`. Show both views and tell me whether this favors the employer.

---

## Style tips

- **Use one consistent prompt format** so the screenshots look like a series. Bold, fenced punches, the keyword tool name. Don't switch styles between shots.
- **Keep the agent's tool-use card visible** at least in shot 1 and 3. It's load-bearing trust signal: "the model didn't reason about timestamps in its head, it called a function."
- **Crop tight** to the conversation. Cut the side panel and any model-picker dropdowns.
- **PNG, retina, not JPEG.** Sharper text reproduces better when LinkedIn / Twitter compress.

## Where they're used

- The [main README](../../README.md) embeds all five inline.
- The [scenarios doc](../scenarios.md) tells the story behind each.
- These same images are good for a LinkedIn announcement post or a 60-second demo video.

When the PNGs are captured and dropped into this folder, the README pictures will populate automatically (relative paths).
