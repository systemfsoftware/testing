/**
 * @internal Matching field paths in a property's drawn input: a pair names two paths whose values sometimes share
 * one value. A matching draw copies the value at one path to the other when the changed input satisfies its schema;
 * a draw that does not hold a path stays as it is. The path pairs are checked by the types, and a pair no draw can
 * match is refused before the property runs.
 */
import * as Arbitrary from 'effect/Arbitrary'
import * as Effect from 'effect/Effect'
import * as Exit from 'effect/Exit'
import * as Function from 'effect/Function'
import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'
import { InvalidFieldMatch } from '../errors.schema.js'
import { witnessOf } from '../failure-record.js'
import type { ArbitraryInput, Gens, Values } from './engine.js'
import type { Opaque } from './impostor.js'

type TemplateKey<K> = K extends string | number ? `${K}` : never

type PathKeys<V> = V extends null | undefined ? never
  : V extends Option.None<infer A> ? PathKeys<A>
  : V extends Option.Some<infer A> ? PathKeys<A>
  : V extends ReadonlyArray<Opaque> ? `${number}`
  : V extends object ? TemplateKey<Extract<keyof V, string | number>>
  : never

type NumberKey<K extends string> = K extends `${infer N extends number}` ? N : never

type Step<V, K extends string> = V extends null | undefined ? never
  : V extends Option.None<infer A> ? Step<A, K>
  : V extends Option.Some<infer A> ? Step<A, K>
  : V extends ReadonlyArray<Opaque> ? K extends keyof V ? V[K]
    : NumberKey<K> extends infer N ? N extends number ? (N extends keyof V ? V[N] : V[number]) : never
    : never
  : V extends object ? K extends keyof V ? V[K]
    : NumberKey<K> extends infer N ? N extends number ? (N extends keyof V ? V[N] : never) : never
    : never
  : never

// shortcut: type-level path lookup stops at eight segments; runtime lookup has no depth limit.
type PathDepth = 8

type PathValue<V, P extends string, D extends readonly 0[] = []> = D['length'] extends PathDepth ? never
  : P extends `${infer Head}.${infer Rest}` ? PathValue<Step<V, Head>, Rest, [...D, 0]>
  : Step<V, P>

type HasPath<V, P extends string, D extends readonly 0[] = []> = D['length'] extends PathDepth ? false
  : P extends `${infer Head}.${infer Rest}` ? Head extends PathKeys<V> ? HasPath<Step<V, Head>, Rest, [...D, 0]> : false
  : P extends PathKeys<V> ? true
  : false

type ValidMatchingPair<V, Pair> = Pair extends readonly [infer Left, infer Right]
  ? Left extends string
    ? Right extends string
      ? HasPath<V, Left> extends true
        ? HasPath<V, Right> extends true
          ? [Exclude<PathValue<V, Left> & PathValue<V, Right>, undefined>] extends [never] ? false : true
        : false
      : false
    : false
  : false
  : false

type AllMatchingPairsValid<V, M extends MatchingFieldsInput> = M extends readonly [] ? true
  : M extends readonly [infer Pair, ...infer Rest]
    ? Rest extends MatchingFieldsInput
      ? ValidMatchingPair<V, Pair> extends true ? AllMatchingPairsValid<V, Rest> : false
    : false
  : ValidMatchingPair<V, M[number]>

/** @internal */
export type MatchingFieldPair = readonly [string, string]

/** @internal */
export type MatchingFieldsInput = ReadonlyArray<MatchingFieldPair>

/** @internal */
export type MatchingFieldsValid<V, M extends MatchingFieldsInput> = AllMatchingPairsValid<V, M> extends true ? object
  : { readonly matchingFields: never }

interface FoundValues {
  readonly left: Opaque
  readonly right: Opaque
}

interface MatchState<G extends Gens> {
  readonly values: Values<G>
  readonly held: ReadonlyArray<MatchingFieldPair>
}

interface BatchCheck {
  readonly found: Option.Option<FoundValues>
  readonly drawn: number
  readonly accepted: boolean
}

const SAMPLE_COUNT = 200
const SAMPLE_SEEDS: ReadonlyArray<number> = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const NO_BATCH: BatchCheck = { found: Option.none(), drawn: 0, accepted: false }
const NO_HELD: ReadonlyArray<MatchingFieldPair> = []
const DIGITS = /^\d+$/u

const isTupleOf = (of: Gens): of is ReadonlyArray<ArbitraryInput> => Array.isArray(of)

const segmentsOf = (path: string): ReadonlyArray<string> => path.split('.')

const headOf = (segments: ReadonlyArray<string>): string => segments[0] ?? ''

const tailOf = (segments: ReadonlyArray<string>): ReadonlyArray<string> => segments.slice(1)

const indexOfSegment = (segment: string): Option.Option<number> =>
  DIGITS.test(segment)
    ? Option.filter(Option.some(Number(segment)), (value) => Number.isSafeInteger(value))
    : Option.none()

const asObject = (value: Opaque): Option.Option<object> =>
  Option.filter(Option.fromNullishOr(value), (held): held is object => typeof held === 'object')

const leafAt = (value: Opaque): Option.Option<Opaque> => Option.fromNullishOr(value)

const ownValue = (object: object, key: string): Option.Option<Opaque> =>
  Object.hasOwn(object, key) ? Option.fromNullishOr(Reflect.get(object, key)) : Option.none()

const readPath = (values: Opaque, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  segments.length === 0 ? Option.none() : readStep(values, segments)

const readStep = (node: Opaque, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  segments.length === 0 ? leafAt(node) : readNonEmpty(node, segments)

const readNonEmpty = (node: Opaque, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  Option.isOption(node) ? readOptionNode(node, segments) : readContainerNode(node, segments)

const readOptionNode = (node: Option.Option<Opaque>, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  Option.isSome(node) ? readStep(node.value, segments) : Option.none()

const readContainerNode = (node: Opaque, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  Array.isArray(node) ? readArrayNode(node, segments) : readObjectNode(node, segments)

const readArrayNode = (node: ReadonlyArray<Opaque>, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  Option.flatMap(
    indexOfSegment(headOf(segments)),
    (index) => Option.flatMap(Option.fromNullishOr(node.at(index)), (child) => readStep(child, tailOf(segments))),
  )

const readObjectNode = (node: Opaque, segments: ReadonlyArray<string>): Option.Option<Opaque> =>
  Option.flatMap(
    asObject(node),
    (object) => Option.flatMap(ownValue(object, headOf(segments)), (child) => readStep(child, tailOf(segments))),
  )

const readPair = (values: Opaque, [leftPath, rightPath]: MatchingFieldPair): Option.Option<FoundValues> =>
  Option.flatMap(
    readPath(values, segmentsOf(leftPath)),
    (left) => Option.map(readPath(values, segmentsOf(rightPath)), (right) => ({ left, right })),
  )

const pairHeld = (values: Opaque, pair: MatchingFieldPair): boolean =>
  Option.match(readPair(values, pair), {
    onNone: () => false,
    onSome: ({ left, right }) => Object.is(left, right),
  })

const allPairsHold = (values: Opaque, pairs: ReadonlyArray<MatchingFieldPair>): boolean =>
  pairs.every((pair) => pairHeld(values, pair))

const copyOf = (source: object): object => {
  const copy: object = {}
  Object.setPrototypeOf(copy, Reflect.getPrototypeOf(source))
  return Object.assign(copy, source)
}

const replaceObjectAt = (source: object, key: string, value: Opaque): Opaque => {
  const copy = copyOf(source)
  Reflect.set(copy, key, value)
  return copy
}

const replaceArrayAt = (source: ReadonlyArray<Opaque>, index: number, value: Opaque): Opaque => {
  const copy = source.slice()
  Reflect.set(copy, index, value)
  return copy
}

const writePath = (node: Opaque, segments: ReadonlyArray<string>, replacement: Opaque): Opaque =>
  segments.length === 0 ? replacement : writeNonEmpty(node, segments, replacement)

const writeNonEmpty = (node: Opaque, segments: ReadonlyArray<string>, replacement: Opaque): Opaque =>
  Option.isOption(node) ? writeOptionNode(node, segments, replacement) : writeContainerNode(node, segments, replacement)

const writeOptionNode = (
  node: Option.Option<Opaque>,
  segments: ReadonlyArray<string>,
  replacement: Opaque,
): Opaque => Option.isSome(node) ? Option.some(writePath(node.value, segments, replacement)) : node

const writeContainerNode = (node: Opaque, segments: ReadonlyArray<string>, replacement: Opaque): Opaque =>
  Array.isArray(node) ? writeArrayNode(node, segments, replacement) : writeObjectNode(node, segments, replacement)

const writeArrayNode = (node: ReadonlyArray<Opaque>, segments: ReadonlyArray<string>, replacement: Opaque): Opaque =>
  Option.match(indexOfSegment(headOf(segments)), {
    onNone: () => node,
    onSome: (index) => replaceArrayAt(node, index, writePath(node[index], tailOf(segments), replacement)),
  })

const writeObjectNode = (node: Opaque, segments: ReadonlyArray<string>, replacement: Opaque): Opaque =>
  Option.match(asObject(node), {
    onNone: () => node,
    onSome: (object) => {
      const key = headOf(segments)
      return replaceObjectAt(object, key, writePath(Reflect.get(object, key), tailOf(segments), replacement))
    },
  })

const acceptsValues = <G extends Gens>(schema: Schema.Top, values: Opaque): values is Values<G> =>
  Schema.is(schema)(values)

const acceptedValues = <G extends Gens>(schema: Schema.Top, values: Opaque): Option.Option<Values<G>> =>
  acceptsValues<G>(schema, values) ? Option.some(values) : Option.none()

const directionPaths = (pair: MatchingFieldPair, direction: boolean): MatchingFieldPair =>
  direction ? pair : [pair[1], pair[0]]

const copyPath = <G extends Gens>(
  schema: Schema.Top,
  values: Values<G>,
  [readPathName, writePathName]: MatchingFieldPair,
): Option.Option<Values<G>> =>
  Option.flatMap(
    readPath(values, segmentsOf(readPathName)),
    (source) =>
      Option.flatMap(readPath(values, segmentsOf(writePathName)), () =>
        acceptedValues<G>(schema, writePath(values, segmentsOf(writePathName), source))),
  )

const tryDirection = <G extends Gens>(
  schema: Schema.Top,
  values: Values<G>,
  pair: MatchingFieldPair,
  held: ReadonlyArray<MatchingFieldPair>,
  direction: boolean,
): Option.Option<Values<G>> =>
  Option.flatMap(
    copyPath<G>(schema, values, directionPaths(pair, direction)),
    (changed) => allPairsHold(changed, [...held, pair]) ? Option.some(changed) : Option.none(),
  )

const applyPair = <G extends Gens>(
  schema: Schema.Top,
  state: MatchState<G>,
  pair: MatchingFieldPair,
  direction: boolean,
): MatchState<G> =>
  Option.match(tryDirection<G>(schema, state.values, pair, state.held, direction), {
    onSome: (values) => ({ values, held: [...state.held, pair] }),
    onNone: () =>
      Option.match(tryDirection<G>(schema, state.values, pair, state.held, direction === false), {
        onSome: (values) => ({ values, held: [...state.held, pair] }),
        onNone: () => state,
      }),
  })

const matchPairs = <G extends Gens>(
  schema: Schema.Top,
  values: Values<G>,
  pairs: ReadonlyArray<MatchingFieldPair>,
  direction: boolean,
): Values<G> => {
  const start: MatchState<G> = { values, held: [] }
  return pairs.reduce((state, pair) => applyPair<G>(schema, state, pair, direction), start).values
}

const matchDraw = <G extends Gens>(
  schema: Schema.Top,
  values: Values<G>,
  matched: boolean,
  direction: boolean,
  pairs: ReadonlyArray<MatchingFieldPair>,
): Values<G> => matched ? matchPairs<G>(schema, values, pairs, direction) : values

const refuse = (detail: string): never => {
  throw InvalidFieldMatch.make({ detail })
}

const pairText = (pair: MatchingFieldPair): string => `pair (\`${pair[0]}\`, \`${pair[1]}\`)`

const refuseArbitrary = (key: string): never =>
  refuse(
    `✗ matchingFields: found an Arbitrary at \`${key}\`, not a Schema. Write that input as a Schema so its fields can be shared and the changed value checked.`,
  )

const refuseUnheld = (pair: MatchingFieldPair, drawn: number): never =>
  refuse(
    `✗ matchingFields ${
      pairText(pair)
    }: no draw held both paths in the ${drawn} sampled draws. Write a pair whose paths occur together in drawn values, or remove this pair from matchingFields.`,
  )

const refuseUnmatched = (pair: MatchingFieldPair, found: FoundValues, drawn: number): never => {
  const [leftPath, rightPath] = pair
  return refuse(
    `✗ matchingFields ${pairText(pair)}: no copy was accepted in the ${drawn} sampled draws; found \`${leftPath}\` = ${
      witnessOf(found.left).rendered
    } and \`${rightPath}\` = ${
      witnessOf(found.right).rendered
    }. Write fields whose schemas accept a common value (for example both \`Schema.String\`), or remove this pair from matchingFields.`,
  )
}

const entriesOf = (of: Gens): ReadonlyArray<readonly [string, ArbitraryInput]> =>
  isTupleOf(of)
    ? of.map((input, index): readonly [string, ArbitraryInput] => [String(index), input])
    : Object.entries(of)

const schemaEntryOf = (key: string, input: ArbitraryInput): Schema.Top =>
  Schema.isSchema(input) ? input : refuseArbitrary(key)

const schemaEntriesOf = (of: Gens): ReadonlyArray<readonly [string, Schema.Top]> =>
  entriesOf(of).map(([key, input]): readonly [string, Schema.Top] => [key, schemaEntryOf(key, input)])

const fieldsOf = (entries: ReadonlyArray<readonly [string, Schema.Top]>): Record<PropertyKey, Schema.Top> => {
  const fields: Record<PropertyKey, Schema.Top> = {}
  for (const [key, schema] of entries) fields[key] = schema
  return fields
}

const schemaOf = (of: Gens): Schema.Top => {
  const entries = schemaEntriesOf(of)
  return isTupleOf(of) ? Schema.Tuple(entries.map(([, schema]) => schema)) : Schema.Struct(fieldsOf(entries))
}

const sampleOptionsOf = (seed: number): Arbitrary.SampleOptions => ({
  count: SAMPLE_COUNT,
  size: 10,
  seed,
  maxDiscards: 2000,
})

const samplesOf = <G extends Gens>(
  base: Arbitrary.Arbitrary<Values<G>>,
  seed: number,
): ReadonlyArray<Values<G>> =>
  Exit.match(Effect.runSyncExit(Arbitrary.sampleEffect(base, sampleOptionsOf(seed))), {
    onSuccess: (drawn) => drawn,
    onFailure: (): ReadonlyArray<Values<G>> => [],
  })

const firstHeldOf = (samples: ReadonlyArray<Opaque>, pair: MatchingFieldPair): Option.Option<FoundValues> =>
  Option.firstSomeOf(samples.map((sample) => readPair(sample, pair)))

const copyAccepted = <G extends Gens>(
  schema: Schema.Top,
  values: Values<G>,
  pair: MatchingFieldPair,
): boolean =>
  Option.match(tryDirection<G>(schema, values, pair, NO_HELD, true), {
    onSome: () => true,
    onNone: () => Option.isSome(tryDirection<G>(schema, values, pair, NO_HELD, false)),
  })

const anyCopyOf = <G extends Gens>(
  schema: Schema.Top,
  samples: ReadonlyArray<Values<G>>,
  pair: MatchingFieldPair,
): boolean => samples.some((sample) => copyAccepted<G>(schema, sample, pair))

const checkBatch = <G extends Gens>(
  schema: Schema.Top,
  base: Arbitrary.Arbitrary<Values<G>>,
  pair: MatchingFieldPair,
  seed: number,
  previous: BatchCheck,
): BatchCheck => {
  const samples = samplesOf<G>(base, seed)
  return {
    found: Option.orElse(previous.found, () => firstHeldOf(samples, pair)),
    drawn: previous.drawn + samples.length,
    accepted: anyCopyOf<G>(schema, samples, pair),
  }
}

const checkBatches = <G extends Gens>(
  schema: Schema.Top,
  base: Arbitrary.Arbitrary<Values<G>>,
  pair: MatchingFieldPair,
  seeds: ReadonlyArray<number>,
  previous: BatchCheck,
): BatchCheck =>
  Option.match(Option.fromNullishOr(seeds[0]), {
    onNone: () => previous,
    onSome: (seed) => {
      const next = checkBatch<G>(schema, base, pair, seed, previous)
      return next.accepted ? next : checkBatches<G>(schema, base, pair, seeds.slice(1), next)
    },
  })

const validatePair = <G extends Gens>(
  schema: Schema.Top,
  base: Arbitrary.Arbitrary<Values<G>>,
  pair: MatchingFieldPair,
): void => {
  const check = checkBatches<G>(schema, base, pair, SAMPLE_SEEDS, NO_BATCH)
  if (check.accepted) return
  Option.match(check.found, {
    onNone: () => refuseUnheld(pair, check.drawn),
    onSome: (found) => refuseUnmatched(pair, found, check.drawn),
  })
}

const hasPairs = (pairs: MatchingFieldsInput | undefined): pairs is MatchingFieldsInput =>
  pairs !== undefined && pairs.length > 0

const matchedArbitrary = <G extends Gens>(
  of: G,
  base: Arbitrary.Arbitrary<Values<G>>,
  pairs: MatchingFieldsInput,
): Arbitrary.Arbitrary<Values<G>> => {
  const schema = schemaOf(of)
  pairs.forEach((pair) => validatePair<G>(schema, base, pair))
  const draw = Arbitrary.all({
    values: base,
    matched: Arbitrary.schema(Schema.Boolean),
    direction: Arbitrary.schema(Schema.Boolean),
  })
  return Arbitrary.map(
    draw,
    ({ values, matched, direction }) => matchDraw<G>(schema, values, matched, direction, pairs),
  )
}

const withMatchingFieldsImpl = <G extends Gens>(
  of: G,
  base: Arbitrary.Arbitrary<Values<G>>,
  matchingFields: MatchingFieldsInput | undefined,
): Arbitrary.Arbitrary<Values<G>> => hasPairs(matchingFields) ? matchedArbitrary(of, base, matchingFields) : base

/** @internal */
export const withMatchingFields: {
  <G extends Gens>(
    of: G,
    base: Arbitrary.Arbitrary<Values<G>>,
    matchingFields: MatchingFieldsInput | undefined,
  ): Arbitrary.Arbitrary<Values<G>>
  <G extends Gens>(
    base: Arbitrary.Arbitrary<Values<G>>,
    matchingFields: MatchingFieldsInput | undefined,
  ): (of: G) => Arbitrary.Arbitrary<Values<G>>
} = Function.dual(3, withMatchingFieldsImpl)
