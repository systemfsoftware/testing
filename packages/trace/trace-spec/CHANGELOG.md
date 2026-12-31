# @systemfsoftware/trace-spec

## 2.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

### Patch Changes

- Updated dependencies:
  - @systemfsoftware/effect-spec-runtime@2.0.0
  - @systemfsoftware/trace-taxonomy@2.0.0
  - @systemfsoftware/vitest@5.0.0

## 1.5.1

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

- `effect`, `@effect/opentelemetry` and `@effect/platform-node` ranges now start at 4.2.2.

## 1.5.0

### Minor Changes

- Trace contracts, remote observation layers, and trace cases now report breaks, invalid observation options, and case failures as typed failures. RemoteObservation.layer fails with InvalidRemoteObservationOptions on its error channel, and the class is exported from RemoteObservation so callers can name it.

## 1.4.0

### Minor Changes

- `@effect/opentelemetry` is now a peer dependency, like `effect`, so the version is yours and a project never gets a second copy. Add it beside `effect` if your package manager does not install peers. Any `effect` 4.x from 4.1.4 on is accepted.

## 1.3.11

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

  Republished against the updated `@systemfsoftware/effect-cell-types` after the schema property-law packages moved to `systemfsoftware/effect-schema-law`. No API change.

## 1.3.10

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
