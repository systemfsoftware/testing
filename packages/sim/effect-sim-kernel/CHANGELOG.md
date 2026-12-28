# @systemfsoftware/effect-sim-kernel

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
