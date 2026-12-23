'use strict';

// One rule engine for the command line and the offline browser view.
const Eventline = (() => {
  const token = /^[a-zA-Z0-9_.:@-]{1,64}$/;
  const validToken = (value) => typeof value === 'string' && token.test(value);

  function parse(text) {
    if (text.length > 1_000_000) throw Error('File exceeds one million characters.');
    const events = [],
      rejected = [],
      duplicates = [],
      ids = new Map();
    text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .forEach((line, index) => {
        if (!line.trim()) return;
        const number = index + 1;
        let data;
        try {
          data = JSON.parse(line);
        } catch {
          rejected.push({ number, reason: 'Invalid JSON' });
          return;
        }
        const { id, time, user, source, result } = data || {};
        if (![id, user, source].every(validToken) || !['success', 'failure'].includes(result)) {
          rejected.push({ number, reason: 'Invalid identifier or result' });
          return;
        }
        // Require UTC and round-trip the date to reject impossible dates such as 31 April.
        const ms = typeof time === 'string' ? Date.parse(time) : NaN;
        if (
          !Number.isFinite(ms) ||
          !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/.test(time) ||
          new Date(ms).toISOString() !== time.replace(/(T\d{2}:\d{2}:\d{2})Z$/, '$1.000Z')
        ) {
          rejected.push({ number, reason: 'Invalid UTC timestamp' });
          return;
        }
        const event = { id, time, user, source, result, ms };
        // UTC seconds and the same instant written with .000Z represent one event.
        const fingerprint = JSON.stringify([ms, user, source, result]);
        if (ids.has(id)) {
          if (ids.get(id) === fingerprint) duplicates.push(number);
          else rejected.push({ number, reason: 'Conflicting event ID' });
          return;
        }
        ids.set(id, fingerprint);
        events.push(event);
      });
    // Stable sort retains input order when two timestamps match.
    events.sort((a, b) => a.ms - b.ms);
    return { events, rejected, duplicates };
  }

  function analyse(text, threshold = 4, minutes = 5) {
    if (
      !Number.isInteger(threshold) ||
      threshold < 2 ||
      threshold > 20 ||
      !Number.isInteger(minutes) ||
      minutes < 1 ||
      minutes > 60
    ) {
      throw Error('Use 2–20 failures and a window of 1–60 whole minutes.');
    }
    const parsed = parse(text);
    const windowMs = minutes * 60000;
    const groups = new Map(),
      findings = [];
    for (const event of parsed.events) {
      const key = event.user + '|' + event.source;
      if (!groups.has(key)) groups.set(key, { recent: [], alert: null });
      const group = groups.get(key);
      const { recent } = group;
      while (recent.length && event.ms - recent[0].ms > windowMs) recent.shift();
      if (!recent.length) group.alert = null;

      if (event.result === 'success') {
        if (group.alert) group.alert.success = event;
        groups.delete(key);
        continue;
      }
      // After a burst, retain one alert while consecutive failures stay within the window.
      recent.push(event);
      if (group.alert) {
        group.alert.failures.push(event);
      } else if (recent.length >= threshold) {
        group.alert = {
          user: event.user,
          source: event.source,
          triggered: event,
          failures: [...recent],
          success: null,
        };
        findings.push(group.alert);
      }
      // Only the latest threshold events can affect a future trigger.
      if (recent.length >= threshold) recent.shift();
    }
    findings.sort(
      (a, b) => Number(!!b.success) - Number(!!a.success) || b.triggered.ms - a.triggered.ms,
    );
    return { ...parsed, findings, threshold, minutes };
  }

  function explain(item, report) {
    const span = item.triggered.ms - item.failures[0].ms;
    const seconds = (span % 60000) / 1000;
    const elapsed = (span >= 60000 ? Math.floor(span / 60000) + ' min ' : '') + seconds + ' s';
    const start = item.failures[0].ms;
    const end = (item.success || item.failures.at(-1)).ms;
    const other = report.events.filter(
      (e) => e.user === item.user && e.source !== item.source && e.ms >= start && e.ms <= end,
    );
    const trigger =
      item.triggered.id +
      ' met the threshold of ' +
      report.threshold +
      ' failures in ' +
      report.minutes +
      ' min. Time from the first failure to the trigger: ' +
      elapsed +
      '.';
    return { trigger, other };
  }

  function brief(item, report) {
    const evidence = [...item.failures];
    if (item.success) evidence.push(item.success);
    const { trigger, other } = explain(item, report);
    return [
      'Sign-in review | ' + item.user + ' / ' + item.source,
      'Rule: ' +
        report.threshold +
        ' failures in ' +
        report.minutes +
        ' min on the same account and source.',
      'Triggered: ' + item.triggered.time,
      trigger,
      ...(other.length
        ? [
            'Excluded from this sequence: ' +
              other.length +
              ' event' +
              (other.length === 1 ? '' : 's') +
              ' on other sources for this account.',
          ]
        : []),
      ...evidence.map((e) => [e.time, e.id, e.result].join(' | ')),
      '',
      item.success
        ? 'A later sign-in succeeded. Verify the activity through a trusted contact route and check MFA records. Escalate unrecognised access.'
        : 'Review the account with the support team. A stale saved password could explain repeated failures.',
      'This pattern alone does not establish compromise.',
      'Data quality: ' +
        report.rejected.length +
        ' rejected, ' +
        report.duplicates.length +
        (report.duplicates.length === 1 ? ' duplicate.' : ' duplicates.'),
    ].join('\n');
  }

  function sample() {
    // A deliberately shuffled, fictional half-hour. No real accounts or network addresses.
    const rows = [];
    function add(user, source, failures, successes) {
      for (const [result, times] of [
        ['failure', failures],
        ['success', successes],
      ]) {
        for (const clock of times.split(' ').filter(Boolean)) {
          rows.push(
            JSON.stringify({
              id: 'E' + (101 + rows.length),
              time: '2026-04-15T09:' + clock + 'Z',
              user,
              source,
              result,
            }),
          );
        }
      }
    }
    add('sam.demo', 'desk-07', '03:15 03:33 04:04 05:45 06:10', '07:01');
    add('mia.demo', 'tablet-03', '18:02 19:30 20:06 20:57', '');
    add('lee.demo', 'desk-02', '10:15 10:45', '00:05 11:32 21:10 28:35');
    add('kim.demo', 'desk-09', '13:00 16:10 22:14', '01:55 09:16 24:37 29:55');
    add('sam.demo', 'mobile-12', '', '04:11 08:42 14:37 25:00');
    return [...rows, rows[0], '{"id":"E999","result":"unknown"}'].join('\n');
  }
  return { analyse, sample, brief, explain };
})();

if (typeof module !== 'undefined') {
  module.exports = Eventline;
  if (require.main === module) {
    try {
      const [path, count = '4', minutes = '5'] = process.argv.slice(2);
      if (!path) throw Error('Usage: node eventline.js <file.jsonl|--demo> [failures] [minutes]');
      const fs = require('node:fs');
      if (path !== '--demo' && (!fs.statSync(path).isFile() || fs.statSync(path).size > 1_000_000))
        throw Error('Choose a regular file up to 1 MB.');
      const input = path === '--demo' ? Eventline.sample() : fs.readFileSync(path, 'utf8');
      const report = Eventline.analyse(input, Number(count), Number(minutes));
      console.log(JSON.stringify(report, null, 2));
      if (!report.events.length) process.exitCode = 2;
    } catch (error) {
      console.error(error.message);
      process.exitCode = 1;
    }
  }
}
