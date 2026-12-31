/// <reference types="vitest/importMeta" />
import type { Kernel } from '@systemfsoftware/effect-sim-kernel'
import { type Checks, type Expect, type Vitest, VitestTestContext } from '@systemfsoftware/vitest'
import { type Asserted, captureRunBinding, type RunBinding } from '@systemfsoftware/vitest/integration'
import { Context, Effect, Exit, Layer, Option, Scope } from 'effect'
import { dual } from 'effect/Function'
import { afterAll, beforeAll, type TestOptions, TestRunner } from 'vitest'
import * as KernelCase from './KernelCase.js'
import type { LiveCase } from './KernelCase.js'
import * as Register from './Register.js'
import { SharedLayerNotBuilt } from './SharedLayer.schema.js'
import * as TaskRef from './TaskRef.service.js'
import { TestFile, testFileInfo } from './TestFile.js'

export type { LiveCase } from './KernelCase.js'
export type { DescribeMode, RegisterMode } from './Register.js'

export type Options = Pick<TestOptions, 'tags'> & Partial<TestOptions>

export interface Bindings {
  readonly it: Vitest.Methods
}

export interface Config {
  readonly name: string
  readonly describe: Register.DescribeMode
  readonly options: Options | undefined
  readonly live?: LiveCase
}

export interface Shared<R, E = never> {
  readonly layer: Layer.Layer<R, E>
}

/**
 * A layer built by `sharedLayer`, so a suite or feature using it shares one build for the whole
 * test file and its passing cases need no second run on a fresh build.
 */
export interface SharedLayer<R, E = never, RIn = never> extends Layer.Layer<R, E, RIn> {
  readonly sharedLayer: true
}

export const isSharedLayer = <R, E, RIn>(layer: Layer.Layer<R, E, RIn>): layer is SharedLayer<R, E, RIn> =>
  'sharedLayer' in layer && layer.sharedLayer === true

export { SharedLayerNotBuilt } from './SharedLayer.schema.js'

/**
 * A registered case: the runner's own `expect` arrives as the argument, so a case's assertion
 * steps check through the test's callback rather than an import. `R` is what the case's layer
 * provides; every marked step needs the runner's scope and check service beside it.
 */
export type Scenario<B, E, R> = (expect: Expect) => Effect.Effect<B, E, R | Scope.Scope | Asserted>

/**
 * A case's own live declaration. A live case's first run may hang on an act that happens once, such
 * as a person approving in a browser; `rerun` is then the scenario the second run on fresh services
 * executes instead, so the check for state kept outside the layer still runs without that act.
 */
export interface CaseLive<B, E, R> extends LiveCase {
  readonly rerun?: Scenario<B, E, R>
}

export interface RegisterFn<B, E, R> {
  (name: string, scenario: Scenario<B, E, R>, mode: Register.RegisterMode, live?: CaseLive<B, E, R>): void
}

const caseEffectOf = <B, E, EEnv, R, RIn extends Scope.Scope>(
  body: Effect.Effect<B, E, R | RIn | Scope.Scope>,
  env: Layer.Layer<R, EEnv, RIn>,
  live: LiveCase | undefined,
): Effect.Effect<B, E | EEnv | Kernel.TestClock.TestClockOutsideKernel, Scope.Scope> => {
  if (live !== undefined) return KernelCase.liveCase(body, env, live.reason)
  return KernelCase.caseProgram(body, env)
}

/**
 * One case's program: the callback's own `expect` builds the scenario Effect, and the case's
 * layers build fresh around it — under the kernel's scheduled exploration, or on the live clock
 * when the case declares a reason.
 */
const caseProgramOf = <B, E, EEnv, R, RIn extends Scope.Scope>(
  scenario: Scenario<B, E, R | RIn | Scope.Scope>,
  env: Layer.Layer<R, EEnv, RIn>,
  live: LiveCase | undefined,
  binding: RunBinding,
): (expect: Expect) => Effect.Effect<B, E | EEnv | Kernel.TestClock.TestClockOutsideKernel, Scope.Scope> =>
(expect) => {
  const bound: Effect.Effect<B, E, R | RIn | Scope.Scope> = binding.bind(scenario(expect))
  return caseEffectOf(bound, env, live)
}

type Explorer = <A, E>(program: Effect.Effect<A, E, Scope.Scope>) => Effect.Effect<void, E, Asserted>

/**
 * The fork's generator body for one case: it hands the callback's `expect` to the scenario, hands
 * the running Vitest task to the step annotations, and runs the program the case declared — under
 * the kernel through `explorer`, or on the live clock.
 */
const caseBody = <B, E, EEnv, R, RIn extends Scope.Scope>(
  scenario: Scenario<B, E, R | RIn | Scope.Scope>,
  env: Layer.Layer<R, EEnv, RIn>,
  live: LiveCase | undefined,
  explorer: Explorer,
) =>
  function*({ expect }: Checks) {
    const ctx = yield* VitestTestContext
    const binding = yield* captureRunBinding
    const program = TaskRef.provideTaskRef(caseProgramOf(scenario, env, live, binding)(expect), ctx)
    if (live === undefined) {
      yield* explorer(program)
      return
    }
    yield* program
  }

const registerLiveCase = <B, E, EEnv, R, RIn extends Scope.Scope>(
  register: Vitest.Test<Scope.Scope>,
  name: string,
  scenario: Scenario<B, E, R | RIn | Scope.Scope>,
  env: Layer.Layer<R, EEnv, RIn>,
  live: CaseLive<B, E, R | RIn | Scope.Scope>,
  rerun: boolean,
): void => {
  const first = caseBody(scenario, env, live, Register.exploredProgram)
  if (live.rerun === undefined) {
    if (rerun) register(name, first)
    else register(name, first, { rerun: false })
    return
  }
  register(name, first, { rerun: caseBody(live.rerun, env, live, Register.exploredProgram) })
}

const registerCase = <B, E, EEnv, R, RIn extends Scope.Scope>(
  register: Vitest.Test<Scope.Scope>,
  name: string,
  scenario: Scenario<B, E, R | RIn | Scope.Scope>,
  env: Layer.Layer<R, EEnv, RIn>,
  live: CaseLive<B, E, R | RIn | Scope.Scope> | undefined,
  rerun: boolean,
): void => {
  if (live === undefined) {
    register(name, caseBody(scenario, env, live, Register.exploredProgram), {
      ...Register.UNTIMED,
      rerun: rerun ? caseBody(scenario, env, live, Register.exploredOnceProgram) : false,
    })
    return
  }
  registerLiveCase(register, name, scenario, env, live, rerun)
}

const registrarFor = <B, E, EEnv, R, RIn extends Scope.Scope>(
  methodsIt: Vitest.Methods,
  config: Config,
  env: Layer.Layer<R, EEnv, RIn>,
  rerun = true,
): RegisterFn<B, E, R | RIn | Scope.Scope> =>
(name, scenario, mode, caseLive) => {
  const live = caseLive ?? config.live
  registerCase(Register.selectCaseRunner(methodsIt, mode, live), name, scenario, env, live, rerun)
}

const openImpl = <B, E, C>(
  bindings: Bindings,
  config: Config,
  use: (register: RegisterFn<B, E, Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
): void => {
  Register.invokeDescribe(config.describe, config.name, config.options, () => {
    use(registrarFor<B, E, never, never, never>(bindings.it, config, Layer.empty), bindings.it)
  })
}

export const open: {
  <B, E, C>(
    config: Config,
    use: (register: RegisterFn<B, E, Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
  ): (bindings: Bindings) => void
  <B, E, C>(
    bindings: Bindings,
    config: Config,
    use: (register: RegisterFn<B, E, Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
  ): void
} = dual(3, openImpl)

const sharedLayerOf = <RShared, EShared>(
  shared: Shared<RShared, EShared>,
): Layer.Layer<RShared, SharedLayerNotBuilt> => {
  const scope = Scope.makeUnsafe()
  const testFile = Option.some(testFileInfo(TestRunner.getCurrentSuite().file))
  let built: Context.Context<RShared> | undefined
  beforeAll(
    () =>
      Effect.runPromise(
        Effect.gen(function*() {
          const exit = yield* Effect.exit(
            Layer.buildWithScope(shared.layer, scope).pipe(Effect.provideService(TestFile, testFile)),
          )
          if (Exit.isFailure(exit)) {
            yield* Scope.close(scope, Exit.void)
            return yield* Effect.failCause(exit.cause)
          }
          built = exit.value
        }),
      ),
    Register.UNTIMED.timeout,
  )
  afterAll(() => Effect.runPromise(Scope.close(scope, Exit.void)), Register.UNTIMED.timeout)
  return Layer.unwrap(
    Effect.suspend(() =>
      built === undefined ? Effect.fail(SharedLayerNotBuilt.make()) : Effect.succeed(Layer.succeedContext(built))
    ),
  )
}

export const sharedLayer = <RShared, EShared>(
  layer: Layer.Layer<RShared, EShared>,
): SharedLayer<RShared, SharedLayerNotBuilt> => Object.assign(sharedLayerOf({ layer }), { sharedLayer: true as const })

const openSharedImpl = <B, E, RShared, EShared, C>(
  bindings: Bindings,
  config: Config,
  shared: Shared<RShared, EShared>,
  use: (register: RegisterFn<B, E, RShared | Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
): void => {
  Register.invokeDescribe(config.describe, config.name, config.options, () => {
    use(
      registrarFor<B, E, SharedLayerNotBuilt, RShared, never>(
        bindings.it,
        config,
        sharedLayerOf(shared),
        !isSharedLayer(shared.layer),
      ),
      bindings.it,
    )
  })
}

export const openShared: {
  <B, E, RShared, EShared, C>(
    config: Config,
    shared: Shared<RShared, EShared>,
    use: (register: RegisterFn<B, E, RShared | Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
  ): (bindings: Bindings) => void
  <B, E, RShared, EShared, C>(
    bindings: Bindings,
    config: Config,
    shared: Shared<RShared, EShared>,
    use: (register: RegisterFn<B, E, RShared | Scope.Scope>, propIt: Vitest.MethodsNonLive<never>) => C,
  ): void
} = dual(4, openSharedImpl)

const openCaseImpl = <B, E, RFresh, RFreshReq extends Scope.Scope, C>(
  bindings: Bindings,
  config: Config,
  caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
  use: (
    register: RegisterFn<B, E, RFresh | RFreshReq | Scope.Scope>,
    propIt: Vitest.MethodsNonLive<never>,
  ) => C,
): void => {
  Register.invokeDescribe(config.describe, config.name, config.options, () => {
    use(
      registrarFor<B, E, never, RFresh, RFreshReq>(bindings.it, config, Layer.fresh(caseLayer)),
      bindings.it,
    )
  })
}

export const openCase: {
  <B, E, RFresh, RFreshReq extends Scope.Scope, C>(
    config: Config,
    caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
    use: (
      register: RegisterFn<B, E, RFresh | RFreshReq | Scope.Scope>,
      propIt: Vitest.MethodsNonLive<never>,
    ) => C,
  ): (bindings: Bindings) => void
  <B, E, RFresh, RFreshReq extends Scope.Scope, C>(
    bindings: Bindings,
    config: Config,
    caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
    use: (
      register: RegisterFn<B, E, RFresh | RFreshReq | Scope.Scope>,
      propIt: Vitest.MethodsNonLive<never>,
    ) => C,
  ): void
} = dual(4, openCaseImpl)

const openSharedCaseImpl = <B, E, RShared, EShared, RFresh, RFreshReq extends RShared, C>(
  bindings: Bindings,
  config: Config,
  shared: Shared<RShared, EShared>,
  caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
  use: (
    register: RegisterFn<B, E, RShared | RFresh | Scope.Scope>,
    propIt: Vitest.MethodsNonLive<never>,
  ) => C,
): void => {
  Register.invokeDescribe(config.describe, config.name, config.options, () => {
    use(
      registrarFor<B, E, SharedLayerNotBuilt, RFresh | RShared, never>(
        bindings.it,
        config,
        Layer.fresh(caseLayer).pipe(Layer.provideMerge(sharedLayerOf(shared))),
        !isSharedLayer(shared.layer),
      ),
      bindings.it,
    )
  })
}

export const openSharedCase: {
  <B, E, RShared, EShared, RFresh, RFreshReq extends RShared, C>(
    config: Config,
    shared: Shared<RShared, EShared>,
    caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
    use: (
      register: RegisterFn<B, E, RShared | RFresh | Scope.Scope>,
      propIt: Vitest.MethodsNonLive<never>,
    ) => C,
  ): (bindings: Bindings) => void
  <B, E, RShared, EShared, RFresh, RFreshReq extends RShared, C>(
    bindings: Bindings,
    config: Config,
    shared: Shared<RShared, EShared>,
    caseLayer: Layer.Layer<RFresh, never, RFreshReq>,
    use: (
      register: RegisterFn<B, E, RShared | RFresh | Scope.Scope>,
      propIt: Vitest.MethodsNonLive<never>,
    ) => C,
  ): void
} = dual(5, openSharedCaseImpl)
