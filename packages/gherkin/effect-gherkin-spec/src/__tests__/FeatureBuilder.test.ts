import { Clock, Context, Effect, Layer } from 'effect'
import { Gherkin, Given, it, makeFeature, Then } from '../mod.js'

const Feature = makeFeature({ it })

class Widget extends Context.Service<Widget, { readonly label: string }>()(
  '@systemfsoftware/effect-gherkin-spec/__tests__/FeatureBuilder.test/Widget',
) {}

const widgetLayer = Layer.succeed(Widget, { label: 'shared' })
const runs = { ordinary: 0 }

Feature('Feature builder — live clock with a shared layer')
  .withLayer(widgetLayer)
  .withScope({ token: Effect.succeed('scoped') })
  .live('the wall clock behind this suite reads wall time')
  .body(({ scenario, scope }) => {
    scenario(
      'Exposes the shared service when the scenario is built with a shared layer',
      Gherkin.Do.pipe(
        Given('the widget is in the environment')('label', () => Widget.pipe(Effect.map((w) => w.label))),
        Then('the label is the shared one')((s, expect) => expect(s.label).toBe('shared')),
      ),
    )

    scenario(
      'Reads the wall clock later than 2020-01-01 when the feature is live',
      Gherkin.Do.pipe(
        Given('the current wall-clock time')('now', () => Clock.currentTimeMillis),
        Then('the time is later than 2020-01-01')((s, expect) => expect(s.now).toBeGreaterThan(Date.UTC(2020, 0, 1))),
      ),
    )

    scenario(
      'Exposes the scoped token when the scenario uses scope',
      scope.pipe(
        Then('the token is present')((s, expect) => expect(s.token).toBe('scoped')),
      ),
    )

    scenario(
      'A scenario over an ordinary layer runs twice',
      Gherkin.Do.pipe(
        Given('the scenario counts its runs')('runs', () =>
          Effect.sync(() => {
            runs.ordinary += 1
            return runs.ordinary
          })),
        Then('the scenario has run')((s, expect) => expect(s.runs).toBeGreaterThan(0)),
      ),
    )
  })

it('Should_RunTheOrdinaryLayerScenarioTwice_When_TheLayerIsNotFileShared', function*({ expect }) {
  yield* expect(runs.ordinary).toBe(2)
})
