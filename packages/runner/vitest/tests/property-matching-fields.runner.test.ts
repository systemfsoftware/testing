/**
 * Matching field paths (R14): a property can name pairs of paths in its drawn input so part of its draws give both
 * fields one value drawn from their schemas, while the rest stay independent. The scenarios drive the public
 * in-process runner and assert on the values it produced, the refusal it reported, and the replay it returned.
 */
import { it, PropertyRefuted, type PropertySettings } from '@systemfsoftware/vitest'
import { type FailureRecord, recordOfProperty } from '@systemfsoftware/vitest/failure'
import { Effect, Option, Result, Schema } from 'effect'

const jsonTextOf = <A>(value: A): string =>
  Result.match(Schema.encodeUnknownResult(Schema.fromJsonString(Schema.Unknown))(value), {
    onFailure: () => String(value),
    onSuccess: (text) => text,
  })

const failureOf = (record: FailureRecord | undefined): unknown => {
  if (record === undefined) throw new Error('expected a failure record')
  return record.failure
}

const refutedOf = (record: FailureRecord | undefined): PropertyRefuted => {
  const failure = failureOf(record)
  if (Schema.is(PropertyRefuted)(failure)) return failure
  throw new Error('expected a PropertyRefuted failure')
}

const replaying = (text: string): PropertySettings => ({
  tier: 'replay',
  runs: Option.none(),
  seed: Option.none(),
  replay: Option.some(text),
  commit: Option.none(),
})

const Access = Schema.Struct({
  presented: Schema.String,
  stored: Schema.String,
})

const brokenEquality = (command: typeof Access.Type): boolean => command.presented !== command.stored

it('Should_RefuteABrokenEqualityRule_When_MatchingFieldsDrawEqualValues', function*({ expect }) {
  const name = '∀cmd_BrokenEquality_⊆Access'
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name,
      spec: {
        of: { command: Access },
        subject: brokenEquality,
        matchingFields: [['command.presented', 'command.stored']],
        runs: 100,
        arbitrary: { seed: 1 },
      },
      holds: (subject, values) => {
        const command = values.command
        return command.presented === command.stored ? subject(command) : true
      },
    })
  )
  yield* expect(refutedOf(record).property.name).toEqual(name)
})

const Three = Schema.Literals(['alpha', 'beta', 'gamma'])
const DomainPair = Schema.Struct({ left: Three, right: Three })

it('Should_CoverTheWholeFieldDomainAndBothDrawKinds_When_MatchingFieldsAreNamed', function*({ expect }) {
  const matched: Array<string> = []
  const independent: Array<string> = []
  yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀pair_DomainCovered_⊆Literals',
      spec: {
        of: { pair: DomainPair },
        subject: (pair: typeof DomainPair.Type): boolean => pair.left === pair.right,
        matchingFields: [['pair.left', 'pair.right']],
        runs: 200,
        arbitrary: { seed: 1 },
      },
      holds: (_subject, values) => {
        const { left, right } = values.pair
        if (left === right) matched.push(left)
        else independent.push(left)
        return true
      },
    })
  )
  yield* expect({
    matchedDraws: matched.length > 0,
    independentDraws: independent.length > 0,
    matchedValueCount: new Set(matched).size,
    independentValueCount: new Set(independent).size,
  }).toEqual({
    matchedDraws: true,
    independentDraws: true,
    matchedValueCount: 3,
    independentValueCount: 3,
  })
})

const Nested = Schema.Struct({
  nullable: Schema.NullOr(Schema.Struct({ key: Schema.String })),
  option: Schema.Option(Schema.Struct({ key: Schema.String })),
  union: Schema.Union([
    Schema.Struct({ key: Schema.String }),
    Schema.Struct({ other: Schema.String }),
  ]),
  nullableTarget: Schema.String,
  optionTarget: Schema.String,
  unionTarget: Schema.String,
})

type NestedCommand = typeof Nested.Type

const unionKeyOf = (union: NestedCommand['union']): string | undefined => 'key' in union ? union.key : undefined

it('Should_KeepDrawsWithoutTheFieldAndMatchThroughWrappers_When_PathsPassThroughThem', function*({ expect }) {
  const seen = {
    nullableMatched: false,
    optionMatched: false,
    unionMatched: false,
    nullableAbsent: false,
    optionAbsent: false,
    unionAbsent: false,
  }
  yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_NestedPaths_⊆Wrappers',
      spec: {
        of: { command: Nested },
        subject: (): boolean => true,
        matchingFields: [
          ['command.nullable.key', 'command.nullableTarget'],
          ['command.option.key', 'command.optionTarget'],
          ['command.union.key', 'command.unionTarget'],
        ],
        runs: 200,
        arbitrary: { seed: 1 },
      },
      holds: (_subject, values) => {
        const command = values.command
        if (command.nullable === null) seen.nullableAbsent = true
        else if (command.nullable.key === command.nullableTarget) seen.nullableMatched = true
        if (Option.isNone(command.option)) seen.optionAbsent = true
        else if (command.option.value.key === command.optionTarget) seen.optionMatched = true
        const unionKey = unionKeyOf(command.union)
        if (unionKey === undefined) seen.unionAbsent = true
        else if (unionKey === command.unionTarget) seen.unionMatched = true
        return true
      },
    })
  )
  yield* expect(seen).toEqual({
    nullableMatched: true,
    optionMatched: true,
    unionMatched: true,
    nullableAbsent: true,
    optionAbsent: true,
    unionAbsent: true,
  })
})

const Bounds = Schema.Struct({
  startedAt: Schema.Int,
  settledAt: Schema.Int,
})

const equalTimesFail = (command: typeof Bounds.Type): boolean => command.startedAt !== command.settledAt

const equalCounterexample = (refuted: PropertyRefuted): boolean => {
  const value = refuted.counterexample.value
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
  const command = Reflect.get(value, 'command')
  if (command === null || typeof command !== 'object') return false
  return Reflect.get(command, 'startedAt') === Reflect.get(command, 'settledAt')
}

it('Should_ShrinkToTheBoundaryAndReplay_When_AEqualTimeDrawFails', function*({ expect }) {
  const name = '∀cmd_EqualTimes_⊥Boundary'
  const spec = {
    of: { command: Bounds },
    subject: equalTimesFail,
    matchingFields: [['command.startedAt', 'command.settledAt']],
    runs: 100,
    arbitrary: { seed: 1 },
  } as const
  const first = refutedOf(
    yield* Effect.promise(() =>
      recordOfProperty({
        name,
        spec,
        holds: (subject, values) => subject(values.command),
      })
    ),
  )
  const replayed = refutedOf(
    yield* Effect.promise(() =>
      recordOfProperty({
        name,
        spec,
        holds: (subject, values) => subject(values.command),
        settings: replaying(first.replay),
      })
    ),
  )
  yield* expect({
    counterexampleIsBoundary: equalCounterexample(first),
    replayedIsBoundary: equalCounterexample(replayed),
    sameSeed: replayed.property.seed === first.property.seed,
    sameCounterexample: jsonTextOf(replayed.counterexample) === jsonTextOf(first.counterexample),
    sameReplay: replayed.replay === first.replay,
  }).toEqual({
    counterexampleIsBoundary: true,
    replayedIsBoundary: true,
    sameSeed: true,
    sameCounterexample: true,
    sameReplay: true,
  })
})

const Disjoint = Schema.Struct({
  left: Schema.String.check(Schema.isPattern(/^a+$/u)),
  right: Schema.String.check(Schema.isPattern(/^b+$/u)),
})

it('Should_RefuseAPairThatCanNeverBeValid_When_MatchingFieldsAreNamed', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_DisjointFields_⊥Match',
      spec: {
        of: { command: Disjoint },
        subject: (command: typeof Disjoint.Type): boolean => command.left === command.right,
        matchingFields: [['command.left', 'command.right']],
        runs: 5,
        arbitrary: { seed: 1 },
      },
      holds: () => true,
    })
  )
  const text = record?.record ?? ''
  yield* expect({
    name: record?.name,
    namesLeft: text.includes('command.left'),
    namesRight: text.includes('command.right'),
    saysFound: text.includes('found'),
    saysWrite: text.includes('Write'),
  }).toEqual({
    name: 'InvalidFieldMatch',
    namesLeft: true,
    namesRight: true,
    saysFound: true,
    saysWrite: true,
  })
})
