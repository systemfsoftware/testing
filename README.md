# testing

Testing libraries for the systemfsoftware organization.

## Packages

| Package                                                                                      | What it does                                                |
| -------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [`@systemfsoftware/vitest`](packages/runner/vitest/README.md)                                | Vitest runner extensions for Effect tests.                  |
| [`@systemfsoftware/testing-brand`](packages/runner/testing-brand/README.md)                  | A brand for functions that only a property may test.        |
| [`@systemfsoftware/vitest-conformance`](packages/runner/vitest-conformance/README.md)        | Conformance test suite for the Vitest runner.               |
| [`@systemfsoftware/vitest-config`](packages/toolchain/vitest-config/README.md)               | Shared Vitest configuration and the agent-scope test guard. |
| [`@systemfsoftware/stryker-config`](packages/toolchain/stryker-config/README.md)             | Shared Stryker mutation-testing configuration.              |
| [`@systemfsoftware/effect-gherkin-spec`](packages/gherkin/effect-gherkin-spec/README.md)     | Gherkin-style spec harness for Effect programs.             |
| [`@systemfsoftware/effect-spec-runtime`](packages/effect-spec-runtime/README.md)             | Runtime for Effect spec harnesses.                          |
| [`@systemfsoftware/effect-sim-kernel`](packages/sim/effect-sim-kernel/README.md)             | Simulation kernel for Effect programs.                      |
| [`@systemfsoftware/effect-sim-kernel-tests`](packages/sim/effect-sim-kernel-tests/README.md) | Behaviour suite for the simulation kernel.                  |
| [`@systemfsoftware/conformance-spec`](packages/sim/conformance-spec/README.md)               | Conformance specification for the simulation kernel.        |
| [`@systemfsoftware/differential-spec`](packages/sim/differential-spec/README.md)             | Differential specification harness for simulations.         |
| [`@systemfsoftware/trace-spec`](packages/trace/trace-spec/README.md)                         | Trace specifications and assertions.                        |
| [`@systemfsoftware/trace-taxonomy`](packages/trace/trace-taxonomy/README.md)                 | Trace taxonomy declarations.                                |
| [`@systemfsoftware/alchemy-stack-layer`](packages/alchemy-stack-layer/README.md)             | Alchemy test stack layer with feature scenarios.            |

## Setup

Development uses the repository's Nix flake. The dev shell provides Node.js 26, pnpm 12, dprint, gritlint and Stryker.

```bash
nix develop --command pnpm install
```

Run package commands from the repository root:

```text
pnpm --filter <pkg> <cmd>
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## Support

Report bugs or open issues in the [issue tracker](https://github.com/systemfsoftware/testing/issues).

## License

[Apache-2.0](LICENSE)
