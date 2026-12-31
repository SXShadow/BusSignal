# Progress log

## Local prototype

- Completed — Built the commuter arrivals view, schematic map, driver simulator, timestamped observation endpoint and local health check.
- Checks — `npm run check` and all five `npm test` cases passed. Tests covered ETA eligibility, the exact 60-second boundary, signal recovery, invalid input, delayed and duplicate observations, HTTP routes and reset.
- Browser — Changed stops and observed an ETA change. Paused Bus 12 and advanced two minutes. Its marker stayed at the last reported position, and the ETA disappeared. On resume the marker moved and the estimate returned. At 360 px the page fit without horizontal scrolling. Keyboard activation and reset were also checked.
- Local load — 100 arrival requests with 10 concurrent clients succeeded. Observed p95 was 7.48 ms on this Mac with one simulated route and two buses.
- Open — Real fleet feed, commuter research, public hosting, and ETA accuracy with traffic and dwell times. A full accessibility audit and a browser network-disconnect simulation are pending.
- Evidence — Foundation checkpoint `9d4a812`. Implementation and checks are in this repository.

## Foundation checkpoint

- Completed — Selected SIH25013, scoped one route and two simulated buses, and documented freshness, ETA and recovery rules.
- Evidence — All ten Markdown templates have BusSignal content.
- Open — Real-world telemetry cadence and commuter needs.
- Next action — Implement the route model, HTTP API, commuter view and driver simulator. Run the demo and record evidence.
