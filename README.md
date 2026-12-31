# BusSignal

BusSignal is a small-city bus tracking prototype based on Smart India Hackathon 2025 problem SIH25013, [Real-Time Public Transport Tracking for Small Cities](https://www.ajiet.edu.in/img/activities/mech/Report_SIH_merged.pdf#page=20).

A commuter waiting for a bus needs to know whether to keep waiting or find another way to travel. A timetable gives a planned time. BusSignal uses the bus's most recent location, direction of travel and speed to estimate when it will reach the selected stop. If location updates are too old, the commuter sees when the bus was last seen and the estimate is withheld.

## Project documents

- [Requirements](docs/REQUIREMENTS.md) and [roadmap](docs/ROADMAP.md)
- [Architecture](docs/ARCHITECTURE.md) and [technology choices](docs/TECH_STACK.md)
- [Engineering practices](docs/BEST_PRACTICES.md), [decisions](docs/DECISIONS.md) and [progress](docs/PROGRESS.md)
- [AI context](AI_CONTEXT.md) and [assistant instructions](AGENTS.md)

The local prototype contains one fictional route, two simulated buses, and a clearly labelled simulation clock. Commuter interviews and real telemetry are future validation tasks.

## Run locally

Use Node.js 22 or newer and npm. There are no dependencies to install.

```sh
npm start
```

Open [http://127.0.0.1:3100](http://127.0.0.1:3100). If that port is busy, run `PORT=3101 npm start`. The two tabs inside the app share the same demo state. You can also open Arrivals and the Driver simulator in separate browser tabs.

## One-minute interview demo

1. On **Arrivals**, select **Market Square** and point out Bus 12's estimated arrival and last-observed time.
2. Open **Driver simulator**. Select **Reset demo** if you already ran a scenario, then **Pause Bus 12 signal** and **Advance 2 minutes**.
3. Return to **Arrivals**. Bus 12 shows **Last seen 2 minutes ago** with no arrival estimate. Its map marker stays at the old position.
4. Return to **Driver simulator** and select **Resume Bus 12 signal**. Open **Arrivals** again. The bus position and arrival estimate update.

## Interview questions

| Question | What to explain |
|---|---|
| How do you estimate arrival? | Each stop and observation has a position measured in metres along the route. Subtract the observed position from the stop position and divide by reported metres per second. The estimate assumes constant speed. |
| What happens when GPS updates stop? | The server compares the observation time with the simulation clock. At 60 seconds it sends a stale status and a null ETA. A fresh observation restores estimates for approaching buses. |
| Why keep two positions? | The driver simulator knows the physical position. A commuter can only see the most recent position the bus actually transmitted. |
| What if an old packet arrives late? | The observation endpoint validates distance, speed and time. It returns 409 if the observation time is older than or equal to the previous one and preserves that previous observation. |
| How would you put this on a real route? | Validate stop coordinates and route geometry, authenticate telemetry sources, persist observations and measure actual arrival error and update cadence. |

## API and checks

| Request | Response |
|---|---|
| `GET /api/health` | Process health |
| `GET /api/arrivals?stop=market` | Stop details, last observed positions, freshness and ETA |
| `GET /api/simulator` | Demo clock, signal status and simulated physical positions |
| `POST /api/simulator` | An action object such as `{"action":"advance","seconds":120}` or `{"action":"pause","busId":"12"}` |
| `POST /api/buses/12/observations` | A timestamped observation with `meters`, `speed` in metres per second, and `observedAt` as the current simulation clock in seconds |

Run `npm run check` for syntax and `npm test` for model and HTTP checks. All stop names and positions are sample data. The demo clock moves only when the simulator advances it. The server binds to localhost because the shared driver controls are intended for a local demo.
