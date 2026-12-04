import getCause from './get-cause';

export default function getFullStack(err: unknown): string[] {
  const stack: string[] = [];
  let e = err as Error | undefined;
  while (e?.stack) {
    stack.unshift(e.stack);
    e = getCause(e) as Error | undefined;
  }
  return stack;
}
