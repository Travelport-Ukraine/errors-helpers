# ⚠ Errors Helpers

This library helps with error handling in Node.

It provides following API:
- Generators API
  - Custom error creation (with inheritance and chaining)
    - Creates lists of errors from simple key-value objects
- Helpers API
  - Getting iterable object from error instance
    - Getting full name for inherited error instance
    - Getting array of stacks for an error chain
    - Detecting if there is an error of particular error class in the chain

## Installation

Run `npm install --save node-errors-helpers`

## Migrating to v2

Generated errors are native `Error` instances. Keep calling `new CustomError(data, parent)` or `CustomError(data, parent)`. Both forms keep the generated name, source, data, status code and prototype hierarchy. If an ES5 subclass used `CustomError.call(this, ...)` to initialize an existing object, use `class Child extends CustomError` and `super(...)` so the subclass receives the native Error instance.

- Read a generated error's parent through `err.cause`. The property is non-enumerable, so spreading the error or calling `JSON.stringify(err)` directly omits the parent. Generated errors no longer expose a `causedBy` alias.
- Use `helpers.getCause(err)` when the error may come from v1, v2 or another library. It reads `cause` first and falls back to `causedBy` when `cause` is null or undefined. All chain helpers use this rule at each link.
- Keep using `helpers.getObject(err)` for AIR and reporting payloads. Its nested JSON key is still `causedBy`.
- Omitting the second argument leaves `cause` absent. Passing an explicit value creates the property, including for `false`, `0`, an empty string, `null` or `undefined`. Falsy values end serialization and stack traversal. A non-Error parent with a string stack can contribute to the combined stack. A parent without a stack leaves the wrapper stack intact.

The package ships compiled ES2020 CommonJS and TypeScript declarations. Use the package root, `require('node-errors-helpers')`, for JavaScript consumers. The v1 `src/` paths are no longer packaged. Browser bundlers can use the same entry point without Node.js polyfills. For development, run `nvm use` (Node 24), then `npm ci`. Run `npm test` to rebuild and test the JavaScript entry point with the Node.js test runner. `npm run cover` runs the same tests and reports c8 coverage for the TypeScript source.

## Continuous integration

GitHub Actions runs lint, tests, and examples on pushes and pull requests to `master`. The coverage command writes `coverage/lcov.info` for SonarQube Cloud. Pushes and same-repository pull requests also run the Sonar quality gate. Configure `SONAR_TOKEN` in both the repository’s Actions secrets and its Dependabot secrets to enable those scans.

## Example

Simple usage of this lib.

```javascript
const { createErrorClass, createErrorsList } = require('node-errors-helpers')();

const SWError = createErrorClass(
  'RuntimeError',
  'Runtime error',
  Error, // parent error class, optional
);

const StarWarsErrors = createErrorsList(
  {
    NO_LUKE: 'No Luke Skywalker!',
    NO_DARTH: 'No Darth Vader!',
    YOUR_FATHER: 'I am you father, Luke!',
  },
  SWError,
);

throw new SWError();
throw new StarWarsErrors.YOUR_FATHER({ location: 'Bespin' });
throw new StarWarsErrors.NO_LUKE({ far: 'away' }, causedByError /* some generated or catched error */);
```

[More examples.](/examples/generateFromList.js)

## API

- [createErrorClass(name, message, baseType)](#createclass) ⇒ [`CustomError`](#customerror)
- [createErrorsList(list, extend)](#createlist) ⇒ `Object`
- helpers
  - [getCause(error)](#getcause) ⇒ parent value
  - .[getFullName(error)](#fullname) ⇒ `String`
  - .[getObject(error)](#getobject) ⇒ `Object`
  - .[getFullStack(error)](#fullstack) ⇒ `Array\<String>`
  - .[hasErrorClass(error, ErrorClass)](#haserrorclass) ⇒ `Boolean`

<a name="createclass"></a>
### createErrorClass(name, message, baseType)

Creates error class with the `name` provided, that will throw error with `message`. When `baseType` class provided, new error class will be extending base one, if not `Error` class is extended. Each error generated with this helper will have specific structure and [constructor](#customerror).

**Returns**: `CustomError`

| Param    | Type                           | Description                                                 | Optional |
| -------- | ------------------------------ | ----------------------------------------------------------- | -------- |
| name     | `String`                       | Name the for class to generate.                             | no       |
| message  | `String` or `[String, Number]` | Error message and optional status code.                     | no       |
| baseType | `Error constructor`            | Class to extend. If not provided `Error` class is extended. | yes      |

<a name="customerror"></a>
#### CustomError

Any custom error has such constructor:
```javascript
const err = new CustomError(data, parent);
// err.data
// err.name
// err.cause
```

Created error class will throw error instance with [`message`](#createclass) provided in class constructor.
Field `data` has `any` type. So you can pass there everything.

You can pass an error as second param and it will be saved as cause of current error. See [examples](/examples/generateFromList.js) for more information.

<a name="createlist"></a>
### createErrorsList(list, extend)

Generates object of errors from object of definitions.
If no `extend` class provided error classes are extended from `Error`.

Object sample:
```javascript
{
  'SOME_ERROR_CODE': 'Message that will be shown.',
  'ANOTHER_ERROR': 'Another message %)'
}
```
**Returns**: `Object (key - code, value - Error)`

| Param  | Type           | Description                                  | Optional |
| ------ | -------------- | -------------------------------------------- | -------- |
| list   | `Object`       | Object that define errors.                   | no       |
| extend | `AnyErrorType` | Class that all generated errors will extend. | yes      |

<a name="getcause"></a>
### helpers.getCause(error)

Returns the immediate parent using `error?.cause ?? error?.causedBy`. A parent can be any JavaScript value.

<a name="fullname"></a>
### helpers.getFullName(error)

Returns full name of error. Concats all parent classes names with `.`.

**Returns**: `String`

| Param | Type          | Description | Optional |
| ----- | ------------- | ----------- | -------- |
| error | `CustomError` | CustomError | no       |


<a name="getobject"></a>
### helpers.getObject(error)

Returns a plain object for JSON reporting. Truthy parents are serialized recursively under `causedBy` using the same error fields, including for plain objects.

**Returns**: `Object { name, stack, message, data, causedBy }`

| Param | Type          | Description | Optional |
| ----- | ------------- | ----------- | -------- |
| error | `CustomError` | CustomError | no       |


<a name="fullstack"></a>
### helpers.getFullStack(error)

Returns the available nonempty string stacks from the deepest cause to the outermost error. The helper follows causes through links that lack a usable stack and visits each link at most once.

**Returns**: `Array\<String>`

| Param | Type          | Description | Optional |
| ----- | ------------- | ----------- | -------- |
| error | `CustomError` | CustomError | no       |

<a name="haserrorclass"></a>
### helpers.hasErrorClass(error, ErrorClass)

Checks each Error in the cause chain with `instanceof ErrorClass`. Traversal stops at the first non-Error value.
Returns `true` if an instance of `ErrorClass` is found, `false` otherwise.


**Returns**: `Boolean`

| Param      | Type                 | Description              | Optional |
| ---------- | -------------------- | ------------------------ | -------- |
| error      | `CustomError`        | Where to look for class. | no       |
| ErrorClass | `AnotherCustomError` | What class to look for.  | no       |
