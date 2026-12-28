import { describe, expect, it } from 'tstyche'
import { type PropertyOnly, propertyOnly, PropertyOnlyTypeId, type PropertyProof } from '../src/mod'

type Double = (value: number) => number

const double: Double = (value) => value * 2
const closed = propertyOnly(double)

describe('a property-only function', () => {
  it('is not callable', () => {
    expect(closed).type.toBe<PropertyOnly<Double>>()
    expect(closed).type.not.toBeAssignableTo<Double>()
  })

  it('is opened by nothing a test can write', () => {
    expect(closed[PropertyOnlyTypeId]).type.not.toBeCallableWith()
    expect(closed[PropertyOnlyTypeId]).type.not.toBeCallableWith({})
    expect<{ readonly '~@systemfsoftware/testing-brand/PropertyProof': true }>().type.not.toBeAssignableTo<
      PropertyProof
    >()
  })
})
