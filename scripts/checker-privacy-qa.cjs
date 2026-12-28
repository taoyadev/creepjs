#!/usr/bin/env node
// Exercise the shipped checker in an isolated context. No measurement, event
// or comparison payload may reach a server during these release checks.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require('playwright');

const mode = process.argv[2];
let stage = 'target selection';

async function check() {
  assert.ok(process.env.OPENCLAW_ARTIFACT_DIR);
  const cssOnly = mode === '--canonical-css';
  assert.ok(cssOnly || ['--preview', '--canonical'].includes(mode));
  const live = cssOnly || mode === '--canonical';
  const base = new URL(
    live ? 'https://creepjs.org' : process.env.OPENCLAW_PREVIEW_URL
  );
  if (!live) assert.equal(process.env.OPENCLAW_TARGET_KIND, 'preview');

  stage = 'connect to the work browser';
  const browser = await chromium.connectOverCDP('http://localhost:9222');
  const context = await browser.newContext({
    serviceWorkers: 'block',
    javaScriptEnabled: !cssOnly,
    reducedMotion: 'reduce',
    acceptDownloads: false,
  });
  try {
    await context.addInitScript(() => {
      for (const key of [
        'RTCPeerConnection',
        'webkitRTCPeerConnection',
        'mozRTCPeerConnection',
      ]) {
        Reflect.deleteProperty(window, key);
      }
    });
    let attempts = 0;
    let submissions = 0;
    await context.route('**/*', async (route) => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.pathname === '/v1/stats/uniqueness') attempts++;
      if (url.pathname === '/v1/fingerprint') submissions++;
      if (
        url.origin === base.origin &&
        request.method() === 'GET' &&
        (url.pathname === '/checker' ||
          url.pathname.startsWith('/_next/static/') ||
          url.pathname.startsWith('/fonts/'))
      ) {
        return route.continue();
      }
      return route.abort('blockedbyclient');
    });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    const sheets = [];
    if (cssOnly) {
      page.on('response', (response) => {
        if (response.request().resourceType() === 'stylesheet')
          sheets.push(response);
      });
    }
    stage = 'load checker';
    const response = await page.goto(new URL('/checker', base).href, {
      waitUntil: 'domcontentloaded',
    });
    assert.ok(response?.ok());
    stage = 'check SDK release bytes';
    const sdk = await context.request.get(new URL('/sdk.js', base).href);
    assert.ok(sdk.ok());
    assert.ok(
      (await sdk.body()).equals(
        fs.readFileSync('packages/sdk/dist/creepjs.umd.js')
      )
    );
    console.log('SDK matches the tested bundle.');

    if (cssOnly) {
      stage = 'verify the static checker stylesheet';
      await page.waitForLoadState('load');
      assert.equal(new URL(page.url()).pathname, '/checker');
      assert.equal(attempts, 0);
      assert.equal(submissions, 0);
      assert.ok(await page.locator('#comparison-guide').isVisible());
      assert.ok(!(await page.locator('#scan').isVisible()));
      const html = fs.readFileSync('apps/web/out/checker.html', 'utf8');
      const paths = [
        ...html.matchAll(/href="(\/_next\/static\/css\/[a-f0-9]+\.css)"/g),
      ];
      const local = paths
        .map(([, file]) => fs.readFileSync('apps/web/out' + file))
        .find((file) => file.includes('.collector-grid'));
      assert.ok(local);
      const published = await Promise.all(sheets.map((sheet) => sheet.body()));
      assert.ok(published.some((file) => file.equals(local)));
      console.log(
        'Canonical checker stylesheet matches the tested export with JavaScript disabled.'
      );
      return;
    }
    const panel = page.locator('section[aria-labelledby="population-title"]');
    const compare = panel.getByRole('button', {
      name: 'Compare with population',
      exact: true,
    });
    await compare.waitFor();
    await page
      .locator('#history')
      .getByRole('button', { name: /Select fingerprint record/ })
      .first()
      .waitFor();
    await page.locator('#export-report button').first().waitFor();
    assert.equal(attempts, 0);
    assert.equal(submissions, 0);
    stage = 'local report after refused comparison';
    await compare.click();
    await panel.getByRole('alert').waitFor();
    assert.ok(attempts > 0);
    assert.equal(submissions, 0);
    assert.ok(
      await page
        .getByRole('button', { name: 'Refresh Fingerprint' })
        .isEnabled()
    );
    assert.ok(await page.locator('#export-report button').first().isEnabled());
    console.log(
      'Checker passed: no automatic submissions or comparisons; local report usable after blocked comparison.'
    );
  } finally {
    await context.close();
  }
}

check()
  .then(() => process.exit(0))
  .catch((error) => {
    // Browser errors can contain request URLs and report text.
    console.error(
      'Checker verification failed during ' + stage + ' (' + error.name + ')'
    );
    process.exit(1);
  });
