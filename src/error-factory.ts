export type Definition = string | readonly [string, number?];
export type ErrorType = abstract new (...args: never[]) => Error;

export interface GeneratedError extends Error {
  source: string;
  data: unknown;
  statusCode?: number;
  cause?: unknown;
}

export interface ErrorClass {
  (data?: unknown, parent?: unknown): GeneratedError;
  new (data?: unknown, parent?: unknown): GeneratedError;
  prototype: GeneratedError;
  super_: ErrorType;
}

const errorFactory =
  (source: string) =>
  (name: string, parameters?: Definition, baseType?: ErrorType): ErrorClass => {
    const Base = baseType || Error;
    if (Base !== Error && (typeof Base !== 'function' || !(Base.prototype instanceof Error))) {
      throw new Error('baseType prototype should be an instance of Error');
    }

    const [message, statusCode = Base.prototype.statusCode] = Array.isArray(parameters) ? parameters : [parameters];
    if (statusCode && (!Number.isInteger(statusCode) || statusCode < 0)) {
      throw new Error(`${name} error code should be a positive integer, but it is ${typeof statusCode}.`);
    }

    const instanceName = `${Base.prototype.name}.${name}`;
    function CustomError(data?: unknown, parent?: unknown) {
      // Allocate a native Error with the caller's prototype, including for calls without new.
      // As in v1, a base class contributes its prototype without running its constructor.
      const target = new.target || CustomError;
      const error: GeneratedError = Reflect.construct(Error, [], target);
      error.name = instanceName;
      error.source = source;
      error.data = data || null;
      error.statusCode = statusCode || error.statusCode;

      // biome-ignore lint/complexity/noArguments: Keep the two-argument signature and distinguish an omitted parent from explicit undefined.
      if (arguments.length > 1) {
        Object.defineProperty(error, 'cause', { value: parent, writable: true, configurable: true });
      }

      const { captureStackTrace } = Error as ErrorConstructor & {
        captureStackTrace?: (instance: Error, constructorOpt: typeof CustomError) => void;
      };
      if (captureStackTrace) {
        captureStackTrace(error, target);
        const parentStack = (parent as Error | null)?.stack;
        if (typeof parentStack === 'string' && typeof error.stack === 'string') {
          error.stack = `${error.stack.split('\n').slice(0, 2).join('\n')}\n${parentStack}`;
        }
      }
      return error;
    }

    Object.defineProperty(CustomError, 'name', { value: name, configurable: true });
    Object.defineProperty(CustomError, 'super_', { value: Base, configurable: true, writable: true });
    Object.setPrototypeOf(CustomError.prototype, Base.prototype);
    Object.assign(CustomError.prototype, { name, source, message });
    if (statusCode) CustomError.prototype.statusCode = statusCode;

    return CustomError as ErrorClass;
  };

export default errorFactory;
