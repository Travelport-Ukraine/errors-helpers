const assert = require('node:assert/strict');
const { describe, it } = require('node:test');

const errorsHelpers = require('..');

const { createErrorClass, createErrorsList, helpers } = errorsHelpers('TCP');
const { getCause, getObject, hasErrorClass, getFullStack } = helpers;

describe('v2 cause interoperability', () => {
  class ProviderError extends Error {}
  class TripServicesError extends Error {}

  const TcpError = createErrorClass('TcpError', ['TCP error', 502]);
  const { RETRIEVE_FAILED } = createErrorsList({ RETRIEVE_FAILED: 'Retrieve failed' }, TcpError);

  it('wraps a native Trip Services and provider chain with either constructor form', () => {
    const provider = new ProviderError('Provider timed out');
    const trip = new TripServicesError('Trip retrieval failed', { cause: provider });
    const data = { operation: 'retrieve' };
    [new RETRIEVE_FAILED(data, trip), RETRIEVE_FAILED(data, trip)].forEach((err) => {
      assert.equal(Error.isError(err), true);
      assert.ok(err instanceof RETRIEVE_FAILED);
      assert.ok(err instanceof TcpError);
      assert.equal(err.cause, trip);
      assert.ok(err.stack.split('\n')[1].includes('cause.test.js'));
      assert.equal(err.stack.split('\n').slice(2).join('\n'), trip.stack);
      assert.deepEqual(getFullStack(err), [provider.stack, trip.stack, err.stack]);
      assert.equal(hasErrorClass(err, TripServicesError), true);
      assert.equal(hasErrorClass(err, ProviderError), true);
      const report = getObject(err);
      assert.equal(report.name, 'TcpError.RETRIEVE_FAILED');
      assert.equal(report.source, 'TCP');
      assert.equal(report.data, data);
      assert.equal(report.statusCode, 502);
      assert.equal(report.causedBy.message, trip.message);
      assert.equal(report.causedBy.causedBy.message, provider.message);
      assert.equal('cause' in report.causedBy, false);
    });
  });

  [
    ['causedBy', 'causedBy'],
    ['cause', 'causedBy'],
    ['causedBy', 'cause'],
  ].forEach(([outerKey, innerKey]) => {
    it(`follows ${outerKey} then ${innerKey}`, () => {
      const provider = new ProviderError('Provider');
      const trip = Object.assign(new TripServicesError('Trip'), { [innerKey]: provider });
      const tcp = Object.assign(new Error('TCP'), { [outerKey]: trip });
      assert.equal(getCause(tcp), trip);
      assert.equal(getObject(tcp).causedBy.causedBy.message, provider.message);
      assert.equal(hasErrorClass(tcp, ProviderError), true);
      assert.deepEqual(getFullStack(tcp), [provider.stack, trip.stack, tcp.stack]);
    });
  });

  it('visits each error once in a mixed cycle below the root', () => {
    const trip = new TripServicesError('Trip');
    const provider = new ProviderError('Provider', { cause: trip });
    trip.causedBy = provider;
    const tcp = TcpError(null, trip);

    const report = getObject(tcp);
    assert.equal(report.causedBy.message, trip.message);
    assert.equal(report.causedBy.causedBy.message, provider.message);
    assert.equal('causedBy' in report.causedBy.causedBy, false);
    assert.deepEqual(getFullStack(tcp), [provider.stack, trip.stack, tcp.stack]);
    assert.equal(hasErrorClass(tcp, ProviderError), true);
    assert.equal(hasErrorClass(tcp, TypeError), false);
  });

  it('treats a self-referencing error as a single link', () => {
    const err = new Error('Loop');
    err.cause = err;
    assert.equal('causedBy' in getObject(err), false);
    assert.deepEqual(getFullStack(err), [err.stack]);
    assert.equal(hasErrorClass(err, TypeError), false);
  });

  it('prefers the native branch when both fields exist at an inner link', () => {
    const provider = new ProviderError('Provider');
    const legacy = new TypeError('Legacy');
    const trip = new TripServicesError('Trip', { cause: provider });
    trip.causedBy = legacy;
    const err = Object.assign(new Error('TCP'), { causedBy: trip });
    assert.equal(getCause(trip), provider);
    assert.equal(getObject(err).causedBy.causedBy.message, provider.message);
    assert.equal(hasErrorClass(err, TypeError), false);
    assert.deepEqual(getFullStack(err), [provider.stack, trip.stack, err.stack]);
  });

  it('falls back for null and undefined, and tolerates missing links', () => {
    const legacy = new ProviderError();
    [null, undefined].forEach((cause) => {
      const err = Object.assign(new Error('TCP', { cause }), { causedBy: legacy });
      assert.equal(getCause(err), legacy);
      assert.equal(hasErrorClass(err, ProviderError), true);
      assert.equal(getCause(cause), undefined);
    });
    const err = new TcpError();
    assert.equal('cause' in err, false);
    assert.equal(getCause(err), undefined);
    assert.equal('causedBy' in getObject(err), false);
  });

  it('retains explicit parents and ends traversal on falsy native values', () => {
    [false, 0, '', null, undefined].forEach((parent) => {
      const err = TcpError(null, parent);
      assert.equal(Object.getOwnPropertyDescriptor(err, 'cause').value, parent);
      if (parent !== null && parent !== undefined) {
        err.causedBy = new ProviderError('Legacy');
        assert.equal(getCause(err), parent);
      }
      assert.equal('causedBy' in getObject(err), false);
      assert.deepEqual(getFullStack(err), [err.stack]);
      assert.equal(hasErrorClass(err, ProviderError), false);
    });
  });

  it('keeps the existing serialization and traversal rules for non-Error parents', () => {
    const leaf = new ProviderError('Provider');
    const parent = { message: 'Upstream', stack: 'Upstream stack', causedBy: leaf };
    const err = TcpError(null, parent);
    assert.equal(getObject(err).causedBy.causedBy.message, leaf.message);
    assert.deepEqual(getFullStack(err), [leaf.stack, parent.stack, err.stack]);
    assert.equal(hasErrorClass(err, ProviderError), false);
    const primitive = TcpError(null, 'offline');
    assert.equal(getCause(primitive), 'offline');
    assert.equal(getObject(primitive).causedBy.data, null);
    assert.deepEqual(getFullStack(primitive), [primitive.stack]);
    assert.equal(primitive.stack.includes('\nundefined'), false);
  });

  it('collects deeper stacks through links with missing, empty, or non-string stacks', () => {
    const provider = new ProviderError('Provider');
    for (const stack of [undefined, '', 42, { message: 'Upstream' }]) {
      const parent = { stack, cause: provider };
      const outer = new Error('Wrapper', { cause: parent });
      assert.deepEqual(getFullStack(parent), [provider.stack]);
      assert.deepEqual(getFullStack(outer), [provider.stack, outer.stack]);
    }
  });

  it('visits a stackless link only once in a mixed cause cycle', () => {
    const stackless = {};
    const provider = new ProviderError('Provider', { cause: stackless });
    stackless.causedBy = provider;
    assert.deepEqual(getFullStack(stackless), [provider.stack]);
  });

  it('constructs native errors in runtimes without V8 stack capture', () => {
    const { captureStackTrace } = Error;
    try {
      Error.captureStackTrace = undefined;
      const parent = new ProviderError('Provider');
      const err = TcpError(null, parent);
      assert.equal(Error.isError(err), true);
      assert.equal(err.cause, parent);
      assert.equal(typeof err.stack, 'string');
    } finally {
      Error.captureStackTrace = captureStackTrace;
    }
  });
});
