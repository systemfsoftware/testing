# @systemfsoftware/effect-spec-runtime

## 2.1.0

### Minor Changes

- A layer made by sharedLayer now runs each passing case or scenario once; a shared layer is built once for the test file and is not rebuilt for a leak-check second run. Tests over ordinary layers still run twice, and an explicit rerun pipeline still runs. @systemfsoftware/vitest accepts rerun: false for a registration with no leak-check second run.

### Patch Changes

- Updates the packaged manifest devDependency on @systemfsoftware/api-extractor to 1.0.0-beta.2. No runtime or type surface changes.

## 2.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

### Patch Changes

- The published declaration files and API reports are now written by `@systemfsoftware/api-extractor` at the public release level, from the raw declarations the bundler writes to `raw/`. Each entry and namespace exports the same names as the latest release; no exported name is removed.

- Updated dependencies:
  - @systemfsoftware/effect-sim-kernel@4.0.0
  - @systemfsoftware/vitest@5.0.0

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
