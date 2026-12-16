# Results

Owner: the builder. Append one entry per delivery; never rewrite older entries. The director reads this file and never edits it.

Entry format:

```
## T01 · round 1 · READY            (or: STOPPED)
Date:
Built:            what exists now, scene by scene
Run / build:      the exact command that produces DELIVERABLES/big-d-theatre.html
Design system:    type sizes, colour families, card types (first delivery only; later: what changed)
Review tool:      the last lines of `node tools/review.cjs …`
Unsure about:     decisions you would like checked
Stopped on:       anything unclear or contradictory in the script or the contract, and what you did instead
```
