import { it } from '@systemfsoftware/vitest'
import { ArrayOfInt } from '../../../../probe.schema.js'

const length = (xs: ReadonlyArray<number>): number => xs.length

it.prop(
  '∀xs_CoverageShareNamed_≠Twice',
  {
    of: [ArrayOfInt],
    subject: length,
    runs: 400,
    cover: { singletons: [(values: ReadonlyArray<number>) => values.length === 1, 0.9] },
  },
  (subject, [xs]) => subject(xs) === xs.length,
)
