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

export default function getObject(err: ErrorLike): SerializedError {
  const cause = getCause(err);
  return {
    name: err.name,
    message: err.message,
    source: err.source,
    data: err.data || null,
    stack: err.stack,
    ...(cause ? { causedBy: getObject(cause as ErrorLike) } : {}),
    ...(err.statusCode ? { statusCode: err.statusCode } : {}),
  };
}
