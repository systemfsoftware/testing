# @systemfsoftware/vitest-config

## 1.0.0

### Major Changes

- Require Node.js 26 or later. The packages now declare `engines.node` as `>=26.0.0`, the line the workspace tests on.

## 0.3.3

### Patch Changes

- Update dependency and peer ranges: `alchemy` and `@alchemy.run/test` are 2.0.0-beta.88, `vite` is 8.4.6 and `@opentelemetry/resources` is 3.2.0.

  `stryker-config` is rebuilt against the newer StrykerJS.
  The other packages named here are rebuilt with tsdown 0.23.13.

## 0.3.2

### Patch Changes

- Move test suites out of libraries into private test packages; the alchemy-stack-layer manifest keeps only its source unit test script.

## 0.3.1

### Patch Changes

- The agent-scope guard now exempts `@systemfsoftware/oxlint-plugin-alchemy` and `@systemfsoftware/oxlint-plugin-package-layout`, matching the other oxlint plugin packages whose tests register cases through oxlint's RuleTester.

## 0.3.0

### Minor Changes

- Agent-scope refusals no longer assume the consumer's package manager or task runner. `agent-scope refuse-gate <gate>` takes `--instead <command>` and quotes that command in its refusal; without it, the refusal names no command. A refusal for an unchanged package now says to change it first, rather than naming a `pnpm` command.

  An agent run (`AGENT` set) now sets `sinceLastRun: true` on the root test block, so it reruns only the tests whose loaded files changed since their last run. A CI or local run still runs every test, and a `sinceLastRun` the config sets itself is kept.

  `defineConfig` now sets `silent: 'passed-only'` on an agent or CI run and the `agent` and `github-actions` reporters on a CI run, as `sharedConfig` already did. Before, a config built with `defineConfig` printed every passing test's console output. A `silent` or `reporters` the config sets itself is kept.

## 0.2.4

### Patch Changes

- Rebuilt against `@systemfsoftware/tsconfig` with `effect/Stdio` allowed in its Effect presets; the exported API is unchanged.
