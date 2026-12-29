/**
 * The fork's own suite. It is the package whose runner every other package's
 * tests exercise, so its concurrency sites (the `Effect.scoped` in each lane)
 * run only here and only when this file drives them: `layer`, a shared
 * `layer`, `it`, `it.live`, and `flakyTest`.
 *
 * The fork declares the `vitest-runner` role in its lint config, so this is a
 * runner-lane suite rather than a consumer lane: a Gherkin-driven test here
 * would need the Gherkin harness, which depends on this package. The fork does
 * not load its own guard either — nothing here wraps chai — so these lanes are
 * held to the surface by what each body yields.
 */
import { flakyTest, it } from '@systemfsoftware/vitest'
import { Effect, Ref } from 'effect'

it('Should_RetryUntilItStopsFailing_When_TheProgramIsFlaky', function*({ expect }) {
  const attempts = yield* Ref.make(0)
  const flaky = Ref.updateAndGet(attempts, (value) => value + 1).pipe(
    Effect.filterOrFail((attempt) => attempt >= 2, () => 'not yet' as const),
    Effect.asVoid,
  )
  yield* flakyTest(flaky)
  yield* expect(yield* Ref.get(attempts)).toEqual(2)
})
