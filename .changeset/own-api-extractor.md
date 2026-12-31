---
"@systemfsoftware/alchemy-stack-layer": patch
"@systemfsoftware/effect-spec-runtime": patch
"@systemfsoftware/effect-gherkin-spec": patch
"@systemfsoftware/conformance-spec": patch
"@systemfsoftware/differential-spec": patch
"@systemfsoftware/effect-sim-kernel": patch
---

The published declaration files and API reports are now written by `@systemfsoftware/api-extractor` at the public release level, from the raw declarations the bundler writes to `raw/`. Each entry and namespace exports the same names as the latest release; no exported name is removed.
