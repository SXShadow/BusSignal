# Requirements

## Problem and actors

Commuters in small cities may have limited information about the current position of a bus. Arriving at a stop does not tell them whether the bus is approaching, has passed, or has stopped reporting. We will validate existing workarounds and how long commuters are comfortable waiting through a short interview. Drivers or fleet operators provide updates. The first release simulates that role locally.

## Functional requirements

| ID | Actor | Requirement and acceptance criteria |
|---|---|---|
| FR-01 | Commuter | Select any served stop and see the route and buses. An unknown stop ID returns 404. |
| FR-02 | Commuter | See ETA for an approaching bus with a fresh observation and positive reported speed. At the stop, show At stop. Beyond it, show Passed stop. A stationary approaching bus displays ETA unavailable. |
| FR-03 | Commuter | See observation age. At 60 seconds or older, show Last seen and hide the ETA. Fresh valid telemetry restores it when the bus is approaching. |
| FR-04 | Commuter | Fetch arrivals for the selected stop on demand and poll every five seconds. A network failure visibly marks the view disconnected and removes numeric ETAs until a successful refresh. |
| FR-05 | Driver simulator | Advance a bus along the route or pause transmission. While paused, simulated movement never overwrites a commuter's last observed position. Resuming publishes the current position. |
| FR-06 | Driver simulator | Advance the simulation clock and reset the scenario. Reject unknown buses, invalid actions and zero or negative clock jumps. |
| FR-07 | Telemetry source | Publish an observation with position, speed and observed time. Reject future, off-route, duplicate or out-of-order messages without changing the latest accepted observation. |

## Quality and access

| ID | Target and check |
|---|---|
| NFR-01 | No numeric ETA on a stale, stationary, passed or disconnected arrival. Check browser states and API boundary cases. |
| NFR-02 | The route, stop selector and simulation controls fit at 360 px and support keyboard use. Check with a real browser. |
| NFR-03 | Target p95 below 300 ms for 100 local arrival requests with 10 concurrent clients. Treat this as a proposed load target until measured. |
| NFR-04 | No third-party service or paid account for the local demo. Run the app without package installation. |
| NFR-05 | A delayed observation cannot replace a more recent one. Test that rejection preserves the last accepted telemetry. |

Routes travel in one direction. Positions are metres along a mapped route. Updates have a strictly increasing observation time per bus. Estimated arrival time uses remaining route distance and reported speed. The age threshold, precise stop data, and fleet access model need validation before deployment.
