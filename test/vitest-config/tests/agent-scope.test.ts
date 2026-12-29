import {
  createAgentScopeGlobalSetup,
  type GlobalSetupDependencies,
  type Tier,
} from '@systemfsoftware/vitest-config/agent-scope-global-setup'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import type { TestProject } from 'vitest/node'

const cli = join(
  dirname(fileURLToPath(import.meta.resolve('@systemfsoftware/vitest-config/agent-scope-global-setup'))),
  'agent-scope-cli.js',
)

const MARKERS = ['AGENT', 'CLAUDECODE', 'GITHUB_ACTIONS'] as const

const envWith = (overrides: Readonly<Record<string, string | undefined>>): NodeJS.ProcessEnv => {
  const env = { ...process.env }
  for (const key of MARKERS) delete env[key]
  for (const [key, value] of Object.entries(overrides)) {
    if (value === undefined) delete env[key]
    else env[key] = value
  }
  return env
}

const runCli = (
  args: ReadonlyArray<string>,
  env: Readonly<Record<string, string | undefined>> = {},
  input = '',
) =>
  spawnSync(process.execPath, [cli, ...args], {
    encoding: 'utf8',
    env: envWith(env),
    input,
  })

const markerCases: ReadonlyArray<{
  readonly name: string
  readonly env: Readonly<Record<string, string>>
  readonly status: number
  readonly refused: boolean
}> = [
  {
    name: 'Should_TreatAgentOutsideGitHubActionsAsAgent_When_AgentMarkerIsSet',
    env: { AGENT: '1' },
    status: 1,
    refused: true,
  },
  {
    name: 'Should_TreatClaudeCodeAsAgent_When_ClaudeCodeMarkerIsSet',
    env: { CLAUDECODE: '1' },
    status: 1,
    refused: true,
  },
  {
    name: 'Should_TreatAgentAsAgent_When_GitHubActionsIsOne',
    env: { AGENT: '1', GITHUB_ACTIONS: '1' },
    status: 1,
    refused: true,
  },
  {
    name: 'Should_NeverTreatCiAsAgent_When_GitHubActionsIsTrue',
    env: { AGENT: '1', GITHUB_ACTIONS: 'true' },
    status: 0,
    refused: false,
  },
  {
    name: 'Should_NeverTreatEmptyAgentMarkerAsAgent_When_AgentMarkerIsEmpty',
    env: { AGENT: '' },
    status: 0,
    refused: false,
  },
  {
    name: 'Should_NeverTreatEmptyEnvironmentAsAgent_When_NoMarkerIsSet',
    env: {},
    status: 0,
    refused: false,
  },
]

it.each(markerCases)('$name', ({ env, status, refused }) => {
  const result = runCli(['refuse-gate', 'marker'], env)
  expect({ status: result.status, refused: result.stderr.includes('Refusing the marker gate') }).toEqual({
    status,
    refused,
  })
})

const gateCases: ReadonlyArray<{
  readonly name: string
  readonly env: Readonly<Record<string, string>>
  readonly args: ReadonlyArray<string>
  readonly status: number
  readonly matches: ReadonlyArray<RegExp>
  readonly absent: ReadonlyArray<RegExp>
}> = [
  {
    name: 'Should_RefuseRootGateForAgentAndNameConsumerCommand_When_AgentRunsRootGate',
    env: { AGENT: '1' },
    args: ['refuse-gate', 'gate:local', '--instead', 'just test-one <package>'],
    status: 1,
    matches: [/gate:local/u, /`just test-one <package>`/u, /CI/u],
    absent: [],
  },
  {
    name: 'Should_NameNoPackageManagerOrTaskRunner_When_ConsumerGivesNoCommand',
    env: { AGENT: '1' },
    args: ['refuse-gate', 'test'],
    status: 1,
    matches: [/Run test for only the package you changed/u],
    absent: [/\b(pnpm|npm|yarn|bun|turbo|nx)\b/u],
  },
  {
    name: 'Should_Allow_When_NoAgentMarkerIsSet',
    env: {},
    args: ['refuse-gate', 'gate:local'],
    status: 0,
    matches: [],
    absent: [/Refusing/u],
  },
]

it.each(gateCases)('$name', ({ env, args, status, matches, absent }) => {
  const result = runCli(args, env)
  expect(result.status).toBe(status)
  for (const pattern of matches) expect(result.stderr).toMatch(pattern)
  for (const pattern of absent) expect(result.stderr).not.toMatch(pattern)
})

const fakeGit =
  (responses: Readonly<Record<string, string>>): NonNullable<GlobalSetupDependencies['run']> =>
  (_cwd: string, args: ReadonlyArray<string>): string => {
    const answer = responses[args.join(' ')]
    if (answer === undefined) {
      throw Object.assign(new Error(`git ${args.join(' ')} failed`), {
        stderr: `fatal: ${args.join(' ')}`,
      })
    }
    return answer
  }

const detached = 'rev-parse --show-toplevel'
const base = 'merge-base HEAD origin/main'
const committed = 'diff --name-only main HEAD'
const clean = {
  'diff --name-only --cached': '',
  'diff --name-only': '',
  'ls-files --full-name --others --exclude-standard': '',
}

const ROOT = '/repo/packages/a'

const outcomeOf = async (tier: Tier, dependencies: GlobalSetupDependencies): Promise<string | undefined> => {
  try {
    await createAgentScopeGlobalSetup(tier, dependencies)({ config: { root: ROOT } } as TestProject)
    return undefined
  } catch (error) {
    return error instanceof Error ? error.message : String(error)
  }
}

interface ScopeCase {
  readonly name: string
  readonly tier: Tier
  readonly environment: Readonly<Record<string, string>>
  readonly responses: Readonly<Record<string, string>>
}

interface RefusalScopeCase extends ScopeCase {
  readonly expected: RegExp
}

const refusalCases: ReadonlyArray<RefusalScopeCase> = [
  {
    name: 'Should_RefuseUnchangedUnitBlock_When_AnAgentRunsInAUnitBlock',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: '' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'Should_RefuseCiOnlyBlock_When_AnAgentChangedThePackage',
    tier: 'ci-only',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
    expected: /push and let CI run it/iu,
  },
  {
    name: 'Should_Refuse_When_TheMergeBaseIsUnknown',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { [detached]: '/repo\n' },
    expected: /git fetch origin main/u,
  },
  {
    name: 'Should_RefuseSiblingDirectoryChange_When_AnAgentChangedASiblingWithMatchingPrefix',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/ab/src/index.ts\n' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'Should_RefuseUnchangedAgentPackage_When_TheShellRunsInAUnitBlock',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: '' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'Should_Refuse_When_GitCannotComputeTheMergeBase',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { [detached]: '/repo\n' },
    expected: /git fetch origin main/u,
  },
]

const allowCases: ReadonlyArray<ScopeCase> = [
  {
    name: 'Should_AllowChangedUnitBlock_When_AnAgentChangedThePackage',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
  },
  {
    name: 'Should_Allow_When_NoAgentMarkerIsSet',
    tier: 'ci-only',
    environment: {},
    responses: {},
  },
  {
    name: 'Should_AllowChangedPackage_When_TheShellRunsForAnAgent',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
  },
  {
    name: 'Should_AllowUntrackedFile_When_AnAgentAddedAFileInThePackage',
    tier: 'unit',
    environment: { AGENT: '1' },
    responses: {
      ...clean,
      [detached]: '/repo\n',
      [base]: 'main\n',
      [committed]: '',
      'ls-files --full-name --others --exclude-standard': 'packages/a/new-untracked.ts\n',
      'ls-files --others --exclude-standard': 'new-untracked.ts\n',
    },
  },
  {
    name: 'Should_Allow_When_CiRunsWithUnknownMergeBase',
    tier: 'unit',
    environment: { AGENT: '1', GITHUB_ACTIONS: 'true' },
    responses: {},
  },
]

it.each(refusalCases)('$name', async ({ tier, environment, responses, expected }) => {
  const outcome = await outcomeOf(tier, {
    env: environment,
    packageName: () => '@scope/a',
    run: fakeGit(responses),
  })
  expect(outcome).toMatch(expected)
})

it.each(allowCases)('$name', async ({ tier, environment, responses }) => {
  const outcome = await outcomeOf(tier, {
    env: environment,
    packageName: () => '@scope/a',
    run: fakeGit(responses),
  })
  expect(outcome).toBeUndefined()
})

interface CoveragePackage {
  readonly dir: string
  readonly name: string
  readonly testScript: string
  readonly configText?: string
}

const writeCoveragePackage = (root: string, pkg: CoveragePackage): void => {
  const dir = join(root, pkg.dir)
  mkdirSync(dir)
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: pkg.name, scripts: { test: pkg.testScript } }))
  if (pkg.configText !== undefined) writeFileSync(join(dir, 'vitest.config.ts'), pkg.configText)
}

it('Should_NameEachUncoveredPackage_When_ItsTestScriptRunsVitestWithoutDefineConfig', () => {
  const root = mkdtempSync(join(tmpdir(), 'vitest-config-coverage-'))
  try {
    const packages: ReadonlyArray<CoveragePackage> = [
      {
        dir: 'covered',
        name: '@scope/covered',
        testScript: 'vitest run',
        configText: "import { defineConfig } from '@systemfsoftware/vitest-config'\nexport default defineConfig({})",
      },
      {
        dir: 'uncovered',
        name: '@scope/uncovered',
        testScript: 'vitest run',
        configText: "import { defineConfig } from 'vitest/config'\nexport default defineConfig({})",
      },
      { dir: 'no-tests', name: '@scope/no-tests', testScript: 'tsc -b' },
      { dir: 'script-noise', name: '@scope/script-noise', testScript: 'node tests/run.js' },
    ]
    for (const pkg of packages) writeCoveragePackage(root, pkg)
    const result = runCli(['coverage'], {}, packages.map((pkg) => join(root, pkg.dir)).join('\n') + '\n')
    expect(result.status).toBe(1)
    expect(result.stderr).toContain('@scope/uncovered')
    for (const absent of ['@scope/covered', '@scope/no-tests', '@scope/script-noise']) {
      expect(result.stderr).not.toContain(absent)
    }
  } finally {
    rmSync(root, { recursive: true, force: true })
  }
})
