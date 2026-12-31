# @systemfsoftware/trace-taxonomy

## 2.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

## 1.0.15

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 1.0.14

### Patch Changes

- Adopt the recommended lint preset.

## 1.0.13

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 1.0.12

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks and keep the packages aligned with the updated preset and their workspace dependencies.

## 1.0.11

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
