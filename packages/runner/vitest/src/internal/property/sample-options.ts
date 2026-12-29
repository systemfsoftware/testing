/**
 * @internal Converts a property's effective check options into the options every sample call in the property
 * package shares. `SampleOptions` has its own defaults, so fields shared with `CheckOptions` must be copied.
 */
import type * as Arbitrary from 'effect/Arbitrary'

/**
 * Builds the sample options from a property's effective check options.
 *
 * @internal
 */
export const sampleOptionsOf = (options: Arbitrary.CheckOptions): Arbitrary.SampleOptions => ({
  seed: options.seed,
  size: options.size,
  maxDiscards: options.maxDiscards,
})
