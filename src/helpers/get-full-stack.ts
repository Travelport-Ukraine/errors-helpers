import getCause from './get-cause';

export default function getFullStack(err: unknown): string[] {
  const stack: string[] = [];
  const visited = new Set<unknown>();
  let e = err;
  while (e && !visited.has(e)) {
    visited.add(e);
    const currentStack = (e as { stack?: unknown }).stack;
    if (typeof currentStack === 'string' && currentStack.length > 0) {
      stack.push(currentStack);
    }
    e = getCause(e);
  }
  return stack.reverse();
}
