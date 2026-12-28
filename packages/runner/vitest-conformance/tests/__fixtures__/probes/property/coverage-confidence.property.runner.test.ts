import { it } from '@systemfsoftware/vitest'
import * as Schema from 'effect/Schema'

const length = (xs: ReadonlyArray<number>): number => xs.length

it.prop(
  '∀xs_ClassNeverReached_⊥Minimum',
  { of: [Schema.Array(Schema.Int)], subject: length, runs: 1000, cover: { never: [() => false, 0.01] } },
  (subject, [xs]) => subject(xs) === xs.length,
)

it.prop(
  '∀xs_ClassReachedOftenEnough_⊇Minimum',
  {
    of: [Schema.Array(Schema.Int)],
    subject: length,
    runs: 1000,
    cover: { filled: [(xs: ReadonlyArray<number>) => xs.length > 0, 0.2] },
  },
  (subject, [xs]) => subject(xs) === xs.length,
)
