import { it, PropertyConfig, type PropertySettings } from '@systemfsoftware/vitest'
import { propertyTestDefaults } from '@systemfsoftware/vitest/property-defaults'
import { ConfigProvider, Effect, Option, Schema } from 'effect'
import * as Arbitrary from 'effect/Arbitrary'

const numbers = Arbitrary.schema(Schema.Finite)

const LOCAL: PropertySettings = {
  tier: 'local',
  runs: Option.none(),
  seed: Option.none(),
  replay: Option.none(),
  commit: Option.none(),
}

const settingsUnder = (environment: Readonly<Record<string, string>>) =>
  Effect.service(PropertyConfig).pipe(
    Effect.provide(PropertyConfig.layer),
    Effect.provideService(ConfigProvider.ConfigProvider, ConfigProvider.fromUnknown(environment)),
  )

// Each check runs under the given defaults, then the defaults the setup entry installed come back.
const runsUnder = (settings: PropertySettings, options?: Arbitrary.CheckOptions) =>
  Effect.gen(function*() {
    const installed = yield* settingsUnder({})
    let calls = 0
    Arbitrary.configureGlobal(propertyTestDefaults(settings))
    yield* Arbitrary.checkEffect(numbers, () => {
      calls += 1
      return true
    }, options).pipe(Effect.ensuring(Effect.sync(() => Arbitrary.configureGlobal(propertyTestDefaults(installed)))))
    return calls
  })

const runsInEnvironment = (environment: Readonly<Record<string, string>>) =>
  Effect.flatMap(settingsUnder(environment), (settings) => runsUnder(settings))

const environmentCases: ReadonlyArray<{
  readonly name: string
  readonly environment: Readonly<Record<string, string>>
  readonly expected: number
}> = [
  {
    name: 'Should_RunOneHundredTimes_When_NoEnvironmentVariableIsSet',
    environment: {},
    expected: 100,
  },
  {
    name: 'Should_RunOneThousandTimes_When_CiIsTrue',
    environment: { CI: 'true' },
    expected: 1000,
  },
  {
    name: 'Should_RunOneThousandTimes_When_CiIsOne',
    environment: { CI: '1' },
    expected: 1000,
  },
  {
    name: 'Should_RunOneHundredTimes_When_CiIsFalse',
    environment: { CI: 'false' },
    expected: 100,
  },
  {
    name: 'Should_RunOneHundredTimes_When_CiIsZero',
    environment: { CI: '0' },
    expected: 100,
  },
  {
    name: 'Should_RunOneHundredTimes_When_CiIsEmpty',
    environment: { CI: '' },
    expected: 100,
  },
  {
    name: 'Should_RunOneHundredTimes_When_AnAgentRunsWithCiSet',
    environment: { AGENT: 'coding-agent', CI: 'true' },
    expected: 100,
  },
  {
    name: 'Should_RunThirtyTimes_When_StrykerWorkerRunsInCi',
    environment: { STRYKER_MUTATOR_WORKER: '1', CI: 'true' },
    expected: 30,
  },
  {
    name: 'Should_RunSevenTimes_When_PropertyRunsIsSevenInCi',
    environment: { PROPERTY_RUNS: '7', CI: 'true' },
    expected: 7,
  },
]

it.each(environmentCases)('$name', function*({ environment, expected }, { expect }) {
  yield* expect(yield* runsInEnvironment(environment)).toEqual(expected)
})

it('Should_RunSevenTimes_When_CheckAsksForSevenUnderCiDefaults', function*({ expect }) {
  yield* expect(yield* runsUnder({ ...LOCAL, tier: 'ci' }, { runs: 7 })).toEqual(7)
})
