# Project context

BusSignal is a student implementation of SIH25013 for riders in small cities who need to know whether a bus is approaching their stop. The first release lets a rider select a stop, see a current estimate, simulate loss of signal, and see the estimate recover with a fresh update.

The app uses browser JavaScript, a Node HTTP server and an in-memory simulation. The next product task is to validate the timing and coverage assumptions with a commuter and a transport operator. Read [requirements](docs/REQUIREMENTS.md), [architecture](docs/ARCHITECTURE.md) and [progress](docs/PROGRESS.md). Preserve the distinction between a fresh observation and an estimated arrival. An interview demo uses a fictional route and a shared simulation clock. GPS integration and hosted deployment follow pilot validation.
