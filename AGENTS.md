@repos/constitution/WORKING.md

# testing

Testing libraries for the systemfsoftware organization: Vitest runner and shared config, schema and spec harnesses, simulation kernel and specs, trace specs and the Alchemy test layer.

Extracted from the `systemfsoftware/systemfsoftware` monorepo.

## Packages

| Package                                    | Version | Distributed |
| ------------------------------------------ | ------- | ----------- |
| `@systemfsoftware/vitest`                  | 4.4.3   | npm         |
| `@systemfsoftware/testing-brand`           | 0.0.0   | npm         |
| `@systemfsoftware/vitest-conformance`      | 0.0.0   | workspace   |
| `@systemfsoftware/vitest-config`           | 0.2.4   | npm         |
| `@systemfsoftware/stryker-config`          | 0.3.3   | npm         |
| `@systemfsoftware/effect-gherkin-spec`     | 8.4.6   | npm         |
| `@systemfsoftware/effect-spec-runtime`     | 1.4.6   | npm         |
| `@systemfsoftware/effect-sim-kernel`       | 2.1.4   | npm         |
| `@systemfsoftware/effect-sim-kernel-tests` | 0.0.0   | workspace   |
| `@systemfsoftware/conformance-spec`        | 1.1.11  | npm         |
| `@systemfsoftware/differential-spec`       | 1.1.16  | npm         |
| `@systemfsoftware/trace-spec`              | 1.3.10  | npm         |
| `@systemfsoftware/trace-taxonomy`          | 1.0.11  | npm         |
| `@systemfsoftware/alchemy-stack-layer`     | 0.1.6   | npm         |

## Dependencies on the systemfsoftware monorepo

`@systemfsoftware` packages come from npm like any other dependency: manifests name caret ranges and `pnpm-lock.yaml` holds the exact versions. Take newer ones with `pnpm update '@systemfsoftware/*'`. `flake.nix` pins the monorepo at a full commit (input `core`) for nixpkgs and the shared toolchain inputs.

Local setup:

```bash
nix develop --command pnpm install
```

## Gate

- `pnpm check:local` before delivery: dprint, gritlint conventions, build, lint, typecheck, type tests, API reports, attw
  and the tests at the local conformance profile.
- CI (`.github/workflows/ci.yml`) calls the monorepo's reusable checks at a pinned commit. A pull request runs dprint,
  gritlint conventions, the affected static tasks (build, lint, typecheck, test:types, api:check, attw) and the Stryker
  local-mutation refusal assertion; a Mergify queue draft (`mergify/merge-queue/*`) and a push to main run `pnpm check:ci`,
  adding the whole test suite. `nix.yml` builds the flake outputs on main only.
- Never start a local mutation run; mutation runs in CI only.
- Version bumps: every change to a publishable package's packed output advances its version at least a patch.

## Conventions

- Run `pnpm --filter <pkg> <cmd>` from the root; never `cd` into packages, never `npx`.
- Repo-wide convention rules: `pnpm lint:conventions` (gritlint, configured in `gritlint.json`).
- Commits: `type(scope): subject` (commitlint).
- Tooling scripts are TypeScript run by the toolchain already in the workspace; no synchronous IO in new scripts.

## Routing

| Doc                                                                         | Trigger                                                                      |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| `repos/constitution/CODING_STANDARDS.md` and `repos/constitution/REVIEW.md` | you plan, write, review or propose a test                                    |
| `repos/constitution/GRADERS.md`                                             | you build or change a check (a lint rule, CI job, hook, threshold or rubric) |
