import { propertyOnly } from '@systemfsoftware/testing-brand'
import * as Effect from 'effect/Effect'
import * as Schema from 'effect/Schema'
import { describe, expect, it } from 'tstyche'
import * as Fork from '../src/mod'

type Double = (value: number) => number

const double = propertyOnly((value: number) => value * 2)

describe('a function only a property may call', () => {
  it('is a subject every property lane opens', () => {
    Fork.it.prop('doubles', { of: [Schema.Int], subject: double }, (run, [value]) => {
      expect(run).type.toBe<Double>()
      return run(value) === value + value
    })
    Fork.it.effect.prop('doubles in an Effect', { of: [Schema.Int], subject: double }, (run, [value]) => {
      expect(run).type.toBe<Double>()
      return Effect.succeed(run(value) === value + value)
    })
    expect(Fork.it.law.model).type.toBeCallableWith(
      'doubles like a sum',
      { of: [Schema.Int], subject: double },
      (value: number) => value + value,
    )
  })

  it('leaves an ordinary subject as it is', () => {
    Fork.it.prop('counts', { of: [Schema.String], subject: (text: string) => text.length }, (count, [text]) => {
      expect(count).type.toBe<(text: string) => number>()
      return count(text) === text.length
    })
  })
})
