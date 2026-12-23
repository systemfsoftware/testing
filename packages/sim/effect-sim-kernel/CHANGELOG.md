# @systemfsoftware/effect-sim-kernel

## 2.1.5

### Patch Changes

- Relocated to the `systemfsoftware/testing` repository with the other testing libraries. No API change.

  Keeps nested runtimes on the kernel scheduler under Effect 4.2.1, and preserves the parent's fork-start scheduling step.

  Toolchain-only upgrade to TypeScript 7.1.2, tstyche 8.0.0, and tsrs 7.1.0; no consumer-visible package changes.

## 2.1.4

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
