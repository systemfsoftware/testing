import { reportCheck } from '@systemfsoftware/differential-spec'
import type { Check, Expect } from '@systemfsoftware/vitest'
import type { Effect } from 'effect'
import { describe, expect, it } from 'tstyche'

type SuccessOf<T> = T extends Effect.Effect<infer A, infer _E, infer _R> ? A : never

declare const testExpect: Expect

describe('reportCheck', () => {
  it('Should_NotNestCheckInsideSuccess_When_ReportCheckReturnsItsEffect', () => {
    const effect = reportCheck({ holds: true, report: '' }, testExpect)
    expect<SuccessOf<typeof effect>>().type.not.toBeAssignableFrom<Check>()
  })
})
