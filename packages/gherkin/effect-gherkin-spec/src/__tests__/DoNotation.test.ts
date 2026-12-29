import { it } from '@systemfsoftware/vitest'
import { Effect, Fiber, Layer, Ref, Result } from 'effect'
import { TestClock } from 'effect/testing'
import {
  Gherkin,
  Given,
  makeFeature,
  type StepError,
  Then,
  type VitestTaskContext,
  VitestTaskRef,
  When,
} from '../mod.js'

const Feature = makeFeature({ it })

const convergesOnThirdPoll = (attempt: number) => attempt < 3 ? Effect.fail('not yet healthy') : Effect.void

const stepErrorFacts = (result: Result.Result<object, StepError>) =>
  Result.match(result, {
    onFailure: (error) => ({ _tag: error._tag, keyword: error.keyword, text: error.text, cause: error.cause }),
    onSuccess: () => null,
  })

it('Should_AccumulateBindings_When_GivenAndWhenStepsRun', function*({ expect }) {
  const scope = yield* Gherkin.Do.pipe(
    Given('an initial baseline value')('base', () => Effect.succeed(10)),
    When('a multiplier is applied to the baseline')('derived', (s) => Effect.succeed(s.base * 2)),
  )
  yield* expect({ base: scope.base, derived: scope.derived }).toEqual({ base: 10, derived: 20 })
})

it('Should_ShortCircuitPipeline_When_TheFirstStepFails', function*({ expect }) {
  let downstreamRan = false
  const result = yield* Effect.result(Gherkin.Do.pipe(
    Given('a failing step that encounters an unexpected defect')('fault', () => Effect.fail('unauthorized_access')),
    When('a downstream action is invoked')('unreachable', () =>
      Effect.sync(() => {
        downstreamRan = true
        return 99
      })),
  ))
  yield* expect({ failure: stepErrorFacts(result), downstreamRan }).toEqual({
    failure: {
      _tag: 'StepError',
      keyword: 'given',
      text: 'a failing step that encounters an unexpected defect',
      cause: 'unauthorized_access',
    },
    downstreamRan: false,
  })
})

it('Should_PollOnTheTestClock_When_StepFailsUntilItSucceeds', function*({ expect }) {
  const attempts = yield* Ref.make(0)
  const pipeline = Gherkin.Do.pipe(
    Given('a service deployment')('ready', () => Effect.succeed(true)),
    When.poll('the service converges to healthy', { interval: '10 millis', timeout: '500 millis' })(() =>
      Ref.updateAndGet(attempts, (n) => n + 1).pipe(Effect.flatMap(convergesOnThirdPoll))
    ),
  )
  const fiber = yield* Effect.forkChild(pipeline)
  yield* TestClock.adjust('10 millis')
  yield* TestClock.adjust('10 millis')
  yield* TestClock.adjust('10 millis')
  yield* Fiber.join(fiber)
  yield* expect(yield* Ref.get(attempts)).toBe(3)
})

Feature('DoNotation step lifecycle annotations')
  .withLayer(Layer.empty)
  .body(({ scenario }) => {
    scenario(
      'Annotates each step lifecycle when the pipeline runs',
      Effect.gen(function*() {
        const annotations: Array<{ message: string; type: string | undefined }> = []
        const context: VitestTaskContext = {
          annotate: (message: string, type?: string) => {
            annotations.push({ message, type })
          },
        }
        yield* Gherkin.Do.pipe(
          Given('a validated credential record')('credId', () => Effect.succeed('cred_42')),
          When('the credential is checked')('checked', () => Effect.succeed(true)),
          Then('the credential is valid')((s, expect) =>
            expect({ credId: s.credId, checked: s.checked }).toEqual({
              credId: 'cred_42',
              checked: true,
            })
          ),
          Effect.provideService(VitestTaskRef, context),
        )
        return yield* Gherkin.Do.pipe(
          Given('the annotations the run recorded')('annotations', () => Effect.succeed(annotations)),
          Then('each step annotated its lifecycle notice')((s, expect) =>
            expect({
              count: s.annotations.length,
              kinds: s.annotations.map((annotation) => annotation.type),
              messages: s.annotations.map((annotation) => annotation.message.replace(/\(\d+ms\)/, '(ms)')),
            }).toEqual({
              count: 3,
              kinds: ['notice', 'notice', 'notice'],
              messages: [
                '[GIVEN] a validated credential record - passed (ms)',
                '[WHEN] the credential is checked - passed (ms)',
                '[THEN] the credential is valid - passed (ms)',
              ],
            })
          ),
        )
      }),
    )
  })
