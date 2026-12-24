---
"@systemfsoftware/trace-spec": major
---

**Breaking:** Node 24.11 or later is required. `RemoteObservation` now runs on `@systemfsoftware/effect-machine`, a new dependency that needs it.

Finite polling, settling and deadline durations behave as before. Two failures are clearer:

- Spans that are not valid `Graph.SpanRecord`s fail with `Observation.TransportObservationError` instead of crashing the read.
- An infinite `interval`, `settle` or `timeout` is refused when the layer is built. Before, it crashed the first read or never answered.
