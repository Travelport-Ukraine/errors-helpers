const assert = require('node:assert/strict');
const { describe, it } = require('node:test');

const { createErrorClass, createErrorsList, helpers } = require('..')();

const { getFullName, getObject, getFullStack, hasErrorClass } = helpers;

const BAR_ERROR_MESSAGE = 'Bar error has occured';
const BARTENDER_ERROR_MESSAGE = 'Bartender error has occured';
const BAR_ERROR_DATA = {
  somevar: 'someval',
  anothervar: 'anotherval',
};
const SIMPLE_ERRORS_LIST = {
  RAKE: 'You stepped on a rake',
  SLEEP: 'Do not sleep while you supposed to be working',
};
const BAR_ERRORS_LIST = {
  NO_LIGHT: 'No light turned on',
  NO_WATER: 'No water available',
  BARTNENDERS_BUSY: 'All bartenders are busy',
};
const ADVANCED_ERRORS_LIST = {
  BadRequest: ['Bad Request', 400],
  Unauthorized: ['Unauthorized', 401],
  Forbidden: ['Forbidden', 403],
  NotFound: ['NotFound', 404],
  MethodNotAllowed: ['MethodNotAllowed', 405],
  InternalServerError: ['InternalServerError', 500],
};

function assertKeys(object, expected) {
  assert.deepEqual(new Set(Object.keys(object)), new Set(expected));
}

describe('Generators', () => {
  describe('#createErrorClass', () => {
    it('should create error class', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      assert.equal(typeof BarError, 'function');
      assert.equal(BarError.name, 'BarError');
    });
    it('should create error class with statusCode and its descendants', () => {
      const BadError = createErrorClass('BadError', ['Bad error happened', 501]);
      assert.equal(typeof BadError, 'function');
      assert.equal(BadError.name, 'BadError');

      const instance = new BadError();
      assert.equal(instance.statusCode, 501);

      const VeryBadError = createErrorClass('VeryBadError', 'Very bad error', BadError);

      const instance2 = new VeryBadError();
      assert.equal(instance2.statusCode, 501);
    });
    it('should create error class if Error passed explicitely', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE, Error);
      assert.equal(typeof BarError, 'function');
      assert.equal(BarError.name, 'BarError');
    });
    it('should fail if baseType is not an error', () => {
      const createErrorWithBadBaseType = () => createErrorClass('BarError', BAR_ERROR_MESSAGE, {});
      assert.throws(createErrorWithBadBaseType, Error);
    });
    it('should create error instance without data', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const be = new BarError();
      assert.ok(be instanceof Error);
      assert.ok(be instanceof BarError);
      assert.equal(typeof be.stack, 'string');
      assert.equal(be.message, BAR_ERROR_MESSAGE);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(be.name, 'Error.BarError');
      assert.equal(Object.getPrototypeOf(be).name, 'BarError');
      assert.equal(be.data, null);
      assert.equal(be.source, 'node-errors-helpers');
    });
    it('should return combined stack', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      try {
        throw new BarError({ x: 'y' });
      } catch (e1) {
        try {
          throw new BartenderError({ a: 'b' }, e1);
        } catch (e2) {
          const { stack } = e2;
          assert.ok(stack.includes('Bartender error has occured'));
          assert.ok(stack.includes('Bar error has occured'));
        }
      }
    });
    it('should create error instance with data', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const be = new BarError(BAR_ERROR_DATA);
      assert.ok(be instanceof Error);
      assert.ok(be instanceof BarError);
      assert.equal(typeof be.stack, 'string');
      assert.equal(be.message, BAR_ERROR_MESSAGE);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(Object.getPrototypeOf(be.data), Object.prototype);
      assertKeys(be.data, Object.keys(BAR_ERROR_DATA));
      assert.equal(be.source, 'node-errors-helpers');
    });
    it('should create error caused by another error', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const parent = new Error('Security error');
      const be = new BarError(null, parent);
      assert.ok(be instanceof Error);
      assert.ok(be instanceof BarError);
      assert.equal(typeof be.stack, 'string');
      assert.equal(be.message, BAR_ERROR_MESSAGE);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(be.name, 'Error.BarError');
      assert.equal(Object.getPrototypeOf(be).name, 'BarError');
      assert.equal('causedBy' in be, false);
      assert.deepEqual(Object.getOwnPropertyDescriptor(be, 'cause'), {
        value: parent,
        enumerable: false,
        configurable: true,
        writable: true,
      });
      assert.equal(be.source, 'node-errors-helpers');
    });
    it('should create inherited instance', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const be = new BartenderError();
      assert.ok(be instanceof Error);
      assert.ok(be instanceof BarError);
      assert.ok(be instanceof BartenderError);
      assert.equal(typeof be.stack, 'string');
      assert.equal(be.message, BARTENDER_ERROR_MESSAGE);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(be.name, 'BarError.BartenderError');
      assert.equal(Object.getPrototypeOf(be).name, 'BartenderError');
      assert.equal(be.data, null);
      assert.equal(be.source, 'node-errors-helpers');
    });
  });
  describe('#createErrorsList', () => {
    it('should create errors list inherited from Error', () => {
      const list = createErrorsList(SIMPLE_ERRORS_LIST);
      assertKeys(list, Object.keys(SIMPLE_ERRORS_LIST));
      assert.equal(typeof list.RAKE, 'function');
      assert.equal(list.RAKE.name, 'RAKE');
    });
    it('should create error from a list', () => {
      const list = createErrorsList(SIMPLE_ERRORS_LIST);
      const be = new list.RAKE();
      assert.ok(be instanceof Error);
      assert.ok(be instanceof list.RAKE);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(be.name, 'Error.RAKE');
      assert.equal(Object.getPrototypeOf(be).name, 'RAKE');
      assert.equal(be.data, null);
      assert.equal(be.source, 'node-errors-helpers');
    });
    it('should create error from a list with statusCodes', () => {
      const list = createErrorsList(ADVANCED_ERRORS_LIST);

      const be1 = new list.BadRequest();
      assert.equal(be1.name, 'Error.BadRequest');
      assert.equal(be1.statusCode, 400);

      const be2 = new list.Unauthorized();
      assert.equal(be2.name, 'Error.Unauthorized');
      assert.equal(be2.statusCode, 401);

      const be3 = new list.InternalServerError();
      assert.equal(be3.name, 'Error.InternalServerError');
      assert.equal(be3.statusCode, 500);
    });
    it('should not create error with non-int statusCode', () => {
      assert.throws(() =>
        createErrorsList({
          BadRequest: ['Bad Request', '500'],
        }),
      );

      assert.throws(() =>
        createErrorsList({
          BadRequest: ['Bad Request', { code: 500 }],
        }),
      );
    });
    it('should create errors list inherited from custom error', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const list = createErrorsList(BAR_ERRORS_LIST, BarError);
      assertKeys(list, Object.keys(BAR_ERRORS_LIST));
      assert.equal(typeof list.BARTNENDERS_BUSY, 'function');
      assert.equal(list.BARTNENDERS_BUSY.name, 'BARTNENDERS_BUSY');
      const be = new list.BARTNENDERS_BUSY();
      assert.ok(be instanceof Error);
      assert.ok(be instanceof list.BARTNENDERS_BUSY);
      assertKeys(be, ['name', 'data', 'source', 'statusCode']);
      assert.equal(be.name, 'BarError.BARTNENDERS_BUSY');
      assert.equal(Object.getPrototypeOf(be).name, 'BARTNENDERS_BUSY');
      assert.equal(be.data, null);
      assert.equal(be.source, 'node-errors-helpers');
    });
    it('should create error class with custom source', () => {
      const CustomBarError = require('..')('custom-source').createErrorClass('BarError', BAR_ERROR_MESSAGE);

      const cbe = new CustomBarError();
      assert.ok(cbe instanceof Error);
      assert.ok(cbe instanceof CustomBarError);
      assertKeys(cbe, ['name', 'data', 'source', 'statusCode']);
      assert.equal(cbe.source, 'custom-source');
    });
  });
});

describe('Helpers', () => {
  describe('#getFullName', () => {
    it('should return full name for default Error', () => {
      const efn = getFullName(new Error());
      assert.equal(efn, 'Error');
    });
    it('should return full name for custom Error', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const efn = getFullName(new BartenderError());
      assert.equal(efn, 'Error.BarError.BartenderError');
    });
    it('should return full name for custom Error from list', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const list = createErrorsList(BAR_ERRORS_LIST, BarError);
      const efn = getFullName(new list.NO_WATER());
      assert.equal(efn, 'Error.BarError.NO_WATER');
    });
  });
  describe('#getFullStack', () => {
    it('should return full stack for default Error', () => {
      const efs = getFullStack(new Error());
      assert.ok(Array.isArray(efs));
      assert.equal(efs.length, 1);
    });
    it('should return full name for custom Error caused by another', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const efs = getFullStack(new BartenderError(null, new Error()));
      assert.ok(Array.isArray(efs));
      assert.equal(efs.length, 2);
    });
  });
  describe('#hasErrorClass', () => {
    it('should return true for Error/Error', () => {
      const hec = hasErrorClass(new Error(), Error);
      assert.equal(hec, true);
    });
    it('should return false for Error/BarError', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const hec = hasErrorClass(new Error(), BarError);
      assert.equal(hec, false);
    });
    it('should return true for BarError/Error', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const hec = hasErrorClass(new BarError(), Error);
      assert.equal(hec, true);
    });
    it('should return true for BarError/BarError', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const hec = hasErrorClass(new BartenderError(), BarError);
      assert.equal(hec, true);
    });
    it('should return true for BarError/Error', () => {
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const hec = hasErrorClass(new BartenderError(), Error);
      assert.equal(hec, true);
    });
  });
  describe('#getObject', () => {
    it('should return object for default Error', () => {
      const err = new Error();
      const eo = getObject(err);
      assert.equal(Object.getPrototypeOf(eo), Object.prototype);
      assertKeys(eo, ['name', 'message', 'source', 'stack', 'data']);
      assert.equal(eo.data, null);
      assert.equal(eo.name, 'Error');
      assert.equal(eo.message, '');
      assert.equal(typeof eo.stack, 'string');

      err.statusCode = 401;
      const eo2 = getObject(err);
      assertKeys(eo2, ['name', 'message', 'source', 'stack', 'data', 'statusCode']);
      assert.equal(eo2.statusCode, 401);
    });
    it('should return object for custom Error', () => {
      const data = { name: 'value' };
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const eo = getObject(new BartenderError(data));
      assert.equal(Object.getPrototypeOf(eo), Object.prototype);
      assertKeys(eo, ['name', 'message', 'source', 'stack', 'data']);
      assert.equal(eo.data, data);
      assert.equal(eo.name, 'BarError.BartenderError');
      assert.equal(eo.message, BARTENDER_ERROR_MESSAGE);
      assert.equal(typeof eo.stack, 'string');
      assert.equal(eo.source, 'node-errors-helpers');
    });
    it('should return object with causedBy field', () => {
      const data = { name: 'value' };
      const BarError = createErrorClass('BarError', BAR_ERROR_MESSAGE);
      const BartenderError = createErrorClass('BartenderError', BARTENDER_ERROR_MESSAGE, BarError);
      const someError = new BarError();
      const eo = getObject(new BartenderError(data, someError));
      assert.equal(Object.getPrototypeOf(eo), Object.prototype);
      assertKeys(eo, ['causedBy', 'name', 'message', 'source', 'stack', 'data']);
      assert.equal(Object.getPrototypeOf(eo.causedBy), Object.prototype);
      assert.equal(eo.causedBy.name, 'Error.BarError');
      assert.equal(eo.source, 'node-errors-helpers');
    });
  });
});
