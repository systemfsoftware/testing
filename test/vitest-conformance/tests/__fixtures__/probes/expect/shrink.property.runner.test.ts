import { it } from '@systemfsoftware/vitest'
import { IntUpToThousand } from '../../../../probe.schema.js'

const isSmall = (n: number): boolean => n < 100

it.prop(
  '∀n_ShrinkToTheBoundary_=Boundary',
  { of: [IntUpToThousand], subject: isSmall },
  (subject, [n]) => subject(n),
)
