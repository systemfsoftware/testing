import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

// The workspace is written to a temporary directory, so its manifests never sit in this workspace as packages.
const workspace = `${realpathSync(mkdtempSync(join(tmpdir(), 'define-config-')))}/`
writeFileSync(`${workspace}pnpm-workspace.yaml`, 'packages: []\n')
for (
  const [dir, name] of [['exempt', '@systemfsoftware/oxlint-plugin-effect-platform'], ['guarded', 'guarded-fixture']]
) {
  mkdirSync(`${workspace}${dir}`)
  writeFileSync(`${workspace}${dir}/package.json`, JSON.stringify({ name, private: true }))
}
const entry = import.meta.resolve('@systemfsoftware/vitest-config')

// The config is evaluated in the package directory, as turbo and pnpm run it, in a Node process of its own.
const defineConfigIn = (pkg: string): string =>
  execFileSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `const { defineConfig } = await import(${
        JSON.stringify(entry)
      }); const c = await defineConfig({ test: {} }); console.log(JSON.stringify({ setupFiles: c.test.setupFiles, provide: c.test.provide }))`,
    ],
    { cwd: `${workspace}${pkg}`, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
  )

it('Should_ReadPackageNameAndWorkspaceRootFromDisk_When_PackageIsExempt', () => {
  expect(JSON.parse(defineConfigIn('exempt'))).toEqual({
    setupFiles: [],
    provide: {
      '@systemfsoftware/vitest:package': '@systemfsoftware/oxlint-plugin-effect-platform',
      '@systemfsoftware/vitest:workspace-root': workspace.replace(/\/$/u, ''),
    },
  })
})

it('Should_RefuseGuardedPackage_When_NoForkIsLinked', () => {
  expect(() => defineConfigIn('guarded')).toThrow(/guarded-fixture has no "@systemfsoftware\/vitest" linked/u)
})

interface OutputConfig {
  readonly silent: string | boolean | null
  readonly reporters: ReadonlyArray<string> | null
  readonly sinceLastRun: boolean | null
}

// The run's markers are set on the child alone: this suite's own process keeps whatever started it.
const outputIn = (env: Readonly<Record<string, string>>, test: string): OutputConfig =>
  JSON.parse(
    execFileSync(
      process.execPath,
      [
        '--input-type=module',
        '-e',
        `const { defineConfig } = await import(${
          JSON.stringify(entry)
        }); const c = await defineConfig({ test: ${test} }); console.log(JSON.stringify({ silent: c.test.silent ?? null, reporters: c.test.reporters ?? null, sinceLastRun: c.test.sinceLastRun ?? null }))`,
      ],
      {
        cwd: `${workspace}exempt`,
        encoding: 'utf8',
        env: { PATH: process.env['PATH'] ?? '', ...env },
        stdio: ['ignore', 'pipe', 'pipe'],
      },
    ),
  )

it('Should_PrintOnlyFailingTestConsoleOutput_When_AnAgentRuns', () => {
  expect(outputIn({ AGENT: '1' }, '{}')).toMatchObject({ silent: 'passed-only', reporters: null })
})

it('Should_RerunOnlyTestsWhoseLoadedFilesChanged_When_AnAgentRuns', () => {
  expect(outputIn({ AGENT: '1' }, '{}')).toMatchObject({ sinceLastRun: true })
})

it('Should_RunEveryTest_When_CiOrLocalRun', () => {
  expect(outputIn({ CI: 'true' }, '{}')).toMatchObject({ sinceLastRun: null })
  expect(outputIn({}, '{}')).toMatchObject({ sinceLastRun: null })
})

it('Should_KeepSinceLastRunSetByConfig_When_TheConfigSetsIt', () => {
  expect(outputIn({ AGENT: '1' }, '{ sinceLastRun: false }')).toMatchObject({ sinceLastRun: false })
})

it('Should_AddFailuresOnlyReporterAndAnnotations_When_CiRuns', () => {
  expect(outputIn({ CI: 'true' }, '{}')).toMatchObject({
    silent: 'passed-only',
    reporters: ['agent', 'github-actions'],
  })
})

it('Should_SetOutputOnRootBlock_When_ConfigDeclaresProjects', () => {
  expect(outputIn({ CI: 'true' }, '{ projects: [{ test: { name: "unit" } }] }')).toMatchObject({
    silent: 'passed-only',
    reporters: ['agent', 'github-actions'],
  })
})

it('Should_LeaveLocalRunOutputAlone_When_LocalRun', () => {
  expect(outputIn({}, '{}')).toMatchObject({ silent: null, reporters: null })
})

it('Should_KeepOutputSetByConfig_When_TheConfigSetsIt', () => {
  expect(outputIn({ CI: 'true' }, '{ silent: false, reporters: ["dot"] }')).toMatchObject({
    silent: false,
    reporters: ['dot'],
  })
})
