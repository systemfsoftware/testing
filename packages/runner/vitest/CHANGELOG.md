# @systemfsoftware/vitest

## 5.1.1

### Patch Changes

- A test that fails only on its second run now reports that failure whole, with every cause beneath it. The report used to cut it at 400 characters, and to name leaked state as the only possible reason.

## 5.1.0

### Minor Changes

- A layer made by sharedLayer now runs each passing case or scenario once; a shared layer is built once for the test file and is not rebuilt for a leak-check second run. Tests over ordinary layers still run twice, and an explicit rerun pipeline still runs. @systemfsoftware/vitest accepts rerun: false for a registration with no leak-check second run.

## 5.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

## 4.8.1

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

- `effect`, `@effect/opentelemetry` and `@effect/platform-node` ranges now start at 4.2.2.

## 4.8.0

### Minor Changes

- Property failures, seed-store failures, and retried test failures now travel as typed errors, and flakyTest reports the last retried failure on its error channel as E | InvalidDuration instead of a defect.

## 4.7.0

### Minor Changes

- Coverage top-up draws now keep the property's configured generation size and discard cap, so a label that needs larger inputs is judged at the property's size. A positive coverage minimum too low for the judge to ever fail is refused with `InvalidCoverageMinimum` when the property is registered.

- A property can name pairs of field paths in its drawn input with `matchingFields`. Part of its draws give both fields one shared value drawn from their schemas, so branches that need equal fields are reached without a hand-written generator; the rest stay independent.

## 4.6.0

### Minor Changes

- `@effect/platform-node` is now a peer dependency, like `effect`, so the version is yours and a project never gets a second copy. Add it beside `effect` if your package manager does not install peers. Any `effect` 4.x from 4.1.4 on is accepted; 4.5.0 named exactly 4.1.4.

## 4.5.0

### Minor Changes

- Fail a property whose declared coverage class is confidently below its minimum. The confidence quantile was 36.6 where 6.1 was meant, so a class that never occurred could pass a one-percent minimum, and a class near its minimum took up to 100,000 draws to settle. A property that was under-covered may now fail.

## 4.4.5

### Patch Changes

- Releases are versioned by pnpm from this version on. The published code is unchanged.

## 4.4.4

### Patch Changes

- Adopt the newly enabled recommended Oxlint checks: construct Effect Schema classes with `.make`, name Effect service and error keys by their module path, and avoid async functions. Service keys and error tags produced from module paths now use the module-qualified form, including the exported `PropertyConfig` service key (`@systemfsoftware/vitest/config/PropertyConfig`) and `Observation` service key (`@systemfsoftware/trace-spec/Observation.service/Observation`); update any code that matches the old key strings.

  Reports pending sleeps through Effect 4.2.1's `TestClock.stateUnsafe` interface.

## 4.4.3

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
