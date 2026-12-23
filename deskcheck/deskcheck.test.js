'use strict';
const first = require('./first.json');
const second = require('./second.json');
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validate, inspect, compare, handover } = require('./deskcheck');

test('the downloadable network ticket improves from three passes to six', () => {
  const passes = (data) => inspect(data).filter((row) => row.state === 'Pass').length;
  assert.deepEqual([passes(first), passes(second)], [3, 6]);
  assert.equal(compare(first, second).filter((row) => row.changed).length, 3);
});
const good = {
  schema: 'deskcheck/1',
  diskFreePct: 24,
  memoryFreePct: 57,
  linkUp: true,
  hasRoute: true,
  hasDns: true,
  spoolerRunning: true,
};

test('a complete snapshot has six passes and no device identity', () => {
  const data = { ...good, hostname: 'do-not-export' };
  assert.deepEqual(validate(data), good);
  assert.equal(inspect(data).filter((r) => r.state === 'Pass').length, 6);
  assert.doesNotMatch(handover('Demo', data), /do-not-export/);
});
test('missing adapter readings remain unknown', () => {
  const rows = inspect({ ...good, linkUp: null, hasDns: null });
  assert.equal(rows.filter((r) => r.state === 'Unknown').length, 2);
});
test('zero is a real reading and thresholds are inclusive on the upper band', () => {
  for (const [pct, expected] of [
    [0, 'Investigate'],
    [4.9, 'Investigate'],
    [5, 'Watch'],
    [15, 'Pass'],
  ]) {
    assert.equal(
      inspect({ ...good, diskFreePct: pct }).find((r) => r.key === 'diskFreePct').state,
      expected,
    );
  }
});
test('one offline adapter does not become three separate escalations', () => {
  const rows = inspect({ ...good, linkUp: false, hasRoute: false, hasDns: false });
  assert.equal(rows[0].key, 'linkUp');
  assert.deepEqual(
    rows.slice(0, 3).map((r) => r.state),
    ['Investigate', 'Watch', 'Watch'],
  );
  assert.equal(inspect({ ...good, hasDns: false })[0].state, 'Investigate');
});
test('a retest preserves the old evidence and surfaces a new fault', () => {
  const first = { ...good, linkUp: false };
  const next = { ...good, spoolerRunning: false };
  const changed = compare(first, next).filter((row) => row.changed);
  assert.deepEqual(
    changed.map((row) => row.key),
    ['spoolerRunning', 'linkUp'],
  );
  assert.match(handover('Test', first, next), /No link -> Up/);
  assert.match(handover('Test', first, next), /Running -> Stopped/);
});
test('invalid readings fail at the import boundary', () => {
  for (const patch of [
    { schema: 'unknown' },
    { diskFreePct: 101 },
    { hasDns: 'false' },
    { linkUp: undefined },
    { memoryFreePct: -1 },
    { diskFreePct: NaN },
  ])
    assert.throws(() => validate({ ...good, ...patch }));
});
