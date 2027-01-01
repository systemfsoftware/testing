export type Teardown = 'destroy' | 'stop'

export interface TeardownAsked {
  readonly dev: boolean
  readonly teardown?: Teardown | undefined
}

/** A cloud stack is always destroyed: whatever a run left there would stay, and cost, until someone found it. */
export const teardownOf = ({ dev, teardown = 'destroy' }: TeardownAsked): Teardown => dev ? teardown : 'destroy'

if (import.meta.vitest !== void 0) {
  // Dynamic: tsdown defines `import.meta.vitest` as `undefined`, so a static import would enter the published graph.
  const { it } = await import('@systemfsoftware/vitest')
  const { Schema: S } = await import('effect')

  it.prop(
    '∀asked_Teardown_=stopOnlyForADevStackAskedToStop',
    {
      of: { dev: S.Boolean, teardown: S.UndefinedOr(S.Literals(['destroy', 'stop'])) },
      subject: teardownOf,
    },
    (teardownOf, asked) => (teardownOf(asked) === 'stop') === (asked.dev && asked.teardown === 'stop'),
  )
}
