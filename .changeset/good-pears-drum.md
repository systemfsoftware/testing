---
"@systemfsoftware/trace-spec": minor
---

Trace contracts, remote observation layers, and trace cases now report breaks, invalid observation options, and case failures as typed failures. RemoteObservation.layer fails with InvalidRemoteObservationOptions on its error channel, and the class is exported from RemoteObservation so callers can name it.
