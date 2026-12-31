# @systemfsoftware/stryker-config

## 1.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

## 0.3.5

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 0.3.4

### Patch Changes

- Toolchain-only upgrade to TypeScript 7.1.2, tstyche 8.0.0, and tsrs 7.1.0; no consumer-visible package changes.

  Relocated to the `systemfsoftware/testing` repository with the other testing libraries. No API change.

  Refreshes package tooling metadata for the Effect and Vitest catalog update. No published API changes.

## 0.3.3

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
