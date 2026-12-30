# @systemfsoftware/effect-spec-runtime

## 1.5.1

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 1.5.0

### Minor Changes

- Explored and shared layers now report a clock used outside the kernel, a shared layer that never built, and invalid case configuration as typed failures.

- `SharedLayerNotBuilt` is now exported from the package root, and the API report prints compiler-generated base classes in full instead of forgotten-export warnings.

### Patch Changes

- Updated dependencies:
  - @systemfsoftware/effect-sim-kernel@3.0.0

## 1.4.8

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 1.4.7

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

## 1.4.6

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
