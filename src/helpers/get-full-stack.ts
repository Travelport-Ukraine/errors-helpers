import getCause from './get-cause';

export default function getFullStack(err: unknown): string[] {
  const stack: string[] = [];
  const visited = new Set<Error>();
  let e = err as Error | undefined;
  while (e && !visited.has(e) && e.stack) {
    visited.add(e);
    stack.push(e.stack);
    e = getCause(e) as Error | undefined;
  }
  return stack.reverse();
}
