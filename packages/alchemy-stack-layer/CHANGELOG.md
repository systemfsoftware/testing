# @systemfsoftware/alchemy-stack-layer

## 1.0.1

### Patch Changes

- Updates the packaged manifest devDependency on @systemfsoftware/api-extractor to 1.0.0-beta.2. No runtime or type surface changes.

## 1.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

### Patch Changes

- The published declaration files and API reports are now written by `@systemfsoftware/api-extractor` at the public release level, from the raw declarations the bundler writes to `raw/`. Each entry and namespace exports the same names as the latest release; no exported name is removed.

- Updated dependencies:
  - @systemfsoftware/effect-spec-runtime@2.0.0

## 0.1.11

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

- `effect`, `@effect/opentelemetry` and `@effect/platform-node` ranges now start at 4.2.2.

## 0.1.10

### Patch Changes

- Stack deployment failures keep their cause, and a stack teardown that fails at scope close raises a declared defect carrying StackDestroyFailed and still closes the child scope.

## 0.1.9

### Patch Changes

- Move test suites out of libraries into private test packages; the alchemy-stack-layer manifest keeps only its source unit test script.

## 0.1.8

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 0.1.7

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

## 0.1.6

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
