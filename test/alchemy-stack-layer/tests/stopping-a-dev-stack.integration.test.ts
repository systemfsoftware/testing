import { alchemyStack } from '@systemfsoftware/alchemy-stack-layer'
import { Gherkin, Given, it, makeFeature, Then, When } from '@systemfsoftware/effect-gherkin-spec'
import * as State from 'alchemy/State'
import { Effect, Layer, Option } from 'effect'
import * as FetchHttpClient from 'effect/http/FetchHttpClient'
import * as HttpClient from 'effect/http/HttpClient'
import { LOCAL_STACK_NAME, localProbe } from './__fixtures__/local-stack.fixture.js'

const Feature = makeFeature({ it })

const STAGE = 'stopping_a_dev_stack'

const madeStore = State.InMemoryService()

const answerAt = (url: string) =>
  HttpClient.get(url).pipe(
    Effect.flatMap((response) => response.text),
    Effect.option,
    Effect.map(Option.getOrElse(() => 'no answer')),
    Effect.provide(FetchHttpClient.layer),
  )

const ranOnce = (store: State.StateService, teardown: 'destroy' | 'stop') =>
  Effect.gen(function*() {
    const stack = alchemyStack(LOCAL_STACK_NAME, { dev: true, stage: STAGE, teardown, deploy: localProbe(store) })
    const during = yield* stack.pipe(
      Effect.flatMap(({ url }) => Effect.map(answerAt(url), (answer) => ({ url, answer }))),
      Effect.provide(stack.layer),
      Effect.scoped,
    )
    return {
      during: during.answer,
      after: yield* answerAt(during.url),
      recorded: yield* store.list({ stack: LOCAL_STACK_NAME, stage: STAGE }),
    }
  })

Feature('ending a dev stack by stopping it', { timeout: 60_000 })
  .live('a real local Worker answers over HTTP')
  .withLayer(Layer.empty)
  .body(({ scenario }) => {
    scenario(
      'a stopped stack answers no more, and the next run at its stage serves it again and can delete it',
      Gherkin.Do.pipe(
        Given('a record of what is deployed, kept between runs')('store', () => madeStore),
        When('a run told to only stop ends')('stopped', (s) => ranOnce(s.store, 'stop')),
        When('a run told to delete follows at the same stage')('deleted', (s) => ranOnce(s.store, 'destroy')),
        Then('both served the Worker, neither left it running, and only the first left it recorded')((s, expect) =>
          expect({ stopped: s.stopped, deleted: s.deleted }).toEqual({
            stopped: { during: 'served on this machine', after: 'no answer', recorded: ['Probe'] },
            deleted: { during: 'served on this machine', after: 'no answer', recorded: [] },
          })
        ),
      ),
    )
  })
