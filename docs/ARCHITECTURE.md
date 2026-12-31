# Architecture and data

```mermaid
flowchart LR
  Driver[Driver simulator] -->|Actions and observations| API[Node HTTP API]
  Rider[Commuter browser] -->|Selected stop| API
  API --> Model[Route, ETA and telemetry rules]
  Model --> State[In-memory scenario]
```

The browser serves two views from one page. The commuter view polls and renders API results. The driver console moves a bus in the simulation, pauses and resumes transmission, advances time and resets the scenario. Both views can run in separate tabs.

| Entity | Key | Relationships and constraints |
|---|---|---|
| Route | Fixed demo ID | One route has ordered stops and two buses. |
| Stop | Stop ID | Each position is distance along the route in metres. |
| Bus | Bus ID | The simulator stores actual position and a signal flag. The last observed telemetry is a separate field. |
| Observation | Bus ID and observation time | Position must lie on the route, speed must be plausible, and the time must increase per bus. |

## Request lifecycle

1. Driver moves Bus 12. If signal is on, the simulator records position, speed and observation time. While paused, only the physical position changes.
2. The commuter selects Market Square. The API computes the age and remaining distance from the accepted observation, classifies the arrival, and calculates an estimate only when the input supports one.
3. If the observation is at least 60 seconds old, the server returns the last observed position and a null ETA. When a bus resumes, its latest simulated position becomes the accepted observation.
4. The browser clears estimates immediately on a failed refresh and retries on the next poll. Duplicate, delayed and invalid telemetry returns an error without changing the last observation.

Demo state is disposable. Reset and restart restore the same scenario. A hosted pilot needs authenticated telemetry and persistent storage.
