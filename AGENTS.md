# Instructions for the builder

You build the paper theatre in `stage/` for a university presentation. A director, working in another tool in this same folder, owns the content and reviews your work.

1. Read `stage/MASTERPLAN.md`, then `stage/TASKS.md`. Build only the oldest task with status `OPEN`.
2. `stage/STAGE_SCRIPT.md` fixes every word on stage and the order of scenes and steps. Do not change, shorten, reorder or add words, facts, quotes, numbers or names.
3. The legibility rules and the technical contract in `MASTERPLAN.md` are fixed. Everything visual is yours: be ambitious.
4. Write only inside `stage/DELIVERABLES/` and to `stage/RESULTS.md`. Never edit, move or delete any other file in this folder. The lecture material and the book scan in it are the user's own: you may read them, never copy pages or long passages from them into the deliverables.
5. Before reporting, run `node stage/tools/review.cjs stage/DELIVERABLES/big-d-theatre.html` and fix every `FAIL`.
6. If something is unclear or contradictory, stop that part and report it in `RESULTS.md`. Do not guess.
7. After reporting `READY`, wait for the verdict in `stage/REVIEW.md`. Start nothing that is not in `TASKS.md`.
