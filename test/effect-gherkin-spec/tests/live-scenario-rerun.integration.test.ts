import * as NodeFileSystem from '@effect/platform-node/NodeFileSystem'
import * as NodePath from '@effect/platform-node/NodePath'
import { it, makeFeature } from '@systemfsoftware/effect-gherkin-spec'
import { Gherkin, Given, sharedLayer, Then } from '@systemfsoftware/effect-gherkin-spec'
import { Context, Effect, FileSystem, Layer, Path, PlatformError } from 'effect'

const Feature = makeFeature({ it })

class Approvals extends Context.Service<
  Approvals,
  {
    readonly record: (approval: string) => Effect.Effect<ReadonlyArray<string>, PlatformError.PlatformError>
  }
>()('@systemfsoftware/effect-gherkin-spec-tests/tests/live-scenario-rerun.integration.test/Approvals') {}

const linesOf = (text: string): ReadonlyArray<string> => text.length === 0 ? [] : text.replace(/\n$/u, '').split('\n')
const approvalsFile = { path: '' }
const chainFile = { path: '' }

const recordApproval = (
  fs: FileSystem.FileSystem,
  file: string,
  approval: string,
): Effect.Effect<ReadonlyArray<string>, PlatformError.PlatformError> =>
  Effect.gen(function*() {
    const held = yield* Effect.map(fs.readFileString(file), linesOf)
    const next = [...held, approval]
    yield* fs.writeFileString(file, `${next.join('\n')}\n`)
    return next
  })

const approvalsLayerFor = (cell: { path: string }) =>
  Layer.provide(
    Layer.effect(
      Approvals,
      Effect.gen(function*() {
        const fs = yield* FileSystem.FileSystem
        const path = yield* Path.Path
        const directory = yield* fs.makeTempDirectoryScoped()
        const file = path.join(directory, 'approvals.txt')
        cell.path = file
        yield* fs.writeFileString(file, '')
        return Approvals.of({ record: (approval) => recordApproval(fs, file, approval) })
      }),
    ),
    Layer.merge(NodeFileSystem.layer, NodePath.layer),
  )

const approvalsLayer = approvalsLayerFor(approvalsFile)
const chainApprovalsLayer = approvalsLayerFor(chainFile)

const recorded = (approval: string) => Approvals.pipe(Effect.flatMap((approvals) => approvals.record(approval)))

const runs = { shared: 0 }

Feature('A live scenario names what its second run does')
  .withLayer(sharedLayer(approvalsLayer))
  .withLayer(Layer.empty)
  .live('a person approves the first run in a browser')
  .body(({ scenario }) => {
    scenario(
      'The second run of a scenario that waits on a person runs its rerun pipeline instead',
      {
        live: 'a person approves the first run in a browser',
        rerun: Gherkin.Do.pipe(
          Given('the second run records an approval from the stand-in')('approvals', () => recorded('stand-in')),
          Then('the person approved once and the stand-in once')(({ approvals }, expect) =>
            expect(approvals).toEqual(['person', 'stand-in'])
          ),
        ),
      },
      Gherkin.Do.pipe(
        Given('the first run records the person’s approval')('approvals', () => recorded('person')),
        Then('the person approved once')(({ approvals }, expect) => expect(approvals).toEqual(['person'])),
      ),
    )

    scenario(
      'A scenario over a shared layer runs once',
      Gherkin.Do.pipe(
        Given('the scenario counts its runs')('runs', () =>
          Effect.sync(() => {
            runs.shared += 1
            return runs.shared
          })),
        Then('the scenario ran once')((s, expect) => expect(s.runs).toBe(1)),
      ),
    )
  })

const ordinaryFirst = Feature('A shared layer after an ordinary layer')
  .withLayer(Layer.empty)
  .withLayer(sharedLayer(chainApprovalsLayer))
  .live('the scenario records one approval in a real temporary file')

ordinaryFirst.body(({ scenario }) => {
  scenario(
    'A scenario with an ordinary layer before a shared layer runs once',
    Gherkin.Do.pipe(
      Given('the scenario records one approval through the file service')(
        'approvals',
        () => recorded('ordinary-first'),
      ),
      Then('the file holds that one approval')(({ approvals }, expect) =>
        expect(approvals).toEqual(['ordinary-first'])
      ),
    ),
  )
})

it('Should_RunTheExplicitRerunPipeline_When_TheLayerComesFromSharedLayer', function*({ expect }) {
  const lines = yield* Effect.gen(function*() {
    const fs = yield* FileSystem.FileSystem
    return linesOf(yield* fs.readFileString(approvalsFile.path))
  }).pipe(Effect.provide(Layer.merge(NodeFileSystem.layer, NodePath.layer)))
  yield* expect(lines).toEqual(['person', 'stand-in'])
})
