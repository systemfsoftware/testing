/**
 * Matching field paths (R14): a property can name pairs of paths in its drawn input so part of its draws give both
 * fields one value, while the rest stay independent. The scenarios drive the public in-process runner and assert on
 * the values it produced, the refusal it reported, and the replay it returned.
 */
import { it, PropertyRefuted, type PropertySettings } from '@systemfsoftware/vitest'
import { type FailureRecord, recordOfProperty } from '@systemfsoftware/vitest/failure'
import { Effect, Option, Result, Schema } from 'effect'
import * as Arbitrary from 'effect/Arbitrary'
import {
  Access,
  AccessCommand,
  Bounds,
  Disjoint,
  DomainPair,
  Nested,
  type NestedCommand,
  RareOverlap,
  Triple,
} from './__fixtures__/property-matching-fields.schema.js'

type Opaque<A = unknown> = A

interface NestedObservation {
  readonly nullableAbsent: boolean
  readonly nullableMatched: boolean
  readonly optionAbsent: boolean
  readonly optionMatched: boolean
  readonly unionAbsent: boolean
  readonly unionMatched: boolean
}

const jsonTextOf = <A>(value: A): string =>
  Result.match(Schema.encodeUnknownResult(Schema.fromJsonString(Schema.Unknown))(value), {
    onFailure: () => String(value),
    onSuccess: (text) => text,
  })

const failureOf = (record: FailureRecord | undefined): Opaque => {
  if (record === undefined) throw new Error('expected a failure record')
  return record.failure
}

const refutedOf = (record: FailureRecord | undefined): PropertyRefuted => {
  const failure = failureOf(record)
  if (Schema.is(PropertyRefuted)(failure)) return failure
  throw new Error('expected a PropertyRefuted failure')
}

const recordTextOf = (record: FailureRecord | undefined): string =>
  Option.match(Option.fromNullishOr(record), {
    onNone: () => '',
    onSome: (found) => found.record,
  })

const recordNameOf = (record: FailureRecord | undefined): string | undefined =>
  Option.match(Option.fromNullishOr(record), {
    onNone: () => undefined,
    onSome: (found) => found.name,
  })

const replaying = (text: string): PropertySettings => ({
  tier: 'replay',
  runs: Option.none(),
  seed: Option.none(),
  replay: Option.some(text),
  commit: Option.none(),
})

const brokenEquality = (command: Access): boolean => command.presented !== command.stored

const brokenEqualityHolds = (
  subject: typeof brokenEquality,
  values: { readonly command: Access },
): boolean => values.command.presented !== values.command.stored || subject(values.command)

const domainSubject = (pair: DomainPair): boolean => pair.left === pair.right

const domainSummary = (draws: ReadonlyArray<DomainPair>) => {
  const matched = draws.filter(({ left, right }) => left === right).map(({ left }) => left)
  const independent = draws.filter(({ left, right }) => left !== right).map(({ left }) => left)
  return {
    matchedDraws: matched.length > 0,
    independentDraws: independent.length > 0,
    matchedValues: [...new Set(matched)].sort(),
    independentValues: [...new Set(independent)].sort(),
  }
}

const unionKeyOf = (union: NestedCommand['union']): string | undefined => 'key' in union ? union.key : undefined

const nestedObservation = (command: NestedCommand): NestedObservation => ({
  nullableAbsent: command.nullable === null,
  nullableMatched: command.nullable !== null && command.nullable.key === command.nullableTarget,
  optionAbsent: Option.isNone(command.option),
  optionMatched: Option.isSome(command.option) && command.option.value.key === command.optionTarget,
  unionAbsent: unionKeyOf(command.union) === undefined,
  unionMatched: unionKeyOf(command.union) === command.unionTarget,
})

const nestedSummary = (seen: ReadonlyArray<NestedObservation>) => ({
  nullableMatched: seen.some((entry) => entry.nullableMatched),
  optionMatched: seen.some((entry) => entry.optionMatched),
  unionMatched: seen.some((entry) => entry.unionMatched),
  nullableAbsent: seen.some((entry) => entry.nullableAbsent),
  optionAbsent: seen.some((entry) => entry.optionAbsent),
  unionAbsent: seen.some((entry) => entry.unionAbsent),
})

const equalTimesFail = (command: Bounds): boolean => command.startedAt !== command.settledAt

const equalTimesHolds = (subject: typeof equalTimesFail, values: { readonly command: Bounds }): boolean =>
  subject(values.command)

const asRecord = (value: Opaque): Option.Option<Readonly<Record<string, Opaque>>> =>
  Option.filter(
    Option.fromNullishOr(value),
    (held): held is Readonly<Record<string, Opaque>> => typeof held === 'object' && !Array.isArray(held),
  )

const fieldOf = (value: Opaque, key: string): Opaque =>
  Option.match(asRecord(value), {
    onNone: () => undefined,
    onSome: (object) => object[key],
  })

const equalCounterexample = (refuted: PropertyRefuted): boolean => {
  const command = fieldOf(refuted.counterexample.value, 'command')
  if (command === null || typeof command !== 'object') return false
  return fieldOf(command, 'startedAt') === fieldOf(command, 'settledAt')
}

const disjointSubject = (command: Disjoint): boolean => command.left === command.right

const refusalSummary = (record: FailureRecord | undefined) => {
  const text = recordTextOf(record)
  return {
    name: recordNameOf(record),
    namesLeft: text.includes('command.left'),
    namesRight: text.includes('command.right'),
    saysNoCopy: text.includes('no copy was accepted'),
    saysFound: text.includes('found'),
    saysWrite: text.includes('Write'),
  }
}

const ArbitraryCommand = Arbitrary.Constant({ presented: 'alpha', stored: 'alpha' })

const arbitrarySubject = (command: { readonly presented: string; readonly stored: string }): boolean =>
  command.presented === command.stored

const arbitraryRefusalSummary = (record: FailureRecord | undefined) => {
  const text = recordTextOf(record)
  return {
    name: recordNameOf(record),
    namesCommand: text.includes('`command`'),
    saysArbitrary: text.includes('Arbitrary'),
    saysSchema: text.includes('Schema'),
  }
}

const tripleSubject = (command: Triple): boolean => command.first === command.shared

const tripleSummary = (commands: ReadonlyArray<Triple>) => ({
  allEqual: commands.some((command) => command.first === command.shared && command.shared === command.last),
  brokenFirst: commands.some((command) => command.shared === command.last && command.first !== command.shared),
})

const classSubject = (command: AccessCommand): boolean => command.presented === command.stored

const classSummary = (commands: ReadonlyArray<AccessCommand>) => ({
  allInstances: commands.every((command) => Schema.is(AccessCommand)(command)),
  matchedSeen: commands.some((command) => command.presented === command.stored),
})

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
      holds: brokenEqualityHolds,
    })
  )
  yield* expect(refutedOf(record).property.name).toEqual(name)
})

it('Should_CoverTheWholeFieldDomainAndBothDrawKinds_When_MatchingFieldsAreNamed', function*({ expect }) {
  const draws: Array<DomainPair> = []
  yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀pair_DomainCovered_⊆Literals',
      spec: {
        of: { pair: DomainPair },
        subject: domainSubject,
        matchingFields: [['pair.left', 'pair.right']],
        runs: 200,
        arbitrary: { seed: 1 },
      },
      holds: (_subject, values) => {
        draws.push(values.pair)
        return true
      },
    })
  )
  yield* expect(domainSummary(draws)).toEqual({
    matchedDraws: true,
    independentDraws: true,
    matchedValues: ['alpha', 'beta', 'gamma'],
    independentValues: ['alpha', 'beta', 'gamma'],
  })
})

it('Should_KeepDrawsWithoutTheFieldAndMatchThroughWrappers_When_PathsPassThroughThem', function*({ expect }) {
  const seen: Array<NestedObservation> = []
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
        seen.push(nestedObservation(values.command))
        return true
      },
    })
  )
  yield* expect(nestedSummary(seen)).toEqual({
    nullableMatched: true,
    optionMatched: true,
    unionMatched: true,
    nullableAbsent: true,
    optionAbsent: true,
    unionAbsent: true,
  })
})

it('Should_ShrinkToTheBoundaryAndReplay_When_EqualTimeDrawFails', function*({ expect }) {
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
        holds: equalTimesHolds,
      })
    ),
  )
  const replayed = refutedOf(
    yield* Effect.promise(() =>
      recordOfProperty({
        name,
        spec,
        holds: equalTimesHolds,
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

it('Should_RefuseAPairThatCanNeverBeValid_When_MatchingFieldsAreNamed', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_DisjointFields_⊥Match',
      spec: {
        of: { command: Disjoint },
        subject: disjointSubject,
        matchingFields: [['command.left', 'command.right']],
        runs: 5,
        arbitrary: { seed: 1 },
      },
      holds: () => true,
    })
  )
  yield* expect(refusalSummary(record)).toEqual({
    name: 'InvalidFieldMatch',
    namesLeft: true,
    namesRight: true,
    saysNoCopy: true,
    saysFound: true,
    saysWrite: true,
  })
})

it('Should_RefuseAnArbitraryInput_When_MatchingFieldsAreNamed', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_ArbitraryInput_⊥Match',
      spec: {
        of: { command: ArbitraryCommand },
        subject: arbitrarySubject,
        matchingFields: [['command.presented', 'command.stored']],
        runs: 5,
        arbitrary: { seed: 1 },
      },
      holds: () => true,
    })
  )
  yield* expect(arbitraryRefusalSummary(record)).toEqual({
    name: 'InvalidFieldMatch',
    namesCommand: true,
    saysArbitrary: true,
    saysSchema: true,
  })
})

it('Should_KeepTheFirstMatchedPair_When_TwoPairsShareOnePath', function*({ expect }) {
  const commands: Array<Triple> = []
  yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_TwoPairs_⊆Triple',
      spec: {
        of: { command: Triple },
        subject: tripleSubject,
        matchingFields: [
          ['command.first', 'command.shared'],
          ['command.shared', 'command.last'],
        ],
        runs: 200,
        arbitrary: { seed: 1 },
      },
      holds: (_subject, values) => {
        commands.push(values.command)
        return true
      },
    })
  )
  yield* expect(tripleSummary(commands)).toEqual({
    allEqual: true,
    brokenFirst: false,
  })
})

it('Should_KeepTheClassInstance_When_ClassFieldIsMatched', function*({ expect }) {
  const commands: Array<AccessCommand> = []
  yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀cmd_ClassInstance_⊆AccessCommand',
      spec: {
        of: { command: AccessCommand },
        subject: classSubject,
        matchingFields: [['command.presented', 'command.stored']],
        runs: 200,
        arbitrary: { seed: 1 },
      },
      holds: (_subject, values) => {
        commands.push(values.command)
        return true
      },
    })
  )
  yield* expect(classSummary(commands)).toEqual({
    allInstances: true,
    matchedSeen: true,
  })
})

it('Should_AcceptAPairMatchedInALaterBatch_When_NoDrawMatchesInTheFirst', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀command_RareOverlap_⊆Literals',
      spec: {
        of: { command: RareOverlap },
        subject: (): boolean => true,
        matchingFields: [['command.left', 'command.right']],
        runs: 5,
        arbitrary: { seed: 1 },
      },
      holds: () => true,
    })
  )
  yield* expect(record).toEqual(undefined)
})
