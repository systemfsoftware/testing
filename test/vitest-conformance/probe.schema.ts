import * as Schema from 'effect/Schema'

export const ArrayOfInt = Schema.Array(Schema.Int)
export const IntFromTen = Schema.Int.check(
  Schema.isBetween({ minimum: 10, maximum: Number.MAX_SAFE_INTEGER }),
)
export const IntUpToThousand = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 1_000 }))
export const Zero = Schema.Literal(0)
