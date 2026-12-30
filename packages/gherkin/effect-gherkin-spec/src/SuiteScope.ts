import { Effect } from 'effect'

/** A value whose type the library does not constrain. */
export type AnyValue<A = unknown> = A

/** A map of named scope providers, each an Effect that yields the value it provides. */
export type ScopeMap = Readonly<Record<string, Effect.Effect<AnyValue, never, never>>>

/** The values a scope map provides, keeping its record shape. */
export type ScopeServices<S extends ScopeMap> = {
  readonly [K in keyof S]: S[K] extends Effect.Effect<infer A, never, infer _R> ? A : never
}

/** The union of service requirements named by the providers in a scope map. */
export type ScopeIdentifiers<S extends ScopeMap> = {
  [K in keyof S]: S[K] extends Effect.Effect<infer _A, never, infer R> ? R : never
}[keyof S]

/**
 * Resolves every service named by the scope map at once, preserving the
 * record's shape and the union of the named requirements.
 */
export function resolve<S extends ScopeMap>(map: S): Effect.Effect<ScopeServices<S>, never, ScopeIdentifiers<S>>
export function resolve(map: ScopeMap): Effect.Effect<Record<string, AnyValue>, never, never> {
  return Effect.all(map)
}
