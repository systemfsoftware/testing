import { it } from '@systemfsoftware/vitest'
import { Zero } from '../../../../probe.schema.js'

const coldAtZero = (x: number): number | undefined => x === 0 ? undefined : 2

it.prop(
  '∀x_UndefinedFirstOutput_≠Impostor',
  { of: [Zero], subject: coldAtZero },
  (subject, [x]) => (subject(x) === undefined || subject(x) === 2) && subject(1) === 2,
)
