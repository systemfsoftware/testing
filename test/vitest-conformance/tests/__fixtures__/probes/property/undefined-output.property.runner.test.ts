import { it } from '@systemfsoftware/vitest'
import * as Schema from 'effect/Schema'

const coldAtZero = (x: number): number | undefined => x === 0 ? undefined : 2
const expectedAt = (x: number): number | undefined => x === 0 ? undefined : 2

it.prop(
  '∀x_UndefinedFirstOutput_≠Impostor',
  { of: [Schema.Int], subject: coldAtZero },
  (subject, [x]) => subject(x) === expectedAt(x) && subject(1) === 2,
)
