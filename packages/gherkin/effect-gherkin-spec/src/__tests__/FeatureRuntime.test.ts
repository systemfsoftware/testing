import { it } from '@systemfsoftware/vitest'
import { Effect, Layer, Result } from 'effect'
import { resolveScenarioArgs, StepError } from '../mod.js'

const readyPipeline = Effect.succeed('ready')

const missingPipelineCases = [
  {
    name: 'Should_FailResolvingScenarioArgs_When_SecondArgumentIsUndefined',
    second: undefined,
    third: undefined,
    expected: StepError.make({ keyword: 'scenario', text: 'pipeline or options required', cause: void 0 }),
  },
  {
    name: 'Should_FailResolvingScenarioArgs_When_OptionsHaveNoPipeline',
    second: { layer: Layer.empty },
    third: undefined,
    expected: StepError.make({
      keyword: 'scenario',
      text: 'pipeline is required when options are provided',
      cause: void 0,
    }),
  },
]

it.each(missingPipelineCases)('$name', function*(row, { expect }) {
  const result = yield* Effect.result(resolveScenarioArgs<never>(row.second, row.third).pipeline)
  yield* expect(result).toEqual(Result.fail(row.expected))
})

it('Should_ResolveLiveReasonAsOptionsAndPreservePipeline_When_LiveOptionsAreProvided', function*({ expect }) {
  const resolved = resolveScenarioArgs<never>({ live: 'waits on real I/O' }, readyPipeline)
  yield* expect({ opts: resolved.opts, pipelinePreserved: resolved.pipeline === readyPipeline }).toEqual({
    opts: { live: 'waits on real I/O' },
    pipelinePreserved: true,
  })
})
