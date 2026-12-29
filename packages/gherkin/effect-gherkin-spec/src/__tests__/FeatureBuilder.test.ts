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
      'Should_ExposeSharedService_When_ScenarioIsBuiltWithSharedLayer',
      Gherkin.Do.pipe(
        Given('the widget is in the environment')('label', () => Widget.pipe(Effect.map((w) => w.label))),
        Then('the label is the shared one')((s, expect) => expect(s.label).toBe('shared')),
      ),
    )

    scenario(
      'Should_ExposeScopedToken_When_ScenarioUsesScope',
      scope.pipe(
        Then('the token is present')((s, expect) => expect(s.token).toBe('scoped')),
      ),
    )
  })
