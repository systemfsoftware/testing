# @systemfsoftware/conformance-spec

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
