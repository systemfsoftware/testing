---
"@systemfsoftware/alchemy-stack-layer
@systemfsoftware/conformance-spec
@systemfsoftware/effect-gherkin-spec
@systemfsoftware/effect-sim-kernel
@systemfsoftware/effect-spec-runtime
@systemfsoftware/trace-spec
@systemfsoftware/trace-taxonomy
@systemfsoftware/vitest": patch
---

Accept any `effect` 4.x from 4.1.4 on. The published ranges named exactly 4.1.4, so a project on a newer `effect` got a second, older copy of `@effect/platform-node`.
