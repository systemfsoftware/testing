import { resolveScenarioArgs, StepError } from '@systemfsoftware/effect-gherkin-spec'
import { it } from '@systemfsoftware/vitest'
import { Effect, Layer, Result } from 'effect'

const readyPipeline = Effect.succeed('ready')

const missingPipelineCases = [
  {
    label: 'an undefined second argument',
    second: undefined,
    third: undefined,
    expected: StepError.make({ keyword: 'scenario', text: 'pipeline or options required', cause: void 0 }),
  },
  {
    label: 'options without a pipeline',
    second: { layer: Layer.empty },
    third: undefined,
    expected: StepError.make({
      keyword: 'scenario',
      text: 'pipeline is required when options are provided',
      cause: void 0,
    }),
  },
]

it.each(missingPipelineCases)('resolveScenarioArgs fails for $label', function*(row, { expect }) {
  const result = yield* Effect.result(resolveScenarioArgs<never>(row.second, row.third).pipeline)
  yield* expect(result).toEqual(Result.fail(row.expected))
})

it('resolveScenarioArgs resolves a live reason as options and preserves the pipeline', function*({ expect }) {
  const resolved = resolveScenarioArgs<never>({ live: 'waits on real I/O' }, readyPipeline)
  yield* expect({ opts: resolved.opts, pipelinePreserved: resolved.pipeline === readyPipeline }).toEqual({
    opts: { live: 'waits on real I/O' },
    pipelinePreserved: true,
  })
})
