# Instructions for coding assistants

Read README.md, AI_CONTEXT.md, docs/PROGRESS.md and the relevant design documents. Inspect affected files before editing. Explain substantial changes before implementation and preserve unrelated work.

- Keep the ETA and telemetry validation on the server. An old observation must never produce a current ETA.
- Use metres internally and seconds for simulation time. Make clock-based tests deterministic.
- Keep sample locations and identities fictional. Leave secrets, browser profiles and generated data out of Git.
- Ask before changing the stack or adding dependencies. Run `npm run check` and `npm test`. Follow the README demo for browser checks and record actual results and limitations.
