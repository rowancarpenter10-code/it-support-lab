'use strict';

// Unknown is a first-class result. A missing reading must never turn into a pass.
const Deskcheck = (() => {
  const fields = ['diskFreePct', 'memoryFreePct', 'linkUp', 'hasRoute', 'hasDns', 'spoolerRunning'];
  const states = ['Investigate', 'Watch', 'Unknown', 'Pass'];

  function validate(data) {
    if (!data || data.schema !== 'deskcheck/1') throw Error('Expected a deskcheck/1 snapshot.');
    const clean = { schema: data.schema };
    for (const key of fields) {
      const value = data[key];
      const valid = key.endsWith('Pct')
        ? Number.isFinite(value) && value >= 0 && value <= 100
        : typeof value === 'boolean';
      if (value !== null && !valid)
        throw Error('Check the value for ' + key + ' or use null if unavailable.');
      clean[key] = value;
    }
    return clean;
  }

  function inspect(input) {
    const data = validate(input);
    const results = [];
    function add(key, name, value, state, action) {
      const missing = data[key] === null;
      results.push({
        key,
        name,
        value: missing ? 'Unavailable' : value,
        state: missing ? 'Unknown' : state,
        action: missing ? 'Confirm this reading manually before ruling it out.' : action,
      });
    }
    function percentage(key, label, action) {
      const n = data[key];
      add(key, label, n + '% free', n < 5 ? 'Investigate' : n < 15 ? 'Watch' : 'Pass', action);
    }
    function flag(key, label, yes, no, action) {
      add(key, label, data[key] ? yes : no, data[key] ? 'Pass' : 'Investigate', action);
    }

    flag(
      'linkUp',
      'Network adapter',
      'Up',
      'No link',
      'Check the cable or Wi-Fi connection. Ask if nearby devices are also affected.',
    );
    flag(
      'hasRoute',
      'IPv4 default route',
      'Present',
      'Missing',
      'Confirm the expected network and compare gateway configuration with a working device.',
    );
    flag(
      'hasDns',
      'IPv4 DNS settings',
      'Configured',
      'Missing',
      'Check the approved DNS configuration. Ask whether other applications can resolve names.',
    );
    percentage(
      'diskFreePct',
      'System drive',
      'Review storage usage with the user. Confirm the backup and retention policy before any clean-up.',
    );
    percentage(
      'memoryFreePct',
      'Physical memory',
      'Compare memory use at idle and during the reported slowdown. A single reading may be transient.',
    );
    flag(
      'spoolerRunning',
      'Print spooler',
      'Running',
      'Stopped',
      'Confirm printing is expected on this device. Check the queue and service policy before escalating.',
    );

    // Report downstream observations, but investigate the link first.
    if (data.linkUp === false) {
      for (const row of results.slice(1, 3)) {
        if (row.state === 'Investigate') {
          row.state = 'Watch';
          row.action =
            'Recheck after connectivity returns. This may be a consequence of the lost link.';
        }
      }
    }
    return results.sort((a, b) => states.indexOf(a.state) - states.indexOf(b.state));
  }

  function compare(before, after) {
    const previous = new Map(inspect(before).map((row) => [row.key, row]));
    return inspect(after).map((row) => {
      const old = previous.get(row.key);
      return {
        ...row,
        previous: old.value,
        previousState: old.state,
        changed: old.value !== row.value,
        stateChanged: old.state !== row.state,
      };
    });
  }

  function summary(rows) {
    const count = rows.filter((r) => r.changed).length;
    const changes = rows.filter((r) => r.stateChanged && !r.changed);
    const detail = changes.map(
      (r) =>
        r.name +
        ' stayed at ' +
        r.value +
        ', but the status moved from ' +
        r.previousState +
        ' to ' +
        r.state +
        '.',
    );
    return [count === 1 ? '1 reading changed.' : count + ' readings changed.', ...detail].join(' ');
  }

  function handover(label, before, after, context = {}) {
    const rows = after ? compare(before, after) : inspect(before);
    const open = rows.filter((row) => row.state !== 'Pass');
    return [
      'Deskcheck | ' + label,
      after ? 'Follow-up inspection' : 'Initial inspection',
      ...(context.detail ? ['', 'Reported issue', context.detail] : []),
      ...(after && context.follow ? ['', 'Follow-up', context.follow] : []),
      ...(after ? [summary(rows)] : []),
      '',
      ...rows.map((r) =>
        [r.state, r.name, r.changed ? r.previous + ' -> ' + r.value : r.value].join(' | '),
      ),
      '',
      'Next steps',
      ...new Set(open.map((r) => r.action)),
      'Ask the user to repeat the original task and record the outcome before closing.',
      '',
      'User update',
      context.update ||
        (open.length
          ? 'I need to check a few things. Could you talk me through what happens when you try again?'
          : 'The checks look clear. Could you try the original task again and tell me what happens?'),
    ].join('\n');
  }
  // Only export the six validated readings and fixed labels. No device or ticket identifiers.
  function comparisonCsv(before, after) {
    const rows = compare(before, after).map((row) => [
      row.name,
      row.previous,
      row.value,
      row.previousState,
      row.state,
      row.changed ? 'Yes' : 'No',
    ]);
    const heading = [
      'Check',
      'Before',
      'Retest',
      'Initial status',
      'Retest status',
      'Reading changed',
    ];
    const quote = (value) => '"' + String(value).replaceAll('"', '""') + '"';
    return [heading, ...rows].map((row) => row.map(quote).join(',')).join('\r\n') + '\r\n';
  }

  return { validate, inspect, compare, summary, handover, comparisonCsv };
})();
if (typeof module !== 'undefined') module.exports = Deskcheck;
