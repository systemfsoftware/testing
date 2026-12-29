import { it } from '@systemfsoftware/vitest'
import * as Effect from 'effect/Effect'
import { ArrayOfInt } from '../../../../probe.schema.js'

const subject = (xs: ReadonlyArray<number>): ReadonlyArray<number> => [...xs].sort((a, b) => a - b)
const buggy = (xs: ReadonlyArray<number>): ReadonlyArray<number> => [...new Set(xs)].sort((a, b) => a - b)
const oracle = (xs: ReadonlyArray<number>): ReadonlyArray<number> => {
  const out: Array<number> = []
  for (const x of xs) {
    const at = out.findIndex((y) => y > x)
    if (at === -1) out.push(x)
    else out.splice(at, 0, x)
  }
  return out
}
const isSorted = (xs: ReadonlyArray<number>): boolean => xs.every((x, i) => i === 0 || (xs[i - 1] ?? x) <= x)
const INVALID_RUNS = 0

it.prop(
  '∀xs_KeepsEveryElement_⊆Input',
  { of: [ArrayOfInt], subject },
  (s, [xs]) => isSorted(s(xs)),
)

it.prop(
  '∀xs_BuggySortIsStable_⊆Input',
  { of: [ArrayOfInt], subject: buggy },
  (s, [xs]) => isSorted(s(xs)),
)

it.law.model('sort agrees with insertion sort', { of: [ArrayOfInt], subject }, oracle)

it.law.idempotent('sorting twice changes nothing', { of: [ArrayOfInt], subject, runs: 50 })

it.prop(
  '∀xs_InvalidBudget_⊥Accepted',
  {
    of: [ArrayOfInt],
    subject,
    // @ts-expect-error the run time, not the compiler, is what must refuse a non-positive `runs`
    runs: INVALID_RUNS,
  },
  (s, [xs]) => isSorted(s(xs)) && s(xs).length === xs.length,
)

it.prop('∀xs_NonBooleanVerdict_⊥Accepted', { of: [ArrayOfInt], subject }, (s, [xs]) =>
  // @ts-expect-error the run time, not the compiler, is what must refuse an Effect verdict on the sync lane
  Effect.succeed(isSorted(s(xs)) && s(xs).length === xs.length))

it.prop(
  '∀xs_SingletonCoverage_⊇Minimum',
  {
    of: [ArrayOfInt],
    subject,
    cover: { singletons: [(values: ReadonlyArray<number>) => values.length === 1, 0.9] },
  },
  (s, [xs]) => isSorted(s(xs)),
)
