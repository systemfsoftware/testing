# @systemfsoftware/effect-gherkin-spec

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
