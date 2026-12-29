import { Context, Effect, Layer } from 'effect'
import { Gherkin, Given, it, makeFeature, Then } from '../mod.js'

const Feature = makeFeature({ it })

class Widget extends Context.Service<Widget, { readonly label: string }>()(
  '@systemfsoftware/effect-gherkin-spec/__tests__/FeatureBuilder.test/Widget',
) {}

const widgetLayer = Layer.succeed(Widget, { label: 'shared' })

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
      'Exposes the scoped token when the scenario uses scope',
      scope.pipe(
        Then('the token is present')((s, expect) => expect(s.token).toBe('scoped')),
      ),
    )
  })
