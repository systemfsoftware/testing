# @systemfsoftware/effect-sim-kernel

## 4.0.1

### Patch Changes

- Updates the packaged manifest devDependency on @systemfsoftware/api-extractor to 1.0.0-beta.2. No runtime or type surface changes.

## 4.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

### Patch Changes

- The published declaration files and API reports are now written by `@systemfsoftware/api-extractor` at the public release level, from the raw declarations the bundler writes to `raw/`. Each entry and namespace exports the same names as the latest release; no exported name is removed.

## 3.1.0

### Minor Changes

- Export `Hook` and `HookCallbacks` from the kernel entry, and declare the search outcome `_tag` discriminants directly so the public API names no unexported type.

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 3.0.0

### Major Changes

- **Breaking:** `UnobservedPrimitive` no longer includes `Semaphore`. Searching a program that uses a `Semaphore` now keeps preemption pruning on and reports pruning enabled, because every step that reads or writes a semaphore's permits or waiters counts as visible. The other unobserved primitives still turn pruning off and are named in `Bound.pruning.disabledBy`.

  Searches with many pending schedules now share their parent path instead of copying it, and release finished schedules, so memory no longer grows with pending schedules times path length.

### Minor Changes

- The kernel test clock now reports use outside a kernel run and an invalid duration as typed failures.

## 2.1.7

### Patch Changes

- Accept any `effect` 4.x from 4.1.4 on. The published range named exactly 4.1.4.

## 2.1.6

### Patch Changes

- Keep slicing a resumed fiber that starts a child in its first instruction. Since effect 4.1.3 a fiber resumed from an automatic yield runs one instruction before it asks the scheduler `shouldYield`; a child started there was taken for the step's fiber, so the resumed fiber was never sliced and runs ended at the step budget.

## 2.1.5

### Patch Changes

- Relocated to the `systemfsoftware/testing` repository with the other testing libraries. No API change.

  Keeps nested runtimes on the kernel scheduler under Effect 4.2.1, and preserves the parent's fork-start scheduling step.

  Toolchain-only upgrade to TypeScript 7.1.2, tstyche 8.0.0, and tsrs 7.1.0; no consumer-visible package changes.

## 2.1.4

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
