# Analysis of v17 and what changed in v18

## Findings (v17)
| Area | Problem | Fix in v18 |
|---|---|---|
| Task simulation | Every task took a fixed 45 s, whoever did it; no deliverable was produced in simulation mode; "team subtasks" were cosmetic. | Effort estimated from type/complexity; progress driven by assignee skill x energy x morale; real work items with dependencies, hand-offs, capacity limits, review and rework. Drafts are generated. |
| Assignment | "Best available" = least-loaded person regardless of skill. | Skill-fit + load + energy scoring; managers delegate down their tree; contractors hired when nobody fits. |
| Agent behaviour | Random wandering to pantry/lounge every 16-36 s, no schedule, no fatigue. | Shifts, lunch, energy-driven breaks, stand-ups, overtime, hidden when off shift. |
| Meetings | Manual only, fixed 30 s timer, no content. | Recurring, clock-driven, generated minutes, blockers cleared. |
| Reports | Counts only. | Cycle time, SLA, first-pass rate, rework, blockers, utilisation trend, workload, energy/morale. |
| Live AI | Plan/draft only; fixed providers; no retry/timeout; Gemini key in URL. | Provider registry (+Anthropic, +OpenAI-compatible/local), retry/backoff/timeout, key in header, AI review + revision. |

## Bugs fixed
* Task state (subtasks, engine, phase, owner) was not persisted - live tasks lost their work on reload. Now saved; interrupted live runs show a Retry.
* XSS: task history and LLM-provided text were inserted unescaped; `esc()` now also escapes quotes and history is escaped.
* Agents/profile panels re-rendered every 700 ms, which could swallow clicks; now only re-render on change.
* Accepting a task credited the wrong people (lead + first 3 reports); now owner, helpers, reviewer.
* Progress was never autosaved; now every 8 s and on page hide.
* Agents could only consume one path waypoint per frame (slow at low FPS); now spend the whole step budget.
* Off-screen agents were clickable; hidden agents are excluded.

## Known limits
* Simulation drafts are structured outlines, not written content - use an AI engine for real text.
* Browser-side API keys are visible to anyone with the browser profile; use spend-limited keys.
* Verified headlessly (Chromium with a stubbed Three.js): multi-day runs, 60-task stress run, UI views, mocked Anthropic run, reload persistence. The 3D rendering itself was not exercised.
