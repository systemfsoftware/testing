# @systemfsoftware/trace-spec

## 2.0.0-beta.0

### Major Changes

- **Breaking:** Node 24.11 or later is required. `RemoteObservation` now runs on `@systemfsoftware/effect-machine`, a new dependency that needs it.

  Finite polling, settling and deadline durations behave as before. Two failures are clearer:

  - Spans that are not valid `Graph.SpanRecord`s fail with `Observation.TransportObservationError` instead of crashing the read.
  - An infinite `interval`, `settle` or `timeout` is refused when the layer is built. Before, it crashed the first read or never answered.

## 1.3.11

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

  Republished against the updated `@systemfsoftware/effect-cell-types` after the schema property-law packages moved to `systemfsoftware/effect-schema-law`. No API change.

## 1.3.10

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
