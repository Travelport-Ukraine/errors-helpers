import errorFactory, { type Definition, type ErrorClass, type ErrorType } from './error-factory';

const errorsListFactory =
  (source: string) =>
  <Key extends string>(list: Record<Key, Definition>, extend?: ErrorType): Record<Key, ErrorClass> => {
    const createErrorClass = errorFactory(source);
    return Object.fromEntries(
      (Object.keys(list) as Key[]).map((key) => [key, createErrorClass(key, list[key], extend)]),
    ) as Record<Key, ErrorClass>;
  };

export default errorsListFactory;
