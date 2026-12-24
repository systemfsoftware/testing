---
"@systemfsoftware/trace-spec": minor
---

`RemoteObservation` now runs on `@systemfsoftware/effect-machine`, which needs Node 24.11 or later. Polling, settling and deadlines behave as before. Spans that are not valid `Graph.SpanRecord`s now fail with `Observation.TransportObservationError` instead of crashing the read.
