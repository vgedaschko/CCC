# Tasks

Owner: the director. The builder reads this file and never edits it.

Statuses: `OPEN` → (builder reports `READY` in `RESULTS.md`) → `ACCEPTED`, `CHANGES REQUESTED` or `ESCALATED` in `REVIEW.md`. At most three rounds per task.

Rules for every task:

1. Read `MASTERPLAN.md` (what is fixed, what is free; the technical contract) and the scenes named in the task in `STAGE_SCRIPT.md` before building.
2. Build only the scenes the task names. Do not build ahead.
3. Never change, shorten, translate, reorder or add on-stage words. Never add facts, quotes, numbers or names. If the script is unclear or cannot be met together with the legibility rules, stop that part, report it in `RESULTS.md` under "Stopped on", and go on with the parts that are clear.
4. Write only inside `DELIVERABLES/` and to `RESULTS.md`.
5. Before reporting `READY`, run `node tools/review.cjs DELIVERABLES/big-d-theatre.html` and fix every `FAIL`. Quote the last lines of its output in your report.
6. Then wait for `REVIEW.md`. On `CHANGES REQUESTED`, fix exactly the numbered points, nothing else, and report the next round.

---

## T01 · Sample: the stage, the opening and the merger

Status: `OPEN` · Round: 1 of 3 · Gate: Vincenz approves the look before any further task.

**Why:** one finished piece decides the look of the whole show. It must be good enough that the rest only has to match it.

**Build**

- The theatre itself: proscenium, curtain, stage floor, lighting, depth. This is the frame for all 25 scenes, so design it as a system: where the place tag, kicker and title sit, how a speech card looks, how a quote card differs from a plain card, how name labels look, how the two colour families (consensual / Big D, top-down / little d) appear.
- Scene `00` (opening), 2 steps.
- Scene `02` (merger), 4 steps, with the New York / Munich set and the figures Larry Nicoli and Matthias Wulf.
- The transition from `00` to `02` (in the final show, scene `01` sits between them).
- The full technical contract from `MASTERPLAN.md` for these two scenes: one offline file, state on `<html>`, `window.THEATRE`, keys, `?still=1`, text as text.

**Design freedom:** everything visual. `reference/paper-theatre-v3.html` shows the idea and the earlier look; you may keep its spirit or replace its style entirely. Aim clearly higher than the reference: richer staging, more depth, figures that act. The step from "Weeks to decide." to "A commitment." should be visible in what the two figures do, not only in their cards.

**Deliver**

- `DELIVERABLES/big-d-theatre.html` (single file, offline).
- `DELIVERABLES/src/` with the sources and the build command.
- In `RESULTS.md`: what you built, the build command, the design system in a few lines (type sizes, the two colour families, card types), what you are unsure about, and anything you stopped on.

**Accepted when**

1. `tools/review.cjs` reports no `FAIL` for scenes `00` and `02`.
2. Every scripted string is on stage at its step, with nothing added.
3. In a simulated bright room (the director washes the pictures out to about 5 : 1 contrast), every card and label is still easy to read from the back.
4. The two colour families are clearly different and each carries its letter (D or d).
5. It works with a presentation clicker (PageDown / PageUp) and from `file://` with the network off.
6. The director judges the look to be clearly stronger than the reference.
