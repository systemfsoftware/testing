/**
 * @internal Matching field paths in a property's drawn input: a pair names two paths whose values sometimes share
 * one value drawn from the field's schema. A path passes through nullable fields, options and union members; a draw
 * that does not hold a path stays as it is. The changed value is checked against its schema, and a pair whose
 * schemas share no value is refused with the paths, the found schemas and the rewrite.
 */
import * as Arbitrary from 'effect/Arbitrary'
import * as Effect from 'effect/Effect'
import * as Exit from 'effect/Exit'
import * as Option from 'effect/Option'
import * as Schema from 'effect/Schema'
import type * as SchemaAST from 'effect/SchemaAST'
import { InvalidFieldMatch } from '../errors.schema.js'
import type { ArbitraryInput, Gens, Values } from './engine.js'

type TemplateKey<K> = K extends string | number ? `${K}` : never

type PathKeys<V> = V extends null | undefined ? never
  : V extends Option.None<infer A> ? PathKeys<A>
  : V extends Option.Some<infer A> ? PathKeys<A>
  : V extends ReadonlyArray<unknown> ? `${number}`
  : V extends object ? TemplateKey<Extract<keyof V, string | number>>
  : never

type NumberKey<K extends string> = K extends `${infer N extends number}` ? N : never

type Step<V, K extends string> = V extends null | undefined ? never
  : V extends Option.None<infer A> ? Step<A, K>
  : V extends Option.Some<infer A> ? Step<A, K>
  : V extends ReadonlyArray<unknown> ? K extends keyof V ? V[K]
    : NumberKey<K> extends infer N ? N extends number ? (N extends keyof V ? V[N] : V[number]) : never
    : never
  : V extends object ? K extends keyof V ? V[K]
    : NumberKey<K> extends infer N ? N extends number ? (N extends keyof V ? V[N] : never) : never
    : never
  : never

// shortcut: type-level path lookup stops at eight segments; runtime lookup has no depth limit.
type PathDepth = 8

type PathValue<V, P extends string, D extends readonly unknown[] = []> = D['length'] extends PathDepth ? never
  : P extends `${infer Head}.${infer Rest}` ? PathValue<Step<V, Head>, Rest, [...D, unknown]>
  : Step<V, P>

type HasPath<V, P extends string, D extends readonly unknown[] = []> = D['length'] extends PathDepth ? false
  : P extends `${infer Head}.${infer Rest}`
    ? Head extends PathKeys<V> ? HasPath<Step<V, Head>, Rest, [...D, unknown]> : false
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

/** One pair of dot-separated field paths from the drawn input. */
export type MatchingFieldPair = readonly [string, string]

/** The field-path pairs a property declares. */
export type MatchingFieldsInput = ReadonlyArray<MatchingFieldPair>

/** @internal */
export type MatchingFieldsValid<V, M extends MatchingFieldsInput> = AllMatchingPairsValid<V, M> extends true ? unknown
  : { readonly matchingFields: never }

type SchemaAst = SchemaAST.AST
type SharedLiteral = SchemaAST.LiteralValue | null
type FieldPair = readonly [string, string]

interface LiteralCandidate {
  readonly _tag: 'literals'
  readonly values: ReadonlyArray<SharedLiteral>
}

interface FilteredCandidate {
  readonly _tag: 'filtered'
  readonly source: SchemaAst
  readonly checks: ReadonlyArray<SchemaAst>
}

type SharedCandidate = LiteralCandidate | FilteredCandidate

interface Located {
  readonly ast: SchemaAst
  readonly value: unknown
}

const isTupleOf = (of: Gens): of is ReadonlyArray<ArbitraryInput> => Array.isArray(of)

const indexOfSegment = (segment: string): number | undefined => {
  if (/^\d+$/u.test(segment) === false) return undefined
  const value = Number(segment)
  return Number.isSafeInteger(value) ? value : undefined
}

const schemaFromAst = (ast: SchemaAst): Schema.Top => Schema.make<Schema.Top>(ast)

const schemaPredicates = new WeakMap<object, (value: unknown) => boolean>()
const astPredicates = new WeakMap<object, (value: unknown) => boolean>()

const predicateOfSchema = (schema: Schema.Top): (value: unknown) => boolean => {
  const cached = schemaPredicates.get(schema)
  if (cached !== undefined) return cached
  const guard = Schema.is(schema)
  const predicate = (value: unknown): boolean => guard(value)
  schemaPredicates.set(schema, predicate)
  return predicate
}

const predicateOfAst = (ast: SchemaAst): (value: unknown) => boolean => {
  const cached = astPredicates.get(ast)
  if (cached !== undefined) return cached
  const guard = Schema.is(schemaFromAst(ast))
  const predicate = (value: unknown): boolean => guard(value)
  astPredicates.set(ast, predicate)
  return predicate
}

const annotationString = (annotations: unknown, key: string): string | undefined => {
  if (annotations === null || typeof annotations !== 'object' || !(key in annotations)) return undefined
  const value: unknown = Reflect.get(annotations, key)
  return typeof value === 'string' ? value : undefined
}

const isOptionAst = (ast: SchemaAst): boolean => {
  if (ast._tag !== 'Declaration') return false
  const annotations: unknown = ast.annotations
  if (annotations === null || typeof annotations !== 'object' || !('representation' in annotations)) return false
  const representation: unknown = annotations.representation
  return representation !== null && typeof representation === 'object' && 'id' in representation &&
    representation.id === 'effect/schema/Option'
}

const literalText = (value: unknown): string => {
  if (typeof value === 'string') return JSON.stringify(value)
  if (typeof value === 'bigint') return `${String(value)}n`
  if (typeof value === 'symbol') return String(value)
  if (value === undefined) return 'undefined'
  return JSON.stringify(value) ?? String(value)
}

const describeAst = (ast: SchemaAst, seen: ReadonlyArray<SchemaAst> = []): string => {
  if (seen.includes(ast)) return '<recursive>'
  const nextSeen = [...seen, ast]
  switch (ast._tag) {
    case 'String':
      return 'String'
    case 'Number':
      return 'Number'
    case 'Boolean':
      return 'Boolean'
    case 'BigInt':
      return 'BigInt'
    case 'Symbol':
      return 'Symbol'
    case 'UniqueSymbol':
      return 'symbol'
    case 'Null':
      return 'null'
    case 'Undefined':
      return 'undefined'
    case 'Void':
      return 'void'
    case 'Never':
      return 'never'
    case 'Unknown':
    case 'Any':
      return ast._tag
    case 'ObjectKeyword':
      return 'object'
    case 'Literal':
      return `Literal(${literalText(ast.literal)})`
    case 'Enum':
      return `Enum(${ast.enums.map(([, value]) => literalText(value)).join(', ')})`
    case 'TemplateLiteral':
      return 'TemplateLiteral'
    case 'Union':
      return ast.types.map((member) => describeAst(member, nextSeen)).join(' | ')
    case 'Objects':
      return `{ ${
        ast.propertySignatures.map((signature) => `${String(signature.name)}: ${describeAst(signature.type, nextSeen)}`)
          .join('; ')
      } }`
    case 'Arrays':
      return 'Array'
    case 'Declaration': {
      if (isOptionAst(ast)) {
        const inner = ast.typeParameters[0]
        return inner === undefined ? 'Option' : `Option(${describeAst(inner, nextSeen)})`
      }
      const identifier = annotationString(ast.annotations, 'identifier')
      const inner = ast.typeParameters[0]
      if (identifier !== undefined) {
        return inner === undefined ? identifier : `${identifier}(${describeAst(inner, nextSeen)})`
      }
      return inner === undefined ? 'Declaration' : `Declaration(${describeAst(inner, nextSeen)})`
    }
    case 'Suspend':
      return describeAst(ast.thunk(), nextSeen)
    default:
      return 'schema'
  }
}

const describeSchemas = (schemas: ReadonlyArray<Schema.Top>): string => {
  const names = [...new Set(schemas.map((schema) => describeAst(schema.ast)))]
  return names.join(' | ')
}

const pairsText = (pairs: ReadonlyArray<FieldPair>): string => {
  if (pairs.length === 0) return 'matchingFields'
  return `matchingFields ${pairs.map(([left, right]) => `pair (\`${left}\`, \`${right}\`)`).join(', ')}`
}

function refuseAll(pairs: ReadonlyArray<FieldPair>, what: string, write: string): never {
  throw InvalidFieldMatch.make({
    detail: `✗ ${pairsText(pairs)}: ${what}. Write ${write}.`,
  })
}

const arrayElementAst = (
  ast: Extract<SchemaAst, { readonly _tag: 'Arrays' }>,
  index: number,
): SchemaAst | undefined => {
  const element = ast.elements.at(index)
  if (element !== undefined) return element
  const first = ast.rest.at(0)
  if (first === undefined) return undefined
  if (ast.rest.length === 1) return first
  return ast.rest.at(index - ast.elements.length) ?? first
}

const staticPathsIn = (
  ast: SchemaAst,
  segments: ReadonlyArray<string>,
  seen: ReadonlyArray<SchemaAst> = [],
): ReadonlyArray<SchemaAst> => {
  if (seen.includes(ast)) return []
  if (segments.length === 0) return [ast]
  const [head, ...rest] = segments
  if (head === undefined) return []
  const nextSeen = [...seen, ast]
  switch (ast._tag) {
    case 'Suspend':
      return staticPathsIn(ast.thunk(), segments, nextSeen)
    case 'Union':
      return ast.types.flatMap((member) => staticPathsIn(member, segments, nextSeen))
    case 'Declaration': {
      const inner = ast.typeParameters[0]
      return inner === undefined ? [] : staticPathsIn(inner, segments, nextSeen)
    }
    case 'Objects': {
      const property = ast.propertySignatures.find((signature) => String(signature.name) === head)
      return property === undefined ? [] : staticPathsIn(property.type, rest, nextSeen)
    }
    case 'Arrays': {
      const index = indexOfSegment(head)
      if (index === undefined) return []
      const element = arrayElementAst(ast, index)
      return element === undefined ? [] : staticPathsIn(element, rest, nextSeen)
    }
    default:
      return []
  }
}

const resolveRootSchemas = (
  of: Gens,
  pair: FieldPair,
  path: string,
): ReadonlyArray<Schema.Top> => {
  if (path.length === 0) {
    return refuseAll([pair], 'found an empty path', 'a field path under the drawn value')
  }
  const segments = path.split('.')
  const head = segments.at(0)
  if (head === undefined || head.length === 0) {
    return refuseAll([pair], `found an empty field in \`${path}\``, 'a field path under the drawn value')
  }
  let entry: unknown
  if (isTupleOf(of)) {
    const index = indexOfSegment(head)
    entry = index === undefined || index >= of.length ? undefined : of[index]
  } else {
    entry = Object.hasOwn(of, head) ? Reflect.get(of, head) : undefined
  }
  if (entry === undefined) {
    return refuseAll([pair], `found no input at \`${head}\``, 'a path whose first key names an input in `of`')
  }
  if (!Schema.isSchema(entry)) {
    return refuseAll(
      [pair],
      `found an Arbitrary at \`${head}\`, not a Schema`,
      'that input as a Schema so its field can be shared and the changed value checked',
    )
  }
  const rest = segments.slice(1)
  const asts = rest.length === 0 ? [entry.ast] : staticPathsIn(entry.ast, rest)
  if (asts.length === 0) {
    return refuseAll([pair], `found no field at \`${path}\``, 'a field path that exists in the drawn schema')
  }
  return [...new Set(asts)].map(schemaFromAst)
}

const branchesOf = (ast: SchemaAst, seen: ReadonlyArray<SchemaAst> = []): ReadonlyArray<SchemaAst> => {
  if (seen.includes(ast)) return []
  if (ast._tag === 'Suspend') return branchesOf(ast.thunk(), [...seen, ast])
  if (ast._tag === 'Union') return ast.types.flatMap((member) => branchesOf(member, [...seen, ast]))
  return [ast]
}

const literalDomain = (ast: SchemaAst): Option.Option<ReadonlyArray<SharedLiteral>> => {
  switch (ast._tag) {
    case 'Literal':
      return Option.some([ast.literal])
    case 'Enum':
      return Option.some(ast.enums.map(([, value]) => value))
    case 'Boolean':
      return Option.some([false, true])
    case 'Null':
      return Option.some([null])
    case 'Undefined':
    case 'Void':
      return Option.some([])
    default:
      return Option.none()
  }
}

const sameLiteral = (left: SharedLiteral, right: SharedLiteral): boolean => Object.is(left, right)

const hasChecks = (ast: SchemaAst): boolean => ast.checks !== undefined && ast.checks.length > 0

const isStringLike = (tag: string): boolean => tag === 'String' || tag === 'TemplateLiteral'

const broadCompatible = (left: SchemaAst, right: SchemaAst): boolean => {
  if (left._tag === 'Never' || right._tag === 'Never') return false
  if (left._tag === 'Unknown' || left._tag === 'Any' || right._tag === 'Unknown' || right._tag === 'Any') return true
  if (isStringLike(left._tag) || isStringLike(right._tag)) {
    return isStringLike(left._tag) && isStringLike(right._tag)
  }
  const leftSymbol = left._tag === 'Symbol' || left._tag === 'UniqueSymbol'
  const rightSymbol = right._tag === 'Symbol' || right._tag === 'UniqueSymbol'
  if (leftSymbol || rightSymbol) return leftSymbol && rightSymbol
  const leftObject = left._tag === 'Objects' || left._tag === 'Arrays' || left._tag === 'ObjectKeyword'
  if (leftObject) {
    return right._tag === 'Objects' || right._tag === 'Arrays' || right._tag === 'ObjectKeyword' ||
      right._tag === 'Declaration'
  }
  if (left._tag === 'Declaration') {
    return right._tag === 'Declaration' || right._tag === 'Objects' || right._tag === 'ObjectKeyword'
  }
  return left._tag === right._tag
}

const chooseSource = (left: SchemaAst, right: SchemaAst): SchemaAst => {
  if (left._tag === 'Unknown' || left._tag === 'Any') return right
  if (right._tag === 'Unknown' || right._tag === 'Any') return left
  if (left._tag === 'TemplateLiteral' && right._tag === 'String') return left
  if (right._tag === 'TemplateLiteral' && left._tag === 'String') return right
  if (left._tag === 'ObjectKeyword' && (right._tag === 'Objects' || right._tag === 'Arrays')) return right
  if (right._tag === 'ObjectKeyword' && (left._tag === 'Objects' || left._tag === 'Arrays')) return left
  if (hasChecks(left) && !hasChecks(right)) return left
  if (hasChecks(right) && !hasChecks(left)) return right
  return left
}

const intersectBranchPair = (left: SchemaAst, right: SchemaAst): ReadonlyArray<SharedCandidate> => {
  const leftLiterals = literalDomain(left)
  const rightLiterals = literalDomain(right)
  if (Option.isSome(leftLiterals) && Option.isSome(rightLiterals)) {
    const values = leftLiterals.value.filter((value) => rightLiterals.value.some((other) => sameLiteral(value, other)))
    return values.length === 0 ? [] : [{ _tag: 'literals', values }]
  }
  if (Option.isSome(leftLiterals)) {
    const values = leftLiterals.value.filter((value) => predicateOfAst(right)(value))
    return values.length === 0 ? [] : [{ _tag: 'literals', values }]
  }
  if (Option.isSome(rightLiterals)) {
    const values = rightLiterals.value.filter((value) => predicateOfAst(left)(value))
    return values.length === 0 ? [] : [{ _tag: 'literals', values }]
  }
  if (!broadCompatible(left, right)) return []
  return [{ _tag: 'filtered', source: chooseSource(left, right), checks: [left, right] }]
}

const intersectAsts = (left: SchemaAst, right: SchemaAst): ReadonlyArray<SharedCandidate> => {
  const candidates: Array<SharedCandidate> = []
  for (const leftBranch of branchesOf(left)) {
    for (const rightBranch of branchesOf(right)) {
      for (const candidate of intersectBranchPair(leftBranch, rightBranch)) candidates.push(candidate)
    }
  }
  return candidates
}

const literalArbitrary = (values: ReadonlyArray<SharedLiteral>): Arbitrary.Arbitrary<unknown> => {
  const first = values[0]
  if (first === undefined) return Arbitrary.Constant(null)
  if (values.length === 1) return Arbitrary.Constant(first)
  const indexes = values.map((_, index) => index)
  return Arbitrary.flatMap(
    Arbitrary.schema(Schema.Literals(indexes)),
    (index) => Arbitrary.Constant(values.at(index) ?? first),
  )
}

const candidateArbitrary = (candidate: SharedCandidate): Arbitrary.Arbitrary<unknown> => {
  if (candidate._tag === 'literals') return literalArbitrary(candidate.values)
  const source = schemaFromAst(candidate.source)
  return Arbitrary.filter(
    Arbitrary.schema(source),
    (value) => candidate.checks.every((check) => predicateOfAst(check)(value)),
  )
}

const probeArbitrary = (arbitrary: Arbitrary.Arbitrary<unknown>): boolean => {
  const exit = Effect.runSyncExit(
    Arbitrary.sampleEffect(arbitrary, { count: 4, size: 4, seed: 0, maxDiscards: 200 }),
  )
  return Exit.isSuccess(exit) && exit.value.length > 0
}

const sharedArbitraryOf = (
  candidates: ReadonlyArray<SharedCandidate>,
  pair: FieldPair,
): Arbitrary.Arbitrary<unknown> => {
  const first = candidates[0]
  if (first === undefined) {
    return refuseAll(
      [pair],
      'found no shared value between the two schemas',
      'both fields as schemas that accept a common value',
    )
  }
  if (candidates.length === 1) return candidateArbitrary(first)
  const arbitraries = candidates.map(candidateArbitrary)
  const indexes = candidates.map((_, index) => index)
  return Arbitrary.flatMap(
    Arbitrary.schema(Schema.Literals(indexes)),
    (index) => arbitraries.at(index) ?? arbitraries.at(0) ?? candidateArbitrary(first),
  )
}

const sharedArbitraryForPair = (of: Gens, pair: FieldPair): Arbitrary.Arbitrary<unknown> => {
  const leftSchemas = resolveRootSchemas(of, pair, pair[0])
  const rightSchemas = resolveRootSchemas(of, pair, pair[1])
  const candidates: Array<SharedCandidate> = []
  for (const left of leftSchemas) {
    for (const right of rightSchemas) {
      for (const candidate of intersectAsts(left.ast, right.ast)) candidates.push(candidate)
    }
  }
  if (candidates.length === 0) {
    return refuseAll(
      [pair],
      `found schemas \`${describeSchemas(leftSchemas)}\` and \`${
        describeSchemas(rightSchemas)
      }\`, which share no value`,
      'both fields as schemas that accept a common value (for example both `Schema.String`), or remove this pair from matchingFields',
    )
  }
  const shared = sharedArbitraryOf(candidates, pair)
  if (probeArbitrary(shared) === false) {
    return refuseAll(
      [pair],
      `found schemas \`${describeSchemas(leftSchemas)}\` and \`${
        describeSchemas(rightSchemas)
      }\`, which produced no common value`,
      'both fields as schemas whose accepted values overlap, or remove this pair from matchingFields',
    )
  }
  return shared
}

const locateIn = (
  ast: SchemaAst,
  value: unknown,
  segments: ReadonlyArray<string>,
  seen: ReadonlyArray<SchemaAst> = [],
): Located | undefined => {
  if (segments.length === 0) return value === undefined ? undefined : { ast, value }
  if (seen.includes(ast)) return undefined
  const nextSeen = [...seen, ast]
  switch (ast._tag) {
    case 'Suspend':
      return locateIn(ast.thunk(), value, segments, nextSeen)
    case 'Union': {
      for (const member of ast.types) {
        if (value !== undefined && predicateOfAst(member)(value) === false) continue
        const found = locateIn(member, value, segments, nextSeen)
        if (found !== undefined) return found
      }
      return undefined
    }
    case 'Declaration': {
      const inner = ast.typeParameters[0]
      if (inner === undefined) return undefined
      if (isOptionAst(ast)) {
        if (!Option.isSome(value)) return undefined
        return locateIn(inner, value.value, segments, nextSeen)
      }
      return locateIn(inner, value, segments, nextSeen)
    }
    case 'Objects': {
      if (value === null || typeof value !== 'object') return undefined
      const [head, ...rest] = segments
      if (head === undefined) return undefined
      const property = ast.propertySignatures.find((signature) => String(signature.name) === head)
      if (property === undefined) return undefined
      if (!Object.hasOwn(value, property.name)) return undefined
      const child = Reflect.get(value, property.name)
      if (rest.length === 0) return child === undefined ? undefined : { ast: property.type, value: child }
      return locateIn(property.type, child, rest, nextSeen)
    }
    case 'Arrays': {
      if (!Array.isArray(value)) return undefined
      const [head, ...rest] = segments
      if (head === undefined) return undefined
      const index = indexOfSegment(head)
      if (index === undefined) return undefined
      const element = arrayElementAst(ast, index)
      if (element === undefined) return undefined
      const child = value[index]
      if (rest.length === 0) return child === undefined ? undefined : { ast: element, value: child }
      return locateIn(element, child, rest, nextSeen)
    }
    default:
      return undefined
  }
}

const locatePath = (of: Gens, values: unknown, path: string): Located | undefined => {
  if (path.length === 0) return undefined
  const segments = path.split('.')
  const head = segments.at(0)
  if (head === undefined || head.length === 0) return undefined
  let entry: unknown
  let value: unknown
  if (isTupleOf(of)) {
    const index = indexOfSegment(head)
    if (index === undefined || index >= of.length) return undefined
    entry = of[index]
    if (!Array.isArray(values)) return undefined
    value = values[index]
  } else {
    if (values === null || typeof values !== 'object') return undefined
    if (!Object.hasOwn(of, head)) return undefined
    entry = Reflect.get(of, head)
    if (!Object.hasOwn(values, head)) return undefined
    value = Reflect.get(values, head)
  }
  if (!Schema.isSchema(entry)) return undefined
  const rest = segments.slice(1)
  if (rest.length === 0) return value === undefined ? undefined : { ast: entry.ast, value }
  return locateIn(entry.ast, value, rest)
}

const cloneObject = (source: object): object => {
  const copy: object = {}
  Object.setPrototypeOf(copy, Reflect.getPrototypeOf(source))
  return Object.assign(copy, source)
}

const setPath = (node: unknown, segments: ReadonlyArray<string>, replacement: unknown): unknown => {
  if (segments.length === 0) return replacement
  if (Option.isSome(node)) return Option.some(setPath(node.value, segments, replacement))
  if (Option.isNone(node)) return node
  if (node === null || typeof node !== 'object') return node
  const [head, ...rest] = segments
  if (head === undefined) return node
  if (Array.isArray(node)) {
    const index = indexOfSegment(head)
    if (index === undefined || index >= node.length) return node
    const copy = node.slice()
    Reflect.set(copy, index, setPath(node[index], rest, replacement))
    return copy
  }
  const copy = cloneObject(node)
  Reflect.set(copy, head, setPath(Reflect.get(node, head), rest, replacement))
  return copy
}

const patchValues = <G extends Gens>(
  of: G,
  values: Values<G>,
  sharedValues: ReadonlyArray<unknown>,
  pairs: ReadonlyArray<FieldPair>,
): Values<G> => {
  let current: unknown = values
  for (let index = 0; index < pairs.length; index++) {
    const pair = pairs[index]
    if (pair === undefined) continue
    const shared = sharedValues[index]
    const [leftPath, rightPath] = pair
    const left = locatePath(of, current, leftPath)
    const right = locatePath(of, current, rightPath)
    if (left === undefined || right === undefined) continue
    if (predicateOfAst(left.ast)(shared) === false || predicateOfAst(right.ast)(shared) === false) continue
    current = setPath(current, leftPath.split('.'), shared)
    current = setPath(current, rightPath.split('.'), shared)
  }
  return current as Values<G>
}

const valuesSatisfySchemas = (of: Gens, values: unknown): boolean => {
  if (isTupleOf(of)) {
    if (!Array.isArray(values)) return false
    return of.every((input, index) => !Schema.isSchema(input) || predicateOfSchema(input)(values[index]))
  }
  if (values === null || typeof values !== 'object') return false
  return Object.keys(of).every((key) => {
    const input = of[key]
    return input === undefined || !Schema.isSchema(input) || predicateOfSchema(input)(Reflect.get(values, key))
  })
}

const pairedArbitrary = <G extends Gens>(
  of: G,
  base: Arbitrary.Arbitrary<Values<G>>,
  pairs: ReadonlyArray<FieldPair>,
  sharedArbitraries: ReadonlyArray<Arbitrary.Arbitrary<unknown>>,
): Arbitrary.Arbitrary<Values<G>> => {
  const sharedDraws: Arbitrary.Arbitrary<ReadonlyArray<unknown>> = Arbitrary.all(sharedArbitraries)
  const patched = Arbitrary.flatMap(
    sharedDraws,
    (sharedValues) => Arbitrary.map(base, (values) => patchValues(of, values, sharedValues, pairs)),
  )
  return Arbitrary.filter(patched, (values) => valuesSatisfySchemas(of, values))
}

/** @internal */
export const withMatchingFields = <G extends Gens>(
  of: G,
  base: Arbitrary.Arbitrary<Values<G>>,
  matchingFields: ReadonlyArray<FieldPair> | undefined,
): Arbitrary.Arbitrary<Values<G>> => {
  if (matchingFields === undefined || matchingFields.length === 0) return base
  const pairs = matchingFields
  const sharedArbitraries = pairs.map((pair) => sharedArbitraryForPair(of, pair))
  const matched = pairedArbitrary(of, base, pairs, sharedArbitraries)
  if (probeArbitrary(matched) === false) {
    return refuseAll(
      pairs,
      'found no matched draw whose changed value still satisfies its schema',
      'field schemas and checks that allow the named fields to be equal, or remove the conflicting pair from matchingFields',
    )
  }
  // Half the draws stay as drawn; the other half set each pair's fields to one shared value.
  return Arbitrary.flatMap(
    Arbitrary.schema(Schema.Boolean),
    (matchedDraw) => matchedDraw ? matched : base,
  )
}
