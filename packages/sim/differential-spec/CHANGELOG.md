# @systemfsoftware/differential-spec

## 2.0.1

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

## 1.2.1

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

- `effect`, `@effect/opentelemetry` and `@effect/platform-node` ranges now start at 4.2.2.

## 1.2.0

### Minor Changes

- Differential and metamorphic checks now report a disparity as a typed failure with its report instead of a defect.

### Patch Changes

- Updated dependencies:
  - @systemfsoftware/effect-sim-kernel@3.0.0

## 1.1.17

### Patch Changes

- Republished against the updated `@systemfsoftware/effect-cell-types` after the schema property-law packages moved to `systemfsoftware/effect-schema-law`. No API change.

## 1.1.16

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
