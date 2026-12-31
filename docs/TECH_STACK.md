# Technology choices

| Layer | Options | First release choice and trade-off |
|---|---|---|
| Interface | Native HTML/CSS/JS, React | Native controls and browser JavaScript. Two views and no bundler are enough for this workflow. |
| Server | Node HTTP, Express | Built-in Node HTTP, with a separate simulator module. Express would help if the API grows. |
| State | In-memory model, SQLite, PostgreSQL | In memory to allow a repeatable reset. A deployed fleet would need durable observations. |
| Updates | HTTP polling, WebSockets | Poll every five seconds. Short-lived requests are simple, with up to one polling interval of UI delay. |
| Route map | External map provider, schematic | Render the ordered stops and bus positions from route distances. A real road map needs vetted geometry and map data. |
| ETA | Distance divided by speed, historical segment model | Start with current reported speed. Include freshness checks and no numeric ETA for a stopped bus. |
| Verification | Node test runner, browser end-to-end suite | Built-in tests for business rules and the HTTP API. Use a browser walkthrough for the interview path. |

Tests and a browser demo verified that advancing the clock with transmission paused produces a stale response and no ETA. Resuming restores a fresh observation and an estimate. See [progress](PROGRESS.md) for the measured results.
