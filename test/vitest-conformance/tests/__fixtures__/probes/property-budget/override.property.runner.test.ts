import { it } from '@systemfsoftware/vitest'
import * as Schema from 'effect/Schema'
import { IntFromTen } from '../../../../probe.schema.js'

const increment = (n: number): number => n + 1
const keepSmall = (n: number): number => Math.min(n, 10)

const SMALLEST_COUNTEREXAMPLE = 10
const EXPLICIT_RUNS = 3

it.prop(
  '∀n_RunTheExplicitBudget_=Given',
  {
    of: [Schema.Int],
    subject: increment,
    runs: EXPLICIT_RUNS,
    cover: { never: [() => false, 1] },
  },
  (subject, [n]) => subject(n) === n + 1,
)

it.prop(
  '∀n_KeepsLargeValues_⊥Small',
  {
    of: [IntFromTen],
    subject: keepSmall,
  },
  (subject, [n]) => subject(n) < SMALLEST_COUNTEREXAMPLE,
)
