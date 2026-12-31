# Roadmap

- [x] Define the SIH problem, actor requirements and release scope.
- [x] Compare technologies and trace one observation through the system.
- [x] Commit the ten foundation documents.
- [x] Implement and verify the first release.

| Priority | Scope |
|---|---|
| Must | FR-01 to FR-06. Select a stop, see an estimate, simulate lost updates and show recovery. |
| Should | FR-07. Expose an observation endpoint and verify rejection of delayed data. |
| Could | Compare estimated arrival with recorded arrival, add route selection and improve prediction with historic speeds. |
| Deferred | Live public fleet access, an authenticated driver app, schedule integration and public deployment. |

## One-minute release demo

Select Market Square. Observe a fresh estimate for Bus 12. Open Driver simulator, pause its signal, and advance two minutes. The bus moves without sending an update. Return to Arrivals and check that Bus 12 is marked Last seen and has no ETA. Resume the signal and verify that the new position and estimate appear.
