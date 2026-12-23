// Optional offline acceptance test. Run with playwright-core and Edge or Chromium.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const { readFile } = require('node:fs/promises');
const { sample } = require('../eventline/eventline');

async function run() {
  const browser = await chromium.launch({
    headless: true,
    ...(process.env.LAB_EXECUTABLE
      ? { executablePath: process.env.LAB_EXECUTABLE }
      : { channel: process.env.LAB_BROWSER || 'msedge' }),
  });
  try {
    const page = await browser.newPage({ viewport: { width: 1340, height: 960 } });
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('request', (req) => {
      if (/^https?:/.test(req.url())) errors.push('Unexpected network request');
    });
    await page.goto(pathToFileURL(resolve(__dirname, '../index.html')).href);
    const byId = (id) => page.locator('#' + id);
    const click = (id) => byId(id).click();
    const value = (id) => byId(id).innerText();
    const load = async (id, name, body) => {
      const chooser = page.waitForEvent('filechooser');
      await click(id);
      await (await chooser).setFiles({ name, mimeType: 'text/plain', buffer: Buffer.from(body) });
    };
    async function layouts(tab) {
      for (const width of [1340, 1024, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 960 });
        assert.equal(
          await page.evaluate(() => document.body.scrollWidth),
          width,
          tab + ' overflows at ' + width,
        );
        if (process.env.LAB_PREVIEW && [1340, 390].includes(width)) {
          await page.screenshot({
            path: resolve(__dirname, '../docs/' + tab + '-' + width + '.png'),
            fullPage: true,
          });
        }
      }
      await page.setViewportSize({ width: 1340, height: 960 });
    }
    await byId('portfolioName').waitFor();
    await layouts('portfolio');
    assert.match(await value('deskPreview'), /3 of 6 passed/);
    assert.match(await value('eventPreview'), /5 failures/);
    const caseRows = page.locator('#caseRows tr');
    assert.equal(await caseRows.count(), 6);
    await byId('viewChecks').selectOption('changed');
    assert.equal(await caseRows.count(), 2);
    assert.doesNotMatch(await value('caseRows'), /DNS/);
    await byId('viewChecks').selectOption('open');
    assert.equal(await caseRows.count(), 1);
    assert.match(await value('caseRows'), /IPv4 DNS settings/);
    const caseExport = page.waitForEvent('download');
    await click('caseCsv');
    const caseText = await readFile(await (await caseExport).path(), 'utf8');
    assert.equal(caseText.trim().split('\n').length, 7);
    await byId('viewChecks').selectOption('all');
    await page.locator('a[href="#handover-example"]').click();
    await page.waitForFunction(() => document.activeElement.id === 'caseTitle');
    await page.locator('a[href="#deskcheck/IT-1046"]').click();
    await byId('desk').waitFor();
    assert.match(await value('ticketId'), /IT-1046/);
    await click('retest');
    assert.match(await value('retestNote'), /Watch to Investigate/);
    assert.match(await value('checks'), /Was Watch/);
    await click('handover');
    assert.match(await value('content'), /IT-1046[\s\S]*network team/);
    await click('close');
    await click('portfolioTab');
    await click('openEvent');
    await byId('events').waitFor();
    assert.equal(await value('count'), '2');
    await click('portfolioTab');
    await click('openDesk');
    await byId('desk').waitFor();
    assert.equal(await byId('deskTab').getAttribute('aria-current'), 'page');
    assert.equal(await byId('downloadComparison').isVisible(), false);
    assert.equal(await value('pass'), '3 of 6 passed');
    await layouts('deskcheck');
    await click('retest');
    assert.equal(await value('pass'), '6 of 6 passed');
    await click('handover');
    assert.match(await value('content'), /No link -> Up/);
    const download = page.waitForEvent('download');
    await click('save');
    assert.match(await readFile(await (await download).path(), 'utf8'), /IT-1042/);
    await click('close');
    await byId('scenario').selectOption('dns');
    await click('retest');
    assert.equal(await value('pass'), '5 of 6 passed');
    assert.equal(await value('stepTitle'), 'Verify DNS settings');
    const csv = page.waitForEvent('download');
    await click('downloadComparison');
    const result = await csv;
    assert.equal(result.suggestedFilename(), 'IT-1046-comparison.csv');
    assert.equal(caseText, await readFile(await result.path(), 'utf8'));
    assert.match(await readFile(await result.path(), 'utf8'), /"Watch","Investigate","No"/);
    for (const [name, passes] of [
      ['storage', 5],
      ['unknown', 5],
      ['print', 6],
    ]) {
      await byId('scenario').selectOption(name);
      await click('retest');
      assert.equal(await value('pass'), passes + ' of 6 passed');
    }
    const clean = {
      schema: 'deskcheck/1',
      diskFreePct: 40,
      memoryFreePct: 33,
      linkUp: true,
      hasRoute: true,
      hasDns: true,
      spoolerRunning: true,
    };
    await load('importDesk', 'sample.json', JSON.stringify({ ...clean, hasDns: false }));
    await page.getByText('Verify DNS settings', { exact: true }).waitFor();
    await load('retest', 'second.json', JSON.stringify(clean));
    await byId('pass').filter({ hasText: '6 of 6 passed' }).waitFor();
    assert.equal(await byId('downloadComparison').isVisible(), false);
    await load('importDesk', 'invalid.json', '<invalid>');
    await byId('modal').waitFor();
    await click('close');
    assert.equal(await value('pass'), '6 of 6 passed');

    await click('eventTab');
    await byId('events').waitFor();
    assert.equal(await value('count'), '2');
    await layouts('eventline');
    assert.match(await value('caseCountNote'), /2 cases/);
    await page.locator('.reason summary').click();
    assert.match(await value('caseBody'), /E104[\s\S]*2 min 30 s[\s\S]*E124/);
    assert.equal(await page.locator('.triggered').count(), 1);
    assert.equal(
      await page.locator('.triggered td:nth-child(2)').textContent(),
      'E104Threshold met',
    );
    await page.locator('.case').nth(1).click();
    await click('report');
    assert.match(await value('content'), /mia.demo/);
    await click('close');
    await byId('threshold').selectOption('5');
    assert.equal(await value('count'), '1');
    await byId('threshold').selectOption('6');
    assert.equal(await value('count'), '0');
    assert.match(await value('caseCountNote'), /0 cases/);
    assert.equal(await page.locator('.triggered').count(), 0);
    assert.equal(await byId('report').isDisabled(), true);
    await click('resetLog');
    await load('importLog', 'test.jsonl', sample().split('\n').slice(0, 6).join('\n'));
    await byId('total').filter({ hasText: '6 sign-in events' }).waitFor();
    assert.equal(await value('count'), '1');
    await load('importLog', 'bad.jsonl', '{}');
    await byId('modal').waitFor();
    await click('close');
    assert.equal(await value('count'), '1');
    await click('resetLog');
    await click('portfolioTab');
    await byId('portfolioName').waitFor();
    assert.equal(await byId('portfolioTab').getAttribute('aria-current'), 'page');
    assert.match(await value('deskPreview'), /3 of 6 passed/);
    await page.goto(page.url().split('#')[0] + '#deskcheck/IT-1046');
    await byId('desk').waitFor();
    assert.match(await value('ticketId'), /IT-1046/);
    await click('deskTab');
    await byId('ticketId').filter({ hasText: 'IT-1042' }).waitFor();
    assert.deepEqual(errors, []);
    console.log(
      'The portfolio and both projects passed the offline browser checks at five widths.',
    );
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
