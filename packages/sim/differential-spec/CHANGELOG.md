# @systemfsoftware/differential-spec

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
