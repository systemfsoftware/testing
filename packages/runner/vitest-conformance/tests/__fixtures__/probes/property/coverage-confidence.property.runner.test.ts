import { it } from '@systemfsoftware/vitest'
import * as Schema from 'effect/Schema'

const Digit = Schema.Int.check(Schema.isBetween({ minimum: 0, maximum: 9 }))

const doubled = (n: number): number => n * 2

it.prop(
  '∀n_NeverReachedInAHundred_⊉Minimum',
  { of: [Digit], subject: doubled, runs: 1000, cover: { impossible: [(n: number) => n > 9, 0.01] } },
  (subject, [n]) => subject(n) === n + n,
)

it.prop(
  '∀n_ReachedOftenEnough_⊇Minimum',
  { of: [Schema.Boolean], subject: Number, runs: 1000, cover: { yes: [(yes: boolean) => yes, 0.4] } },
  (subject, [yes]) => subject(yes) === (yes ? 1 : 0),
)
