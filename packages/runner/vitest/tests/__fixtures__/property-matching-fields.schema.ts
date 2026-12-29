import * as Schema from 'effect/Schema'

export const Access = Schema.Struct({
  presented: Schema.String,
  stored: Schema.String,
})

export type Access = typeof Access.Type

const Three = Schema.Literals(['alpha', 'beta', 'gamma'])

export const DomainPair = Schema.Struct({ left: Three, right: Three })

export type DomainPair = typeof DomainPair.Type

export const Nested = Schema.Struct({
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

export type NestedCommand = typeof Nested.Type

export const Bounds = Schema.Struct({
  startedAt: Schema.Int,
  settledAt: Schema.Int,
})

export type Bounds = typeof Bounds.Type

export const Disjoint = Schema.Struct({
  left: Schema.String.check(Schema.isPattern(/^a+$/u)),
  right: Schema.String.check(Schema.isPattern(/^b+$/u)),
})

export type Disjoint = typeof Disjoint.Type

const RareWidth = 600
const RareLeftValues = Array.from({ length: RareWidth }, (_, index) => index)
const RareRightValues = Array.from({ length: RareWidth }, (_, index) => index + RareWidth - 1)

export const RareOverlap = Schema.Struct({
  left: Schema.Literals(RareLeftValues),
  right: Schema.Literals(RareRightValues),
})

export type RareOverlap = typeof RareOverlap.Type

const Token = Schema.Struct({ value: Schema.String })

export const Triple = Schema.Struct({
  first: Token,
  shared: Token,
  last: Token,
})

export type Triple = typeof Triple.Type

export class AccessCommand extends Schema.Class<AccessCommand, { readonly brand: unique symbol }>('AccessCommand')({
  presented: Schema.String,
  stored: Schema.String,
}) {}
