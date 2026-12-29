import {
  Gherkin,
  Given,
  type StepError,
  Then,
  VitestTaskRef,
  type VitestTaskContext,
  When,
} from '../mod.js'
import { it } from '@systemfsoftware/vitest'
import { Effect, Fiber, Ref, Result } from 'effect'
import { TestClock } from 'effect/testing'

const stepErrorFacts = (result: Result.Result<object, StepError>) =>
  Result.match(result, {
    onFailure: (error) => ({ _tag: error._tag, keyword: error.keyword, text: error.text, cause: error.cause }),
    onSuccess: () => null,
  })

it('accumulates bindings across Given and When', function*({ expect }) {
  const scope = yield* Gherkin.Do.pipe(
    Given('an initial baseline value')('base', () => Effect.succeed(10)),
    When('a multiplier is applied to the baseline')('derived', (s) => Effect.succeed(s.base * 2)),
  )
  yield* expect({ base: scope.base, derived: scope.derived }).toEqual({ base: 10, derived: 20 })
})

it('short-circuits a pipeline when the first step fails', function*({ expect }) {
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

it('polls on the test clock until a step succeeds', function*({ expect }) {
  const attempts = yield* Ref.make(0)
  const pipeline = Gherkin.Do.pipe(
    Given('a service deployment')('ready', () => Effect.succeed(true)),
    When.poll('the service converges to healthy', { interval: '10 millis', timeout: '500 millis' })(() =>
      Ref.updateAndGet(attempts, (n) => n + 1).pipe(
        Effect.flatMap((n) => (n < 3 ? Effect.fail('not yet healthy') : Effect.void)),
      )
    ),
  )
  const fiber = yield* Effect.forkChild(pipeline)
  yield* TestClock.adjust('10 millis')
  yield* TestClock.adjust('10 millis')
  yield* TestClock.adjust('10 millis')
  yield* Fiber.join(fiber)
  yield* expect(yield* Ref.get(attempts)).toBe(3)
})

it('annotates each step lifecycle with its keyword and no wall-clock timing', function*({ expect }) {
  const annotations: Array<{ message: string; type: string | undefined }> = []
  const context: VitestTaskContext = {
    annotate: (message: string, type?: string) => {
      annotations.push({ message, type })
    },
  }
  yield* Gherkin.Do.pipe(
    Given('a validated credential record')('credId', () => Effect.succeed('cred_42')),
    When('the credential is checked')('checked', () => Effect.succeed(true)),
    Then('the credential is valid')((s, expect) => expect(s.checked).toBe(true)),
    Effect.provideService(VitestTaskRef, context),
  )
  yield* expect({
    count: annotations.length,
    kinds: annotations.map((annotation) => annotation.type),
    messages: annotations.map((annotation) => annotation.message.replace(/\(\d+ms\)/, '(ms)')),
  }).toEqual({
    count: 3,
    kinds: ['notice', 'notice', 'notice'],
    messages: [
      '[GIVEN] a validated credential record - passed (ms)',
      '[WHEN] the credential is checked - passed (ms)',
      '[THEN] the credential is valid - passed (ms)',
    ],
  })
})
