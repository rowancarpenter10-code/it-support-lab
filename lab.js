'use strict';

const $ = (id) => document.getElementById(id);
const put = (id, value) => {
  $(id).textContent = value;
};
const icons = {
  overview: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  code: 'm7 7-5 5 5 5m10-10 5 5-5 5M14 4l-4 16',
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  screen: 'M3 4h18v13H3z M12 17v4m-4 0h8 M6 11h3l2-4 3 7 2-3h2',
  chart: 'M3 3v18h18 M8 16v-4m5 4V6m5 10V9',
  external: 'M7 17 18 6M7 6h11v11',
  upload: 'M4 15v5h16v-5 M12 16V4m-5 5 5-5 5 5',
  target: 'M2 12h5m10 0h5M12 2v5m0 10v5 M4 12a8 8 0 1 0 16 0 8 8 0 1 0-16 0 M11 12h2',
  note: 'M5 3h10l4 4v14H5z M14 3v5h5 M9 12h6m-6 4h5',
  lock: 'M5 10h14v11H5z M8 10V7a4 4 0 1 1 8 0v3 M12 15v2',
  close: 'M5 5l14 14M19 5 5 19',
  linkUp: 'M2 8a15 15 0 0 1 20 0M5 12a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 20h.1',
  hasRoute: 'M9 3h6v5H9zM3 16h6v5H3zM15 16h6v5h-6zM12 8v4m-6 4v-4h12v4',
  hasDns: 'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0 M12 3Q4 12 12 21 20 12 12 3M3 12h18',
  diskFreePct: 'M3 14h18v6H3z M3 14l3-9h12l3 9 M7 17h.1 M11 17h.1',
  memoryFreePct: 'M2 6h20v10H2zM6 10v2m4-2v2m4-2v2m4-2v2M5 16v3m4-3v3m6-3v3m4-3v3',
  spoolerRunning: 'M6 8V3h12v5M6 17H3V8h18v9h-3 M6 14h12v7H6z M17 11h1',
  repeat: 'M4 11a8 8 0 0 1 14-5l2 2m0-5v5h-5M20 13A8 8 0 0 1 6 18l-2-2m0 5v-5h5',
};
function icon(name) {
  return (
    '<svg width="18" height="18" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8"><path d="' +
    icons[name] +
    '"/></svg>'
  );
}
document.querySelectorAll('[data-icon]').forEach((el) => {
  el.innerHTML = icon(el.dataset.icon);
});

function showDialog(title, body, filename) {
  put('dialogTitle', title);
  put('content', body);
  $('save').hidden = !filename;
  $('save').onclick = () => download(filename, body);
  $('modal').showModal();
  $('content').scrollTop = 0;
}
$('close').onclick = () => $('modal').close();

function download(filename, data, type = 'text/plain;charset=utf-8') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([data], { type }));
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function pick(accept, onRead) {
  const input = $('upload');
  input.value = '';
  input.accept = accept;
  input.onchange = async () => {
    const file = input.files[0];
    if (!file) return;
    try {
      if (file.size > 1000000) throw Error('Choose a file no larger than 1 MB.');
      onRead(await file.text());
    } catch (e) {
      const hint =
        e instanceof SyntaxError ? 'Choose a valid JSON snapshot from Deskcheck.' : e.message;
      showDialog('Could not load file', hint + ' The current view is unchanged.');
    }
  };
  input.click();
}

// Deskcheck
const baseline = {
  schema: 'deskcheck/1',
  diskFreePct: 42,
  memoryFreePct: 35,
  linkUp: true,
  hasRoute: true,
  hasDns: true,
  spoolerRunning: true,
};
const scenarios = {
  network: {
    id: 'IT-1042',
    update:
      'Your connection is back. Could you open the intranet and send a test email while I’m on the phone?',
    title: 'No network connection',
    detail:
      'A new starter can’t open email or the intranet. Other people in the office are online.',
    before: { linkUp: false, hasRoute: false, hasDns: false },
    after: {},
    follow:
      'The network link is back. The route and DNS settings are now present. Confirm email and the intranet both work.',
  },
  dns: {
    id: 'IT-1046',
    update:
      'Your laptop’s connected again, but I know you still can’t open the site. I’ll ask the network team to check a setting. When would be a good time to call you back?',
    title: 'The intranet still won’t open',
    detail:
      'A laptop has lost its connection. The caller needs the intranet and other staff can still reach it.',
    before: { linkUp: false, hasRoute: false, hasDns: false },
    after: { hasDns: false },
    follow:
      'The connection and route are back. DNS settings are still missing. The caller still cannot open the intranet.',
  },
  storage: {
    id: 'IT-1043',
    update:
      'There’s more space on the drive now. Can we try sharing your screen again so I can check how much memory the laptop is using?',
    title: 'Laptop slows down during calls',
    detail:
      'A laptop stalls when the user shares their screen. The same meeting runs normally on a second device.',
    before: { diskFreePct: 3, memoryFreePct: 9 },
    after: { diskFreePct: 22, memoryFreePct: 9 },
    follow:
      'Storage has recovered. Memory is still low during calls, so reproduce the slowdown and collect another reading.',
  },
  print: {
    id: 'IT-1044',
    update:
      'The print service is running again. Can we check that a test page comes out on the right printer?',
    title: 'Documents stuck in the queue',
    detail: 'A shared printer works for other users. On one PC, documents stay in the queue.',
    before: { spoolerRunning: false },
    after: {},
    follow:
      'The spooler is running again. Confirm that an approved test page reaches the expected printer.',
  },
  unknown: {
    id: 'IT-1045',
    update:
      'The laptop is running low on memory. Could you show me what you had open when it last froze?',
    title: 'An incomplete remote check',
    detail:
      'A customer reports intermittent freezes. The first inspection returned only some of the readings.',
    before: { diskFreePct: null, memoryFreePct: null },
    after: { memoryFreePct: 4 },
    follow:
      'A new reading shows very little free memory. The missing evidence changed the priority.',
  },
  file: {
    id: 'Local file',
    title: 'Local workstation snapshot',
    detail:
      'Review these readings against the reported symptoms. Choose a second snapshot to compare the same device.',
  },
};
let active, before, after;
const explanations = {
  linkUp: 'An active adapter is available. A link alone cannot confirm internet access.',
  hasRoute: 'An active adapter has a default IPv4 route. Reachability still needs confirmation.',
  hasDns: 'An active adapter has a configured IPv4 DNS server. No name resolution was attempted.',
  diskFreePct: 'At least 15% of the system drive is available.',
  memoryFreePct: 'At least 15% of physical memory was available at capture time.',
  spoolerRunning:
    'The local spooler is running. This check does not inspect the printer or the queue.',
};

function setScenario(key, data) {
  active = scenarios[key];
  before = data || { ...baseline, ...active.before };
  after = null;
  $('scenario').value = key;
  drawDesk();
}
function drawDesk() {
  const local = active === scenarios.file;
  const rows = after ? Deskcheck.compare(before, after) : Deskcheck.inspect(before);
  const passes = rows.filter((r) => r.state === 'Pass').length;
  put(
    'ticketId',
    (local ? 'Private inspection' : 'Sample ticket  /  ' + active.id) +
      (after ? '  ·  Follow-up' : '  ·  Initial check'),
  );
  put('ticketTitle', active.title);
  put('ticketBody', after && !local ? active.follow : active.detail);
  put('pass', passes + ' of ' + rows.length + ' passed');
  $('retestNote').hidden = !after;
  put('retestNote', after ? Deskcheck.summary(rows) : '');
  // Only validated numbers, built-in statuses and static text enter this markup.
  $('checks').innerHTML = rows
    .map(
      (r) =>
        '<details><summary class="result"><span class="name"><span class="tile">' +
        icon(r.key) +
        '</span>' +
        r.name +
        '</span><span class="reading">' +
        r.value +
        (r.changed
          ? '<small>Was ' + r.previous + '</small>'
          : r.stateChanged
            ? '<small>Was ' + r.previousState + '</small>'
            : '') +
        '</span><span class="tag ' +
        r.state +
        '">' +
        r.state +
        '</span></summary><p>' +
        (r.state === 'Pass' ? explanations[r.key] : r.action) +
        '</p></details>',
    )
    .join('');
  $('downloadComparison').hidden = !after || local;
  const top = rows[0];
  put('stepLabel', after ? 'Follow-up' : 'Next action');
  const titles = {
    linkUp: 'Check the connection first',
    hasRoute: 'Check the gateway',
    hasDns: 'Verify DNS settings',
    diskFreePct: 'Review disk usage',
    memoryFreePct: 'Check memory use',
    spoolerRunning: 'Check the print service',
  };
  put(
    'stepTitle',
    passes === 6
      ? 'Verify with the user'
      : top.state === 'Unknown'
        ? 'Collect missing readings'
        : titles[top.key],
  );
  put(
    'advice',
    passes === 6
      ? 'All six checks passed. Ask the user to repeat the original task before closing the ticket.'
      : top.action,
  );
  $('retest').innerHTML =
    icon('repeat') +
    (after ? 'Back to initial check' : local ? 'Load follow-up JSON' : 'Compare sample retest');
  put(
    'status',
    active.title + '. ' + passes + ' of 6 checks passed. ' + $('stepTitle').textContent,
  );
}
$('scenario').onchange = (e) => setScenario(e.target.value);
$('retest').onclick = () => {
  if (after) {
    after = null;
    drawDesk();
    return;
  }
  if (active === scenarios.file) {
    pick('.json', (text) => {
      after = Deskcheck.validate(JSON.parse(text));
      drawDesk();
    });
  } else {
    after = { ...baseline, ...active.after };
    drawDesk();
  }
};
$('importDesk').onclick = () =>
  pick('.json', (text) => setScenario('file', Deskcheck.validate(JSON.parse(text))));
$('handover').onclick = () =>
  showDialog(
    'Ticket handover',
    Deskcheck.handover(
      active.id + ' / ' + active.title,
      before,
      after,
      active === scenarios.file
        ? {}
        : {
            detail: active.detail,
            follow: active.follow,
            update: after ? active.update : undefined,
          },
    ),
    'deskcheck.local.txt',
  );
$('downloadComparison').onclick = () => {
  if (!after || active === scenarios.file) return;
  download(
    active.id + '-comparison.csv',
    Deskcheck.comparisonCsv(before, after),
    'text/csv;charset=utf-8',
  );
};
$('downloadDesk').onclick = () =>
  download('sample.json', JSON.stringify({ ...baseline, ...scenarios.network.before }, null, 2));

// Eventline
let rawLog, report, selected, isDemo, page;
const pageSize = 6;
function loadLog(text, demo) {
  const result = Eventline.analyse(text, Number($('threshold').value), Number($('minutes').value));
  if (!result.events.length)
    throw Error('No valid events. Use the sample JSONL format with one event per line.');
  rawLog = text;
  isDemo = demo;
  report = result;
  selected = page = 0;
  put('logLabel', demo ? 'Sample activity  /  UTC' : 'Local activity  /  UTC');
  put(
    'total',
    report.events.length + (report.events.length === 1 ? ' sign-in event' : ' sign-in events'),
  );
  put('count', report.findings.length);
  const total = report.findings.length;
  put(
    'caseCountNote',
    total +
      (total === 1 ? ' case meets ' : ' cases meet ') +
      'the rule of ' +
      report.threshold +
      ' failures in ' +
      report.minutes +
      ' min.',
  );
  put(
    'dataSummary',
    'Data quality · ' +
      report.rejected.length +
      ' rejected · ' +
      report.duplicates.length +
      ' duplicate' +
      (report.duplicates.length === 1 ? '' : 's'),
  );
  put(
    'quality',
    [
      ...report.rejected.slice(0, 6).map((r) => 'Line ' + r.number + ' — ' + r.reason + '.'),
      ...report.duplicates.slice(0, 6).map((n) => 'Line ' + n + ' — duplicate ID.'),
      'Up to six examples per issue are shown.',
    ].join(' '),
  );
  drawChart();
  drawFindings();
  put('status', report.findings.length + ' cases for review.');
}

function drawChart() {
  const list = report.events;
  const start = list[0].ms,
    end = list.at(-1).ms;
  const bins = Array.from({ length: 30 }, () => ({ success: 0, failure: 0 }));
  for (const e of list) {
    const index = Math.floor((30 * (e.ms - start)) / (end - start + 1));
    bins[index][e.result]++;
  }
  const scale = 86 / Math.max(...bins.map((b) => b.failure + b.success));
  const stamp = (ms) => new Date(ms).toISOString().slice(0, 19).replace('T', ' ');
  const bars = bins.map((bin, i) => {
    const ok = bin.success * scale,
      fail = bin.failure * scale;
    const time = stamp(start + Math.ceil((i * (end - start + 1)) / 30));
    return (
      '<g transform="translate(' +
      (i * 32 + 4) +
      ' 0)"><title>' +
      time +
      ' UTC · ' +
      bin.success +
      ' successes, ' +
      bin.failure +
      ' failures</title><rect y="' +
      (90 - ok) +
      '" rx="2" width="24" height="' +
      ok +
      '" fill="#58ebc2"/><rect y="' +
      (90 - ok - fail) +
      '" rx="2" width="24" height="' +
      fail +
      '" fill="#ffad74"/></g>'
    );
  });
  const successes = list.filter((e) => e.result === 'success').length;
  $('chart').innerHTML =
    '<svg role="img" aria-label="' +
    successes +
    ' successes and ' +
    (list.length - successes) +
    ' failures over 30 equal time intervals" viewBox="0 0 960 90" preserveAspectRatio="none">' +
    '<path d="M0 1H960M0 31H960M0 61H960" stroke="#518489" stroke-dasharray="3 5" opacity=".6"/>' +
    bars.join('') +
    '</svg>';
  put('from', stamp(start));
  put('to', stamp(end));
}

function pager(node, pageNumber, total, change) {
  if (total <= pageSize) return;
  const bar = document.createElement('div');
  bar.className = 'pager';
  const pages = Math.ceil(total / pageSize);
  bar.innerHTML =
    '<button>Previous</button><span>' +
    (pageNumber + 1) +
    ' / ' +
    pages +
    '</span><button>Next</button>';
  bar.firstChild.disabled = pageNumber === 0;
  bar.lastChild.disabled = pageNumber + 1 === pages;
  bar.firstChild.onclick = () => change(pageNumber - 1);
  bar.lastChild.onclick = () => change(pageNumber + 1);
  node.append(bar);
}
function drawFindings() {
  const list = $('findings');
  list.replaceChildren();
  $('report').disabled = !report.findings.length;
  if (!report.findings.length) {
    list.innerHTML =
      '<p class="empty">No matching bursts. Try a lower threshold or a longer window.</p>';
    $('caseBody').innerHTML =
      '<p class="empty">No cases meet this rule. Other patterns may still need review.</p>';
    return;
  }
  report.findings.slice(page * pageSize, (page + 1) * pageSize).forEach((item, i) => {
    const index = i + page * pageSize;
    const el = document.createElement('button');
    el.className = 'case';
    el.setAttribute('aria-pressed', selected === index);
    el.innerHTML =
      '<b></b>' +
      (item.success
        ? '<span class="tag Investigate">Verify</span>'
        : '<span class="tag Watch">Review</span>') +
      '<small></small>';
    el.querySelector('b').textContent = item.user;
    el.querySelector('small').textContent =
      item.source +
      '  ·  ' +
      item.failures.length +
      ' failures' +
      (item.success ? ' then success' : '');
    el.onclick = () => {
      selected = index;
      list
        .querySelectorAll('.case')
        .forEach((button) => button.setAttribute('aria-pressed', el === button));
      drawEvidence(0);
      put('status', 'Showing evidence for ' + item.user);
    };
    list.append(el);
  });
  pager(list, page, report.findings.length, (next) => {
    page = next;
    selected = page * pageSize;
    drawFindings();
  });
  drawEvidence(0);
}
function drawEvidence(number) {
  const item = report.findings[selected];
  const rows = item.success ? [...item.failures, item.success] : item.failures;
  const body = $('caseBody');
  body.innerHTML =
    '<div class="insight"><h3></h3><p></p></div>' +
    '<table><thead><tr><th>Time (UTC)</th><th>Event ID</th><th>Outcome</th></tr></thead><tbody></tbody></table>';
  body.querySelector('h3').textContent = item.user + ' / ' + item.source;
  body.querySelector('p').textContent = item.success
    ? 'A sign-in succeeded after repeated failures. Confirm the activity with the user and review MFA records before drawing conclusions.'
    : 'No matching success followed within the window. Check for stale saved details or a recent password change.';
  const { trigger, other } = Eventline.explain(item, report);
  const explanation = document.createElement('details');
  explanation.className = 'reason';
  const label = document.createElement('summary');
  label.textContent = 'Why this case was flagged';
  const note = document.createElement('p');
  note.textContent = trigger;
  explanation.append(label, note);
  if (other.length) {
    const excluded = document.createElement('p');
    const example = other[0];
    excluded.textContent =
      example.id +
      ' at ' +
      example.time.slice(11, -1) +
      ' UTC belongs to the same account on ' +
      example.source +
      '. It stays separate because the source is different.';
    explanation.append(excluded);
  }
  body.querySelector('.insight').append(explanation);
  const sameDate = rows[0].time.slice(0, 10) === rows.at(-1).time.slice(0, 10);
  const caption = body.querySelector('table').createCaption();
  caption.textContent = 'Sign-in evidence for ' + item.user + ' on ' + item.source;
  caption.className = 'sr';
  for (const event of rows.slice(number * pageSize, (number + 1) * pageSize)) {
    const tr = body.querySelector('tbody').insertRow();
    tr.insertCell().textContent = event.time.slice(sameDate ? 11 : 0, -1).replace('T', ' ');
    const identifier = tr.insertCell();
    identifier.textContent = event.id;
    if (event === item.triggered) {
      tr.className = 'triggered';
      const marker = document.createElement('small');
      marker.textContent = 'Threshold met';
      identifier.append(marker);
    }
    tr.insertCell().innerHTML =
      event.result === 'failure'
        ? '<span class="tag Investigate">Failure</span>'
        : '<span class="tag">Success</span>';
  }
  pager(body, number, rows.length, drawEvidence);
}
$('resetLog').onclick = () => {
  $('threshold').value = '4';
  $('minutes').value = '5';
  loadLog(Eventline.sample(), true);
};
$('threshold').onchange = $('minutes').onchange = () => loadLog(rawLog, isDemo);
$('importLog').onclick = () => pick('.jsonl,.ndjson,.txt', (text) => loadLog(text, false));
$('sampleLog').onclick = () => download('sample.jsonl', Eventline.sample() + '\n');
$('report').onclick = () =>
  showDialog(
    'Case notes',
    Eventline.brief(report.findings[selected], report),
    'eventline.local.txt',
  );

// Portfolio previews use the built-in samples exclusively, even after a local import.
function drawPortfolio() {
  const network = scenarios.network;
  for (const [label, snapshot] of [
    ['Initial', network.before],
    ['Retest', network.after],
  ]) {
    const rows = Deskcheck.inspect({ ...baseline, ...snapshot });
    const passed = rows.filter((row) => row.state === 'Pass').length;
    const line = document.createElement('div');
    line.className = 'passLine';
    const pieces = rows.map((_, i) => (i < passed ? '<i class="ok"></i>' : '<i></i>')).join('');
    line.innerHTML =
      '<span>' +
      label +
      '</span><div aria-hidden="true">' +
      pieces +
      '</div><b>' +
      passed +
      ' of ' +
      rows.length +
      ' passed</b>';
    $('deskPreview').append(line);
  }
  const first = Eventline.analyse(Eventline.sample()).findings[0];
  const sequence = [...first.failures, ...(first.success ? [first.success] : [])];
  const plot = document.createElement('div');
  plot.className = 'sequence';
  for (const event of sequence) {
    const marker = document.createElement('div');
    const success = event.result === 'success';
    marker.className = success ? 'succeeded' : 'failed';
    const time = event.time.slice(11, 19);
    marker.innerHTML =
      '<i aria-hidden="true">' + (success ? '✓' : '×') + '</i><span>' + time + '</span>';
    marker.setAttribute('role', 'img');
    marker.setAttribute('aria-label', time + ' UTC, ' + event.result);
    plot.append(marker);
  }
  $('eventPreview').append(plot);
  const caption = document.createElement('div');
  caption.className = 'sequenceCaption';
  caption.textContent =
    first.failures.length +
    ' failures' +
    (first.success ? ' then a success' : '') +
    ' on one device';
  $('eventPreview').append(caption);
}

// Keep the interview example separate from imported files and the active ticket.
function setupHandover() {
  const sample = scenarios.dns;
  const first = { ...baseline, ...sample.before };
  const last = { ...baseline, ...sample.after };
  const checks = Deskcheck.compare(first, last);
  const filters = {
    all: () => true,
    changed: (row) => row.changed,
    open: (row) => row.state === 'Investigate',
  };
  const notes = {
    all: 'Five of six checks pass. Try “Changed readings” to see which checks recovered.',
    changed:
      'Only two readings changed. This view hides the missing DNS settings. Choose “Needs investigation” to see why the ticket stays open.',
    open: 'The DNS reading stayed at Missing, but its status went from Watch to Investigate when the connection returned.',
  };
  function update() {
    const view = $('viewChecks').value;
    const body = $('caseRows');
    body.replaceChildren();
    for (const row of checks.filter(filters[view])) {
      const tr = body.insertRow();
      if (row.state !== 'Pass') tr.className = 'attention';
      for (const text of [row.name, row.value, row.state]) tr.insertCell().textContent = text;
    }
    put('caseNote', notes[view]);
  }
  $('viewChecks').onchange = update;
  $('caseCsv').onclick = () =>
    download(
      sample.id + '-comparison.csv',
      Deskcheck.comparisonCsv(first, last),
      'text/csv;charset=utf-8',
    );
  update();
}

const pages = {
  portfolio: ['portfolio', 'Rowan Carpenter · IT support portfolio'],
  deskcheck: ['desk', 'Deskcheck · Support Lab'],
  eventline: ['events', 'Eventline · Support Lab'],
};
function navigate(event) {
  const hash = location.hash.slice(1);
  const handoff = hash === 'handover-example';
  const example = hash === 'deskcheck/IT-1046';
  const key = example ? 'deskcheck' : Object.hasOwn(pages, hash) ? hash : 'portfolio';
  if (example) setScenario('dns');
  else if (
    key === 'deskcheck' &&
    (active === scenarios.dns || event?.oldURL?.endsWith('#deskcheck/IT-1046'))
  ) {
    setScenario('network');
  }
  for (const [name, [section]] of Object.entries(pages)) {
    $(section).hidden = key !== name;
    const link = document.querySelector('nav a[href="#' + name + '"]');
    if (key === name) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = pages[key][1];
  const target = handoff ? $('caseTitle') : $(pages[key][0]).querySelector('h1');
  if (event) {
    target.tabIndex = -1;
    target.focus({ preventScroll: true });
  }
  put(
    'status',
    key === 'eventline'
      ? $('total').textContent
      : key === 'deskcheck'
        ? $('ticketTitle').textContent + '. ' + $('pass').textContent
        : '',
  );
  if (handoff) $('handover-example').scrollIntoView();
  else window.scrollTo(0, 0);
}
setScenario('network');
loadLog(Eventline.sample(), true);
drawPortfolio();
setupHandover();
window.addEventListener('hashchange', navigate);
navigate();
