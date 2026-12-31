# Decision log

## D01 — Start with a fictional route and a driver simulator

Accepted for the prototype. The project has no fleet feed or live position data. Alternatives were real phone GPS, prerecorded data and a controllable simulation. The simulation makes outages and recovery repeatable. A pilot would use authenticated observation producers and vetted route geometry.

## D02 — Show estimates only while observations are fresh

Accepted for the prototype. Alternatives were displaying a schedule estimate or continuing to extrapolate from stale points. The demo labels observations stale at 60 seconds and suppresses ETA. Revisit the cutoff after measuring real update cadence.

## D03 — Poll a small same-origin API

Accepted for the prototype. Five-second polling and a refresh control meet the needs of the small demo. Consider server-pushed updates if measured latency or request volume becomes an issue.

## D04 — Derive ETA from route distance and reported speed

Accepted for the prototype. The formula is explainable and testable. It does not model traffic or dwell time. Collect actual segment times before treating the estimate as a prediction for real service.
