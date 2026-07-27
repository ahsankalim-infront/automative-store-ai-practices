/** Minimal react shim — only `cache` is needed by backend data helpers. */
export function cache<T extends (...args: never[]) => unknown>(fn: T): T {
  return fn;
}
