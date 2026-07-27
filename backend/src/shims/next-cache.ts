/** Next.js cache APIs — no-ops / passthrough for Express backend. */

type CachedFn<TArgs extends unknown[], TResult> = (...args: TArgs) => TResult;

export function unstable_cache<TArgs extends unknown[], TResult>(
  fn: CachedFn<TArgs, TResult>,
  _keyParts?: string[],
  _options?: { revalidate?: number | false; tags?: string[] }
): CachedFn<TArgs, TResult> {
  return fn;
}

export function revalidateTag(_tag: string, _opts?: unknown): void {
  // Cache invalidation is handled by Next.js frontend after API mutations.
}

export function revalidatePath(_path: string, _type?: string): void {
  // no-op in Express
}
