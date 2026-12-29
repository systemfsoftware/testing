import { fileStage } from '@systemfsoftware/alchemy-stack-layer'
import { it } from '@systemfsoftware/vitest'
import { Effect } from 'effect'
import * as Digest from 'effect/crypto/Digest'

const cases: ReadonlyArray<{
  readonly name: string
  readonly file: string
  readonly root: string
  readonly project: string | undefined
  readonly base: string
  readonly expected: string
}> = [
  {
    name: 'Should_HashTheFilePath_When_AtTheAppRoot',
    file: 'tests/sign-in.integration.test.ts',
    root: 'app',
    project: undefined,
    base: 'ci_7',
    expected: 'ci_7_471af455',
  },
  {
    name: 'Should_HashTheFilePath_When_TheFileDiffers',
    file: 'tests/billing.integration.test.ts',
    root: 'app',
    project: undefined,
    base: 'ci_7',
    expected: 'ci_7_696a8ed7',
  },
  {
    name: 'Should_HashTheRootName_When_TheRootDiffers',
    file: 'tests/sign-in.integration.test.ts',
    root: 'web',
    project: undefined,
    base: 'ci_7',
    expected: 'ci_7_5077e7e9',
  },
  {
    name: 'Should_HashTheProjectName_When_AProjectIsSet',
    file: 'tests/sign-in.integration.test.ts',
    root: 'app',
    project: 'unit',
    base: 'ci_7',
    expected: 'ci_7_9dba1dc8',
  },
  {
    name: 'Should_CarryTheBaseStage_When_TheBaseDiffers',
    file: 'tests/sign-in.integration.test.ts',
    root: 'app',
    project: undefined,
    base: 'test_dev',
    expected: 'test_dev_471af455',
  },
]

it.each(cases)('$name', function*({ base, expected, file, project, root }, { expect }) {
  const stage = yield* fileStage({
    baseStage: base,
    testFile: { name: file, projectName: project, rootName: root },
  }).pipe(Effect.provide(Digest.layerWebCrypto))
  yield* expect(stage).toBe(expected)
})
