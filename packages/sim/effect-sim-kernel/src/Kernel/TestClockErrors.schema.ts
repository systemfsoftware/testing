import { Schema } from 'effect'

/** The kernel test clock was requested outside a kernel run. */
export class TestClockOutsideKernel
  extends Schema.TaggedError<TestClockOutsideKernel, { readonly brand: unique symbol }>()(
    'TestClockOutsideKernel',
    {},
  )
{
  override get message(): string {
    return 'effect-sim-kernel: the kernel test clock is only available inside a kernel run'
  }
}

/** A test clock move was given an input that is not a valid Effect Duration. */
export class InvalidTestClockDuration
  extends Schema.TaggedError<InvalidTestClockDuration, { readonly brand: unique symbol }>()(
    'InvalidTestClockDuration',
    { input: Schema.String },
  )
{
  override get message(): string {
    return `effect-sim-kernel: the test clock duration is not a valid duration: ${this.input}`
  }
}
