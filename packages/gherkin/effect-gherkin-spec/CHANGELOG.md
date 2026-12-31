# @systemfsoftware/effect-gherkin-spec

## 9.1.0

### Minor Changes

- A layer made by sharedLayer now runs each passing case or scenario once; a shared layer is built once for the test file and is not rebuilt for a leak-check second run. Tests over ordinary layers still run twice, and an explicit rerun pipeline still runs. @systemfsoftware/vitest accepts rerun: false for a registration with no leak-check second run.

### Patch Changes

- Updates the packaged manifest devDependency on @systemfsoftware/api-extractor to 1.0.0-beta.2. No runtime or type surface changes.

## 9.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

### Patch Changes

- The published declaration files and API reports are now written by `@systemfsoftware/api-extractor` at the public release level, from the raw declarations the bundler writes to `raw/`. Each entry and namespace exports the same names as the latest release; no exported name is removed.

- Updated dependencies:
  - @systemfsoftware/effect-spec-runtime@2.0.0
  - @systemfsoftware/vitest@5.0.0

## 8.6.0

### Minor Changes

- Export `GherkinScopeTypeId` from the package entry so the public API names no unexported type.

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 8.5.0

### Minor Changes

- Scenario and outline types are now exported from the package root, and unexported types in public signatures are written out in full in the API report instead of being reported as forgotten-export warnings.

- Then, And and But step bodies can return an Effect that runs its own check (Effect<void, E, Asserted>), and a body whose effect never requires Asserted is refused at compile time with ThenCheckRefused.

### Patch Changes

- Adopt the recommended lint preset and align service identifiers in the pairwise property test.

## 8.4.8

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 8.4.7

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks and keep the packages aligned with the updated preset and their workspace dependencies.

## 8.4.6

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
