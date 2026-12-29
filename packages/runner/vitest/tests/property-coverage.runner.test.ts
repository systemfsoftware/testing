/**
 * Coverage diagnostics: the coverage judge's extra draws keep the property's generation size, and a positive
 * minimum the judge can never fail is refused when the property is registered.
 */
import { it } from '@systemfsoftware/vitest'
import { type FailureRecord, recordOfProperty } from '@systemfsoftware/vitest/failure'
import { Effect } from 'effect'
import { LargeArray } from './__fixtures__/property-coverage.schema.js'

const recordTextOf = (record: FailureRecord | undefined): string => {
  if (record === undefined) return ''
  return record.record
}

const recordNameOf = (record: FailureRecord | undefined): string | undefined => {
  if (record === undefined) return undefined
  return record.name
}

const impossibleCoverSummary = (record: FailureRecord | undefined) => {
  const text = recordTextOf(record)
  return {
    name: recordNameOf(record),
    namesLabel: text.includes('rare'),
    namesMinimum: text.includes('0.0003'),
    namesSmallest: text.includes('smallest minimum that can fail'),
    saysMustBeAbove: text.includes('must be above'),
    saysRaise: text.includes('raise the minimum'),
    saysCommon: text.includes('make the case more common in the schema'),
    saysRemove: text.includes('remove the label'),
  }
}

const lengthSubject = (values: ReadonlyArray<number>): number => values.length

const lengthHolds = (subject: typeof lengthSubject, values: readonly [ReadonlyArray<number>]): boolean =>
  subject(values[0]) === values[0].length

const largeArray = (values: ReadonlyArray<number>): boolean => values.length > 10

const alwaysCovered = (): boolean => true

it('Should_KeepThePropertySize_When_CoverageTopsUpDraws', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀values_SizeKeptInTopUp_⊆Array',
      spec: {
        of: [LargeArray] as const,
        subject: lengthSubject,
        runs: 1,
        arbitrary: { size: 40, seed: 1 },
        cover: { large: [largeArray, 0.2] },
      },
      holds: lengthHolds,
    })
  )
  yield* expect(record).toEqual(undefined)
})

it('Should_RefuseAnImpossibleCoverMinimum_When_CoverageMinimumIsTooLow', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀values_ImpossibleCover_⊥',
      spec: {
        of: [LargeArray] as const,
        subject: lengthSubject,
        runs: 1,
        cover: { rare: [largeArray, 0.0003] },
      },
      holds: lengthHolds,
    })
  )
  yield* expect(impossibleCoverSummary(record)).toEqual({
    name: 'InvalidCoverageMinimum',
    namesLabel: true,
    namesMinimum: true,
    namesSmallest: true,
    saysMustBeAbove: true,
    saysRaise: true,
    saysCommon: true,
    saysRemove: true,
  })
})

it('Should_KeepCoverMinimumJustAboveTheBound_When_CoverageMinimumCanFail', function*({ expect }) {
  const record = yield* Effect.promise(() =>
    recordOfProperty({
      name: '∀values_FailableCover_=True',
      spec: {
        of: [LargeArray] as const,
        subject: lengthSubject,
        runs: 10,
        cover: { always: [alwaysCovered, 0.0004] },
      },
      holds: lengthHolds,
    })
  )
  yield* expect(record).toEqual(undefined)
})
