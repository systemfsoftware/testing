/**
 * A brand a library puts on a function that only a property may test.
 *
 * Every key here is a fixed string, so two installed copies of this package describe the same types.
 */
import * as Predicate from 'effect/Predicate'

/**
 * The key a property-only value keeps its function under.
 *
 * @since 1.0.0
 */
export const PropertyOnlyTypeId = '~@systemfsoftware/testing-brand/PropertyOnly'

/**
 * What opens a {@link PropertyOnly} value. Its one field is `never`, so no expression has this type and no test can
 * write one. Only the property lane of a test runner, and the library that made the value, hand one over.
 *
 * @since 1.0.0
 */
export interface PropertyProof {
  readonly '~@systemfsoftware/testing-brand/PropertyProof': never
}

/**
 * A function that only a property may call. It is not callable: a property names it as its subject, and the property
 * lane opens it with a {@link PropertyProof}.
 *
 * @since 1.0.0
 */
export interface PropertyOnly<Run> {
  readonly [PropertyOnlyTypeId]: (proof: PropertyProof) => Run
}

/**
 * Closes a function so that only a property may call it. Opening it always gives back this same function.
 *
 * @since 1.0.0
 */
export const propertyOnly = <Run>(run: Run): PropertyOnly<Run> => ({ [PropertyOnlyTypeId]: () => run })

/**
 * Whether a value is closed by {@link propertyOnly}.
 *
 * @since 1.0.0
 */
export const isPropertyOnly = <Value, Run>(value: Value | PropertyOnly<Run>): value is PropertyOnly<Run> =>
  Predicate.hasProperty(value, PropertyOnlyTypeId)
