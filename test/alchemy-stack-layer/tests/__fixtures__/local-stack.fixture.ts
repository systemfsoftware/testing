import * as Cloudflare from '@alchemy.run/cloudflare'
import * as Alchemy from 'alchemy'
import * as State from 'alchemy/State'
import { Effect, Layer } from 'effect'
import { join } from 'node:path'

export const LOCAL_STACK_NAME = 'LocalProbe'

/** One real Worker on the local runtime, with its deployment recorded in the store it is given. */
export const localProbe = (store: State.StateService) =>
  Alchemy.Stack(
    LOCAL_STACK_NAME,
    { providers: Cloudflare.providers(), state: Layer.succeed(State.State, Effect.succeed(store)) },
    Effect.gen(function*() {
      const worker = yield* Cloudflare.Worker('Probe', {
        main: join(import.meta.dirname, 'local-probe-worker.fixture.ts'),
      })
      return { url: worker.url.as<string>() }
    }),
  )
