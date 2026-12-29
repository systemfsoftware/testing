import { Gherkin, pairwiseFor, type StepError } from '@systemfsoftware/effect-gherkin-spec'
import { it } from '@systemfsoftware/vitest'
import { Context, Effect, Layer, Ref, Result } from 'effect'

class Widget extends Context.Service<Widget, { readonly value: string }>()(
  '@systemfsoftware/effect-gherkin-spec/__tests__/Pairwise.test/Widget',
) {}

const layerA = Layer.succeed(Widget, { value: 'side-a' })
const layerB = Layer.succeed(Widget, { value: 'side-b' })

const PairwiseAB = pairwiseFor(
  { a: { name: 'A', layer: layerA }, b: { name: 'B', layer: layerB } },
  Widget,
)

const stepErrorFacts = (result: Result.Result<object, StepError>) =>
  Result.match(result, {
    onFailure: (error) => ({ _tag: error._tag, keyword: error.keyword, text: error.text, cause: error.cause }),
    onSuccess: () => null,
  })

it('labels and reads each side of the pairwise matrix', function*({ expect }) {
  const scope = yield* Gherkin.Do.pipe(
    PairwiseAB('the workload reads Widget')('dual', () => (widget) => Effect.succeed(widget.value)),
  )
  yield* expect({ a: scope.dual.a, b: scope.dual.b, aLabel: scope.dual.aLabel, bLabel: scope.dual.bLabel }).toEqual({
    a: 'side-a',
    b: 'side-b',
    aLabel: 'A',
    bLabel: 'B',
  })
})

it('attributes a side-B failure to side B', function*({ expect }) {
  const workload = (widget: { readonly value: string }) =>
    widget.value === 'side-a' ? Effect.succeed(true) : Effect.fail('side_b_defect')
  const result = yield* Effect.result(
    Gherkin.Do.pipe(PairwiseAB('executing widget operation')('dual', () => workload)),
  )
  yield* expect({ failure: stepErrorFacts(result) }).toEqual({
    failure: {
      _tag: 'StepError',
      keyword: 'pairwise',
      text: 'executing widget operation [B]',
      cause: 'side_b_defect',
    },
  })
})

it('halts after a side-A failure and never evaluates side B', function*({ expect }) {
  let sideBExecuted = false
  const workload = (widget: { readonly value: string }) => {
    if (widget.value === 'side-a') return Effect.fail('side_a_fatal')
    sideBExecuted = true
    return Effect.succeed(true)
  }
  const result = yield* Effect.result(
    Gherkin.Do.pipe(PairwiseAB('executing widget operation')('dual', () => workload)),
  )
  yield* expect({ failure: stepErrorFacts(result), sideBExecuted }).toEqual({
    failure: {
      _tag: 'StepError',
      keyword: 'pairwise',
      text: 'executing widget operation [A]',
      cause: 'side_a_fatal',
    },
    sideBExecuted: false,
  })
})

it('acquires each side layer separately', function*({ expect }) {
  const counter = yield* Ref.make(0)
  const layerSide = Layer.effect(
    Widget,
    Ref.updateAndGet(counter, (n) => n + 1).pipe(
      Effect.map((n) => ({ value: `fresh-${n}` })),
    ),
  )
  const PairwiseFresh = pairwiseFor(
    { a: { name: 'FA', layer: layerSide }, b: { name: 'FB', layer: layerSide } },
    Widget,
  )
  const scope = yield* Gherkin.Do.pipe(
    PairwiseFresh('read widget')('dual', () => (widget) => Effect.succeed(widget.value)),
  )
  yield* expect({ a: scope.dual.a, b: scope.dual.b }).toEqual({ a: 'fresh-1', b: 'fresh-2' })
})
