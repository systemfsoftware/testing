import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, it } from 'vitest'
import type { TestProject } from 'vitest/node'
import {
  createAgentScopeGlobalSetup,
  type GlobalSetupDependencies,
  type Tier,
} from '@systemfsoftware/vitest-config/agent-scope-global-setup'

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

const markerCases = [
  {
    name: 'treats an AGENT run outside GitHub Actions as an agent run',
    env: { AGENT: '1' },
    agent: true,
  },
  {
    name: 'treats a CLAUDECODE run as an agent run',
    env: { CLAUDECODE: '1' },
    agent: true,
  },
  {
    name: 'treats AGENT with GITHUB_ACTIONS=1 as an agent run',
    env: { AGENT: '1', GITHUB_ACTIONS: '1' },
    agent: true,
  },
  {
    name: 'never treats a CI run as an agent run',
    env: { AGENT: '1', GITHUB_ACTIONS: 'true' },
    agent: false,
  },
  {
    name: 'never treats an empty AGENT marker as an agent run',
    env: { AGENT: '' },
    agent: false,
  },
  {
    name: 'never treats an empty environment as an agent run',
    env: {},
    agent: false,
  },
]

it.each(markerCases)('$name', ({ env, agent }) => {
  const result = runCli(['refuse-gate', 'marker'], env)
  expect({ status: result.status, refused: result.stderr.includes('Refusing the marker gate') }).toEqual({
    status: agent ? 1 : 0,
    refused: agent,
  })
})

const gateCases = [
  {
    name: 'refuses a root gate for an agent and names the command its consumer gives',
    env: { AGENT: '1' },
    args: ['refuse-gate', 'gate:local', '--instead', 'just test-one <package>'],
    status: 1,
    matches: [/gate:local/u, /`just test-one <package>`/u, /CI/u],
    absent: [] as ReadonlyArray<RegExp>,
  },
  {
    name: 'names no package manager or task runner when the consumer gives no command',
    env: { AGENT: '1' },
    args: ['refuse-gate', 'test'],
    status: 1,
    matches: [/Run test for only the package you changed/u],
    absent: [/\b(pnpm|npm|yarn|bun|turbo|nx)\b/u],
  },
  {
    name: 'never refuses a run that is not an agent',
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

const scopeCases = [
  {
    name: 'refuses an unchanged unit block for an agent',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: '' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'allows a changed unit block for an agent',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
    expected: undefined,
  },
  {
    name: 'refuses a ci-only block for an agent even when the package changed',
    tier: 'ci-only' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
    expected: /push and let CI run it/iu,
  },
  {
    name: 'refuses when the merge-base is unknown instead of failing open',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { [detached]: '/repo\n' },
    expected: /git fetch origin main/u,
  },
  {
    name: 'never refuses a run that is not an agent',
    tier: 'ci-only' as const,
    environment: {},
    responses: {},
    expected: undefined,
  },
  {
    name: 'counts a change in a sibling directory with the package name as a prefix as unrelated',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/ab/src/index.ts\n' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'drives the shell to a refusal for an unchanged agent package',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: '' },
    expected: /no change against origin\/main/u,
  },
  {
    name: 'drives the shell to a refusal when git cannot compute the merge-base',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { [detached]: '/repo\n' },
    expected: /git fetch origin main/u,
  },
  {
    name: 'lets the shell run a changed package for an agent',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: { ...clean, [detached]: '/repo\n', [base]: 'main\n', [committed]: 'packages/a/src/index.ts\n' },
    expected: undefined,
  },
  {
    name: 'counts an untracked file in the package as a change for an agent',
    tier: 'unit' as const,
    environment: { AGENT: '1' },
    responses: {
      ...clean,
      [detached]: '/repo\n',
      [base]: 'main\n',
      [committed]: '',
      'ls-files --full-name --others --exclude-standard': 'packages/a/new-untracked.ts\n',
      'ls-files --others --exclude-standard': 'new-untracked.ts\n',
    },
    expected: undefined,
  },
  {
    name: 'lets the shell run in CI even when the merge-base is unknown',
    tier: 'unit' as const,
    environment: { AGENT: '1', GITHUB_ACTIONS: 'true' },
    responses: {},
    expected: undefined,
  },
]

it.each(scopeCases)('$name', async ({ tier, environment, responses, expected }) => {
  const outcome = await outcomeOf(tier, {
    env: environment,
    packageName: () => '@scope/a',
    run: fakeGit(responses),
  })
  if (expected === undefined) expect(outcome).toBeUndefined()
  else expect(outcome).toMatch(expected)
})

it('names each package whose test script runs vitest without this package defineConfig', () => {
  const root = mkdtempSync(join(tmpdir(), 'vitest-config-coverage-'))
  try {
    const packages = [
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
      { dir: 'no-tests', name: '@scope/no-tests', testScript: 'tsc -b', configText: undefined },
      { dir: 'script-noise', name: '@scope/script-noise', testScript: 'node tests/run.js', configText: undefined },
    ]
    for (const pkg of packages) {
      const dir = join(root, pkg.dir)
      mkdirSync(dir)
      writeFileSync(join(dir, 'package.json'), JSON.stringify({ name: pkg.name, scripts: { test: pkg.testScript } }))
      if (pkg.configText !== undefined) writeFileSync(join(dir, 'vitest.config.ts'), pkg.configText)
    }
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
