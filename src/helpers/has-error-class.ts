import type { ErrorType } from '../error-factory';
import getCause from './get-cause';

export default function hasErrorClass(err: unknown, errorType: ErrorType): boolean {
  const visited = new Set<Error>();
  let e = err;
  while (e instanceof Error && !visited.has(e)) {
    if (e instanceof errorType) return true;
    visited.add(e);
    e = getCause(e);
  }
  return false;
}
