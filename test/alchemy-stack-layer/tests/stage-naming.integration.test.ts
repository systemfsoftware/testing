/**
 * Restored from the library's suite. This drives the real `alchemyStack` engine against the offline
 * `probeStack` stand-in peer used across this package. Alchemy's `Stage` service supplies the stage to
 * the provider on create and delete; the assertions read the stage that the provider observed.
 */
import { alchemyStack } from '@systemfsoftware/alchemy-stack-layer'
import { Gherkin, Given, it, makeFeature, Then, When } from '@systemfsoftware/effect-gherkin-spec'
import { Layer } from 'effect'
import * as Digest from 'effect/crypto/Digest'
import { probeStack } from './__fixtures__/probe-stack.fixture.js'
import { freshLedger, outcomeOf, releasedExit } from './__fixtures__/stack-outcome.fixture.js'

const Feature = makeFeature({ it })

Feature('naming the stage a stack deploys under')
  .live("deploys run on the engine's own fibers and the real clock")
  .withLayer(Layer.empty)
  .withScenarioLayer(Digest.layerWebCrypto)
  .body(({ scenario }) => {
    scenario(
      'a configured stage is used as given',
      Gherkin.Do.pipe(
        Given('a ledger')('ledger', () => freshLedger()),
        When('a stack configured with a stage is deployed and released')('exit', (s) =>
          releasedExit(
            alchemyStack('Named', {
              stage: 'naming_given',
              deploy: probeStack({ ledger: s.ledger, stackName: 'Named' }),
            }).layer,
          )),
        Then('the provider saw that stage on create and on delete')((s, expect) =>
          expect({ outcome: outcomeOf(s.exit), stages: s.ledger.entries.map((entry) => entry.stage) }).toEqual({
            outcome: { tag: 'success' },
            stages: ['naming_given', 'naming_given'],
          })
        ),
      ),
    )
  })
