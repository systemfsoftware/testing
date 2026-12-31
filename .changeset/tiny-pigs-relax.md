---
"@systemfsoftware/effect-spec-runtime": minor
"@systemfsoftware/effect-gherkin-spec": minor
"@systemfsoftware/vitest": minor
---

A layer made by sharedLayer now runs each passing case or scenario once; a shared layer is built once for the test file and is not rebuilt for a leak-check second run. Tests over ordinary layers still run twice, and an explicit rerun pipeline still runs. @systemfsoftware/vitest accepts rerun: false for a registration with no leak-check second run.
