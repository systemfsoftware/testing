import { propertyOnly } from '@systemfsoftware/testing-brand'
import { it } from '@systemfsoftware/vitest'
import { Schema } from 'effect'

const double = propertyOnly((value: number): number => value * 2)

it.prop(
  '∀n_ClosedSubject_≡OpenedForTheProperty',
  { of: [Schema.Int], subject: double },
  (run, [value]) => run(value) === value + value,
)

// Holds for a constant impostor too, so the file passes only when both properties are judged as one subject.
it.prop(
  '∀n_ClosedSubject_∈Integers',
  { of: [Schema.Int], subject: double },
  (run, [value]) => Number.isInteger(run(value)),
)

it.law.model(
  'Should_AgreeWithTheSum_When_ALawOpensTheSubject',
  { of: [Schema.Int], subject: double },
  (value) => value + value,
)
