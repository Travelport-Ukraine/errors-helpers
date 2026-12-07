import getCause from './get-cause';

interface ErrorLike {
  name?: string;
  message?: string;
  source?: string;
  data?: unknown;
  stack?: string;
  statusCode?: number;
}

interface SerializedError extends ErrorLike {
  causedBy?: SerializedError;
}

function serializeError(err: ErrorLike): SerializedError {
  return {
    name: err.name,
    message: err.message,
    source: err.source,
    data: err.data || null,
    stack: err.stack,
    ...(err.statusCode ? { statusCode: err.statusCode } : {}),
  };
}

export default function getObject(err: ErrorLike): SerializedError {
  const result = serializeError(err);
  const visited = new Set<unknown>([err]);
  let tail = result;
  for (let cause = getCause(err); cause && !visited.has(cause); cause = getCause(cause)) {
    visited.add(cause);
    tail.causedBy = serializeError(cause as ErrorLike);
    tail = tail.causedBy;
  }
  return result;
}
