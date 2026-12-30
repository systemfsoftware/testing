# @systemfsoftware/conformance-spec

## 1.3.0

### Minor Changes

- The report variants declare their `_tag` discriminant directly instead of inheriting an unexported tag type, so the public API names no unexported type.

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 1.2.0

### Minor Changes

- Linearizability checks now report configuration and model errors as typed failures instead of terminating the fiber.

### Patch Changes

- Updated dependencies:
  - @systemfsoftware/effect-sim-kernel@3.0.0

## 1.1.14

### Patch Changes

- Move test suites out of libraries into private test packages; the alchemy-stack-layer manifest keeps only its source unit test script.

## 1.1.13

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 1.1.12

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks and keep the packages aligned with the updated preset and their workspace dependencies.

## 1.1.11

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
