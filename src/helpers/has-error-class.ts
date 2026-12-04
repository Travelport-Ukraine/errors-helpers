import type { ErrorType } from '../error-factory';
import getCause from './get-cause';

export default function hasErrorClass(err: unknown, errorType: ErrorType): boolean {
  let e = err;
  while (e instanceof Error) {
    if (e instanceof errorType) return true;
    e = getCause(e);
  }
  return false;
}
