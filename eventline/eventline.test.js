'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { analyse, sample, brief } = require('./eventline');
const entry = (id, minute, result = 'failure', user = 'demo', source = 'a') =>
  JSON.stringify({
    id,
    time: '2026-01-01T00:' + String(minute).padStart(2, '0') + ':00Z',
    result,
    user,
    source,
  });
function run(...rows) {
  return analyse(rows.join('\n'), 2, 5);
}

test('the downloadable file reproduces the demo at different thresholds', () => {
  const log = require('node:fs').readFileSync(require.resolve('./sample.jsonl'), 'utf8');
  assert.deepEqual(analyse(log), analyse(sample()));
  assert.deepEqual(
    [4, 5, 6].map((n) => analyse(log, n).findings.length),
    [2, 1, 0],
  );
});

test('the sample prioritises the followed-by-success case and reports ingestion gaps', () => {
  const r = analyse(sample());
  assert.equal(r.events.length, 27);
  assert.equal(r.findings.length, 2);
  assert.equal(r.findings[0].success.time, '2026-04-15T09:07:01Z');
  assert.equal(r.findings[1].success, null);
  assert.deepEqual(r.duplicates, [28]);
  assert.equal(r.rejected[0].number, 29);
  assert.match(brief(r.findings[0], r), /E106/);
});
test('time order, exact boundary and a late success', () => {
  const r = run(entry('b', 5), entry('c', 10, 'success'), entry('a', 0));
  assert.equal(r.findings[0].triggered.id, 'b');
  assert.equal(r.findings[0].success.id, 'c');
  assert.equal(run(entry('a', 0), entry('b', 6)).findings.length, 0);
  assert.equal(
    run(entry('a', 0), entry('b', 5), entry('c', 11, 'success')).findings[0].success,
    null,
  );
});
test('a successful login resets the window even below threshold', () => {
  assert.equal(run(entry('a', 0), entry('b', 1, 'success'), entry('c', 2)).findings.length, 0);
});
test('never merge different accounts or sources', () => {
  const r = run(
    entry('a', 0),
    entry('b', 1, 'failure', 'else'),
    entry('c', 2, 'failure', 'demo', 'b'),
  );
  assert.equal(r.findings.length, 0);
});
test('long bursts form one case until a gap or successful sign-in', () => {
  const r = run(...[0, 1, 2, 6, 12, 13].map((n) => entry(String(n), n)));
  assert.deepEqual(
    r.findings.map((f) => f.failures.length),
    [2, 4],
  );
});
test('the rolling window drops stale failures before counting', () => {
  const rows = [0, 4, 6, 7].map((n) => entry(String(n), n));
  const r = analyse(rows.join('\n'), 3, 5);
  assert.deepEqual(
    r.findings[0].failures.map((e) => e.id),
    ['4', '6', '7'],
  );
});
test('duplicates, conflicting IDs, invalid timestamps and markup cannot inflate findings', () => {
  const r = run(
    entry('a', 0),
    entry('a', 0),
    entry('a', 1),
    'bad JSON',
    entry('b', 2).replace('01-01', '02-31'),
    entry('c', 2, 'failure', '<script>'),
    entry('d', 4).replace('Z', ''),
    'null',
  );
  assert.equal(r.events.length, 1);
  assert.equal(r.rejected.length, 6);
  assert.equal(r.duplicates.length, 1);
  assert.equal(r.findings.length, 0);
});
test('invalid parameters and oversized inputs fail explicitly', () => {
  assert.throws(() => analyse('', 1, 5));
  assert.throws(() => analyse('', 4, 0));
  assert.throws(() => analyse('x'.repeat(1000001)));
  assert.deepEqual(analyse('').findings, []);
});

test('the trigger and the other device are explained without mixing the evidence', () => {
  const { explain } = require('./eventline');
  const r = analyse(sample());
  const { trigger, other } = explain(r.findings[0], r);
  assert.match(trigger, /E104.*4 failures.*2 min 30 s/);
  assert.deepEqual(
    other.map((e) => e.id),
    ['E124'],
  );
  assert.ok(r.findings[0].failures.every((e) => e.source === 'desk-07'));
  assert.match(brief(r.findings[0], r), /Excluded from this sequence: 1 event /);
  assert.equal(explain(r.findings[1], r).other.length, 0);
});

test('a UTF-8 BOM and equivalent UTC timestamps do not lose or double-count events', () => {
  const firstLine = entry('a', 0);
  const r = run('\uFEFF' + firstLine, firstLine.replace('Z', '.000Z'), entry('b', 1));
  assert.deepEqual(r.duplicates, [2]);
  assert.deepEqual(r.rejected, []);
  assert.equal(r.findings[0].failures.length, 2);
  assert.equal(r.findings[0].triggered.id, 'b');
});
