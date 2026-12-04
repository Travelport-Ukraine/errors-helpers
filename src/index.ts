import errorFactory from './error-factory';
import errorsListFactory from './errors-list';
import getCause from './helpers/get-cause';
import getFullName from './helpers/get-full-name';
import getFullStack from './helpers/get-full-stack';
import getObject from './helpers/get-object';
import hasErrorClass from './helpers/has-error-class';

(Error as ErrorConstructor & { stackTraceLimit?: number }).stackTraceLimit = Infinity;

function errorsHelpers(source = 'node-errors-helpers') {
  return {
    createErrorClass: errorFactory(source),
    createErrorsList: errorsListFactory(source),
    helpers: {
      getCause,
      getFullName,
      getObject,
      getFullStack,
      hasErrorClass,
    },
  };
}

export = errorsHelpers;
