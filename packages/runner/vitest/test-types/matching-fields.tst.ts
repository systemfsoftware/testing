import * as Effect from 'effect/Effect'
import * as Schema from 'effect/Schema'
import { describe, expect, it } from 'tstyche'
import * as Fork from '../src/mod'

const prop = Fork.it.prop
const effectProp = Fork.it.effect.prop
const law = Fork.it.law

const Access = Schema.Struct({
  presented: Schema.String,
  stored: Schema.String,
})

type Access = typeof Access.Type

const grantsOnlyWhenEqual = (command: Access): boolean => command.presented === command.stored
const accessHolds = (
  subject: typeof grantsOnlyWhenEqual,
  values: { readonly command: Access },
): boolean => subject(values.command)

const Mixed = Schema.Struct({
  label: Schema.String,
  count: Schema.Int,
})

type Mixed = typeof Mixed.Type

const mixedSubject = (command: Mixed): boolean => command.label === String(command.count)
const mixedHolds = (
  subject: typeof mixedSubject,
  values: { readonly command: Mixed },
): boolean => subject(values.command)

const Nested = Schema.Struct({
  nullable: Schema.NullOr(Schema.Struct({ key: Schema.String })),
  option: Schema.Option(Schema.Struct({ key: Schema.String })),
  union: Schema.Union([
    Schema.Struct({ key: Schema.String }),
    Schema.Struct({ other: Schema.String }),
  ]),
})

const nestedSpec = {
  of: {
    command: Nested,
    target: Schema.String,
  },
  subject: (): boolean => true,
  matchingFields: [
    ['command.nullable.key', 'target'],
    ['command.option.key', 'target'],
    ['command.union.key', 'target'],
  ],
} as const

describe('matching field paths', () => {
  it('accepts a pair of paths on the sync, effect and law surfaces', () => {
    expect(prop).type.toBeCallableWith(
      'grants only on equal fields',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [['command.presented', 'command.stored']],
      },
      accessHolds,
    )
    expect(prop).type.toBeCallableWith(
      'grants only on equal fields from a tuple',
      {
        of: [Access],
        subject: grantsOnlyWhenEqual,
        matchingFields: [['0.presented', '0.stored']],
      },
      (subject: typeof grantsOnlyWhenEqual, values: readonly [Access]) => subject(values[0]),
    )
    expect(effectProp).type.toBeCallableWith(
      'grants only on equal fields',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [['command.presented', 'command.stored']],
      },
      (subject: typeof grantsOnlyWhenEqual, values: { readonly command: Access }) =>
        Effect.succeed(subject(values.command)),
    )
    expect(law.model).type.toBeCallableWith(
      'grants only on equal fields',
      { of: [Access], subject: grantsOnlyWhenEqual, matchingFields: [['0.presented', '0.stored']] },
      grantsOnlyWhenEqual,
    )
  })

  it('accepts a path through a nullable field, an option or a union member', () => {
    expect(prop).type.toBeCallableWith('matches nested fields', nestedSpec, () => true)
  })

  it('refuses a path that names no field', () => {
    expect(prop).type.not.toBeCallableWith(
      'names a missing field',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [['command.missing', 'command.stored']],
      },
      accessHolds,
    )
  })

  it('refuses two fields whose types share no value', () => {
    expect(prop).type.not.toBeCallableWith(
      'names incompatible fields',
      {
        of: { command: Mixed },
        subject: mixedSubject,
        matchingFields: [['command.label', 'command.count']],
      },
      mixedHolds,
    )
  })

  it('refuses values, callbacks and extra options in place of paths', () => {
    expect(prop).type.not.toBeCallableWith(
      'names schemas instead of paths',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [[Schema.String, Schema.String]],
      },
      accessHolds,
    )
    expect(prop).type.not.toBeCallableWith(
      'names a callback instead of paths',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [() => 'command.presented'],
      },
      accessHolds,
    )
    expect(prop).type.not.toBeCallableWith(
      'passes a pool of values',
      {
        of: { command: Access },
        subject: grantsOnlyWhenEqual,
        matchingFields: [['command.presented', 'command.stored']],
        values: ['alpha', 'beta'],
      },
      accessHolds,
    )
  })
})
