---
"@systemfsoftware/effect-sim-kernel": major
---

**Breaking:** `UnobservedPrimitive` no longer includes `Semaphore`. Searching a program that uses a `Semaphore` now keeps preemption pruning on and reports pruning enabled, because every step that reads or writes a semaphore's permits or waiters counts as visible. The other unobserved primitives still turn pruning off and are named in `Bound.pruning.disabledBy`.

Searches with many pending schedules now share their parent path instead of copying it, and release finished schedules, so memory no longer grows with pending schedules times path length.
