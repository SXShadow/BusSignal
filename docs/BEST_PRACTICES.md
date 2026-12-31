# Engineering practices

- Keep simulation state, validation and ETA calculations in the model. Let HTTP code map model errors to response statuses.
- Store distances in metres, speed in metres per second and demo timestamps in seconds. Convert units only for display.
- Compute freshness from observation time. Reject messages older than or equal to the last accepted observation.
- Keep physical and reported positions separate. Show explicit status text and hide old ETA values when a request fails.
- Use text content and native form controls. Verify accessible labels, keyboard activation and mobile reflow.
- Keep generated files out of Git. Review staged changes and run syntax checks, integration tests and the demo before reporting completion.
