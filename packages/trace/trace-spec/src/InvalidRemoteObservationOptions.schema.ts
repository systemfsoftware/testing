import { Schema } from 'effect'

/** The remote observation cadence was constructed with a non-positive duration. */
export class InvalidRemoteObservationOptions
  extends Schema.TaggedError<InvalidRemoteObservationOptions, { readonly brand: unique symbol }>()(
    'InvalidRemoteObservationOptions',
    { detail: Schema.String },
  )
{
  override get message(): string {
    return this.detail
  }
}
