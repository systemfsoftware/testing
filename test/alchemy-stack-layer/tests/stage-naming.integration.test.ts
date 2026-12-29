import { alchemyStack } from '@systemfsoftware/alchemy-stack-layer'
import { Gherkin, Given, it, makeFeature, Then, When } from '@systemfsoftware/effect-gherkin-spec'
import * as Provider from 'alchemy/Provider'
import { Resource } from 'alchemy/Resource'
import { Stack } from 'alchemy/Stack'
import { Stage } from 'alchemy/Stage'
import * as State from 'alchemy/State'
import { Context, Effect, Exit, Layer } from 'effect'

interface StageProbe
  extends Resource<'StageNaming.Probe', { readonly label: string }, { readonly label: string; readonly stage: string }>
{}

const Probe = Resource<StageProbe>('StageNaming.Probe')

const probeStack = (expectedStage: string) =>
  Stack(
    'Named',
    {
      providers: Provider.succeed(Probe, {
        list: () => Effect.succeed([]),
        diff: () => Effect.undefined,
        reconcile: ({ news }) =>
          Effect.gen(function*() {
            const stage = yield* Stage
            if (stage !== expectedStage) return yield* Effect.die(`unexpected create stage: ${stage}`)
            return { label: news.label, stage }
          }),
        delete: () =>
          Effect.gen(function*() {
            const stage = yield* Stage
            if (stage !== expectedStage) return yield* Effect.die(`unexpected delete stage: ${stage}`)
          }),
      }),
      state: State.inMemoryState(),
    },
    Effect.map(Probe('Named-probe', { label: 'Named' }), (probe) => ({
      label: probe.label,
      stage: probe.stage,
    })),
  )

const released = (expectedStage: string) => {
  const stack = alchemyStack('Named', {
    dev: true,
    stage: 'naming_given',
    deploy: probeStack(expectedStage),
  })
  return Effect.exit(
    Effect.scoped(
      Effect.gen(function*() {
        const context = yield* Layer.build(stack.layer)
        return Context.get(context, stack)
      }),
    ),
  )
}

const stageOf = (
  exit: Exit.Exit<{ readonly label: string; readonly stage: string }, unknown>,
): string | undefined =>
  Exit.match(exit, {
    onFailure: () => undefined,
    onSuccess: (value) => value.stage,
  })

const Feature = makeFeature({ it })

Feature('naming the stage a stack deploys under')
  .live("deploys run on the engine's own fibers and the real clock")
  .withLayer(Layer.empty)
  .body(({ scenario }) => {
    scenario(
      'a configured stage is used as given',
      Gherkin.Do.pipe(
        Given('a configured stage')('stage', () => Effect.succeed('naming_given')),
        When('a stack configured with that stage is deployed and released')('exit', (s) => released(s.stage)),
        Then('the provider saw that stage on create and on delete')((s, expect) =>
          expect({ succeeded: Exit.isSuccess(s.exit), stage: stageOf(s.exit) }).toEqual({
            succeeded: true,
            stage: 'naming_given',
          })
        ),
      ),
    )
  })
