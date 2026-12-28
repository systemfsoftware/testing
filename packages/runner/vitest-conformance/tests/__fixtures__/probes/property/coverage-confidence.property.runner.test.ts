import { it } from '@systemfsoftware/vitest'
import * as Schema from 'effect/Schema'

it.prop(
  '∀b_ClassNeverReached_⊥Minimum',
  { of: [Schema.Boolean], subject: Number, runs: 1000, cover: { never: [() => false, 0.01] } },
  (subject, [yes]) => subject(yes) === (yes ? 1 : 0),
)

it.prop(
  '∀b_ClassReachedOftenEnough_⊇Minimum',
  { of: [Schema.Boolean], subject: Number, runs: 1000, cover: { yes: [(yes: boolean) => yes, 0.4] } },
  (subject, [yes]) => subject(yes) === (yes ? 1 : 0),
)
