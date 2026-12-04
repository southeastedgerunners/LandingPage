#!/usr/bin/env node
// Headless browser checks on the built site: phone menu, intake sheet, broken demo state, sample dates.
// Run `npm run smoke` (builds first). Always headless with the GPU off.
// Viewports are emulated in Chromium; this is not a real phone, Safari or Firefox.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { chromium } from 'playwright-core';

const root = resolve(import.meta.dirname, '..');
const port = Number(process.env.SMOKE_PORT ?? 4510);
const origin = `http://127.0.0.1:${port}`;
const PHONE_WIDTHS = [320, 390, 768];

function headlessShell() {
  if (process.env.HEADLESS_SHELL) return process.env.HEADLESS_SHELL;
  const cache = join(homedir(), '.cache/ms-playwright');
  const found = (existsSync(cache) ? readdirSync(cache) : [])
    .filter((name) => /^chromium_headless_shell-\d+$/.test(name))
    .sort((a, b) => Number(b.split('-')[1]) - Number(a.split('-')[1]))
    .map((name) => join(cache, name, 'chrome-headless-shell-linux64/chrome-headless-shell'))
    .find(existsSync);
  if (!found) throw new Error('No headless Chromium found. Set HEADLESS_SHELL to its path.');
  return found;
}

const failures = [];
let passed = 0;
function check(ok, label, detail = '') {
  if (ok) passed += 1;
  else failures.push(label);
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label}${detail ? ` (${detail})` : ''}`);
}

/** Runs a group of checks; a group that throws (say, a blank page with nothing to click) counts as a failure. */
async function group(label, run) {
  try {
    await run();
  } catch (error) {
    check(false, label, error.message.split('\n')[0]);
  }
}

async function startPreview() {
  const server = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--host', '127.0.0.1', '--port', String(port), '--strictPort'], {
    cwd: root,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  let output = '';
  server.stdout.on('data', (chunk) => { output += chunk; });
  server.stderr.on('data', (chunk) => { output += chunk; });
  for (let i = 0; i < 100; i += 1) {
    if (server.exitCode !== null) throw new Error(`vite preview exited: ${output}`);
    try {
      if ((await fetch(origin)).ok) return server;
    } catch {
      // not listening yet
    }
    await new Promise((r) => setTimeout(r, 100));
  }
  server.kill();
  throw new Error(`vite preview did not start on ${port}: ${output}`);
}

/** Resolves once the page has stopped scrolling for a moment, so a smooth scroll has finished. */
function scrollSettled(page) {
  return page.evaluate(
    () =>
      new Promise((done) => {
        let last = -1;
        let still = 0;
        const tick = () => {
          still = window.scrollY === last ? still + 1 : 0;
          last = window.scrollY;
          if (still >= 10) done();
          else requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }),
  );
}

async function newPage(browser, width, height = 800) {
  // Normal motion, so a menu jump runs the smooth scroll that used to overshoot.
  const context = await browser.newContext({
    viewport: { width, height },
    isMobile: width <= 430,
    hasTouch: width <= 430,
    reducedMotion: 'no-preference',
  });
  context.setDefaultTimeout(5000);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return { page, context, errors };
}

/** Gives the page up to 5 s to reach a state, then moves on, so a page that never gets there fails a check, not a wait. */
async function settle(page, reached) {
  await page.waitForFunction(reached, null, { timeout: 5000 }).catch(() => {});
}

const activeLabel = (page) => page.evaluate(() => document.activeElement?.textContent?.trim() ?? '');

async function menuChecks(browser, width) {
  const { page, context, errors } = await newPage(browser, width);
  await page.goto(`${origin}/`);
  const menu = page.getByRole('button', { name: 'Menu' });
  const firstLink = await page.locator('#site-nav a').first().textContent();

  await menu.click();
  await page.keyboard.press('Tab');
  check((await activeLabel(page)) === firstLink, `${width}px: Tab after opening the menu reaches "${firstLink}"`, `focused "${await activeLabel(page)}"`);

  await page.locator('#main h1').click();
  await page.keyboard.press('Escape');
  const closed = (await page.locator('#site-menu-button').getAttribute('aria-expanded')) === 'false';
  const focusedButton = await page.evaluate(() => document.activeElement?.id === 'site-menu-button');
  check(closed && focusedButton, `${width}px: Escape with focus in the page closes the menu and focuses Menu`);

  for (const [from, label, id] of [
    ['/', 'How it works', 'how-it-works'],
    ['/privacy', 'Services', 'services'],
  ]) {
    await page.goto(`${origin}${from}`);
    await page.getByRole('button', { name: 'Menu' }).click();
    await page.locator('#site-nav').getByRole('link', { name: label }).click();
    await page.waitForURL(`**/#${id}`);
    await scrollSettled(page);
    const { section, heading } = await page.evaluate((sectionId) => {
      const el = document.getElementById(sectionId);
      return { section: el.getBoundingClientRect().top, heading: el.querySelector('h2').getBoundingClientRect().top };
    }, id);
    check(Math.abs(heading) <= 8,
      `${width}px: menu link "${label}" from ${from} lands with the heading at the top (±8px)`,
      `section top ${section.toFixed(1)}px, heading top ${heading.toFixed(1)}px`);
  }
  check(errors.length === 0, `${width}px: no page errors in the menu checks`, errors.join('; '));
  await context.close();
}

async function desktopTabOrder(browser) {
  const { page, context } = await newPage(browser, 1280);
  await page.goto(`${origin}/`);
  // React renders after the load event; a Tab pressed before the header exists lands on the body.
  await page.getByRole('link', { name: 'Skip to content' }).waitFor({ state: 'attached' });
  const stops = [];
  for (let i = 0; i < 8; i += 1) {
    await page.keyboard.press('Tab');
    stops.push(await activeLabel(page));
  }
  const expected = ['Skip to content', 'SouthEast EdgeRunners', 'Services', 'How it works', 'Sample sites', 'About', 'Demo Lab', 'Request a Call'];
  check(JSON.stringify(stops) === JSON.stringify(expected), '1280px: header tab order is skip link, logo, links, Request a Call', stops.join(' > '));
  await context.close();
}

/**
 * Scrolls the intake sheet through its whole height. At each step, a field that reaches the close
 * button's row must be hidden there (by the bar), not showing beside or under the button.
 */
async function intakeSheetChecks(browser, width) {
  const { page, context, errors } = await newPage(browser, width);
  await page.goto(`${origin}/`);
  await page.getByRole('button', { name: /intake form/i }).first().click();
  const dialog = page.getByRole('dialog', { name: 'Free Business Intake' });
  await dialog.waitFor();
  const exposed = await dialog.evaluate(async (sheet) => {
    const close = sheet.querySelector('.modal__close');
    const fields = [...sheet.querySelectorAll('input:not([type="hidden"]), textarea, .consent label')].filter(
      (field) => field.getClientRects().length > 0,
    );
    const found = [];
    for (let top = 0; top <= sheet.scrollHeight; top += 24) {
      sheet.scrollTop = top;
      await new Promise((r) => requestAnimationFrame(r));
      const button = close.getBoundingClientRect();
      for (const field of fields) {
        const box = field.getBoundingClientRect();
        const bandTop = Math.max(box.top, button.top);
        const bandBottom = Math.min(box.bottom, button.bottom);
        if (bandBottom - bandTop < 2) continue;
        const y = (bandTop + bandBottom) / 2;
        for (const x of [box.left + 4, Math.min(box.right, button.left) - 4]) {
          const hit = document.elementFromPoint(x, y);
          if (hit && (hit === field || field.contains(hit))) found.push(`${field.name || field.tagName} at scroll ${sheet.scrollTop}`);
        }
      }
    }
    return [...new Set(found)];
  });
  check(exposed.length === 0, `${width}px: no intake field shows beside the pinned close button while scrolling`, exposed.slice(0, 3).join(', '));
  check(errors.length === 0, `${width}px: no page errors in the intake sheet`, errors.join('; '));
  await context.close();
}

/** A tab whose saved demo is broken, and a browser where the demo itself can't run, both keep the site. */
async function brokenDemoChecks(browser) {
  const { page, context, errors } = await newPage(browser, 390);
  await page.goto(`${origin}/`);
  await page.evaluate(() => sessionStorage.setItem('edgerunners-demo-lab', '{"version":1,"leads":[null]}'));
  await page.goto(`${origin}/demo-lab`);
  await settle(page, () => document.body.textContent.includes('Dana Whitt'));
  const ownerTab = page.getByRole('tab', { name: /Owner/ });
  if (await ownerTab.count()) await ownerTab.click();
  const seeded = await page.getByText('Dana Whitt').first().isVisible();
  const headings = await page.getByRole('heading', { level: 1 }).allTextContents();
  check(seeded && headings[0] === 'Try the software before you talk to us.',
    '390px: a saved demo of {"version":1,"leads":[null]} loads the sample leads, not a blank page',
    `sample lead visible: ${seeded}, h1: ${JSON.stringify(headings)}`);
  check(errors.length === 0, '390px: no page errors with the broken saved demo', errors.join('; '));
  await context.close();

  // Over plain http on a LAN address, crypto.randomUUID is missing; the demo can't render there.
  const broken = await newPage(browser, 390);
  await broken.page.addInitScript(() => { delete Crypto.prototype.randomUUID; });
  await broken.page.goto(`${origin}/demo-lab`);
  await settle(broken.page, () => document.body.textContent.includes('demo stopped working'));
  const fallback = await broken.page.getByRole('alert').filter({ hasText: 'demo stopped working' }).isVisible();
  const startOver = await broken.page.getByRole('button', { name: 'Start over' }).isVisible();
  const header = await broken.page.getByRole('button', { name: 'Menu' }).isVisible();
  check(fallback && startOver && header, '390px: a demo that fails to render shows Start over and keeps the rest of the site',
    `alert: ${fallback}, Start over: ${startOver}, header: ${header}`);
  await broken.context.close();
}

/** Elements inside the Demo Lab whose box runs past the demo's right edge or the screen's. */
function overflowingDemo(page) {
  return page.evaluate(() => {
    const lab = document.querySelector('.lab');
    const edge = Math.min(lab.getBoundingClientRect().right, document.documentElement.clientWidth) + 1;
    const wide = [...lab.querySelectorAll('*')].filter((el) => el.getBoundingClientRect().right > edge);
    return {
      pageScrolls: document.documentElement.scrollWidth > document.documentElement.clientWidth,
      wide: wide.map((el) => `${el.tagName.toLowerCase()}.${el.className} ${Math.round(el.getBoundingClientRect().right - edge)}px`),
    };
  });
}

/** One unbroken word in every field the demo shows back, at the longest length each field accepts. */
async function longWordChecks(browser) {
  const { page, context, errors } = await newPage(browser, 390);
  await page.goto(`${origin}/demo-lab`);
  const form = page.getByRole('form', { name: /Blackbriar quote request/ });
  await form.getByLabel('Name', { exact: true }).fill('W'.repeat(120));
  await form.getByLabel('Mobile number').fill('6065550142');
  await form.getByLabel(/^Email/).fill(`${'e'.repeat(120)}@example.com`);
  await form.getByLabel('Vehicle').fill('V'.repeat(120));
  await form.locator('.bb__choice').first().click();
  await form.getByLabel(/^Anything we should know/).fill('M'.repeat(2000));
  await form.getByRole('button', { name: 'Request a quote' }).click();
  await settle(page, () => document.body.textContent.includes('We have your request'));
  const thanks = await overflowingDemo(page);
  check(!thanks.pageScrolls && thanks.wide.length === 0, '390px: long unbroken words stay inside the Demo Lab on the thank-you screen',
    thanks.wide.slice(0, 3).join(', ') || (thanks.pageScrolls ? 'page scrolls sideways' : ''));

  // Dispatched clicks: on a page that overflows, Playwright's click waits out its timeout and the desk check never runs.
  await page.getByRole('button', { name: 'See the owner’s view' }).dispatchEvent('click');
  await page.getByLabel('Add a note').fill('N'.repeat(1000));
  await page.getByRole('button', { name: 'Save note' }).dispatchEvent('click');
  await settle(page, () => document.body.textContent.includes('N'.repeat(1000)));
  const desk = await overflowingDemo(page);
  check(!desk.pageScrolls && desk.wide.length === 0, '390px: long unbroken words stay inside the owner desk',
    desk.wide.slice(0, 3).join(', ') || (desk.pageScrolls ? 'page scrolls sideways' : ''));
  check(errors.length === 0, '390px: no page errors with long words in the Demo Lab', errors.join('; '));
  await context.close();
}

/** The Privacy Policy says the site sets no cookies and loads no tracking: every page and sample, checked in one browser. */
async function noCookiesOrThirdPartiesChecks(browser) {
  const samples = readdirSync(join(root, 'public/samples')).filter((name) => existsSync(join(root, 'public/samples', name, 'index.html')));
  const paths = ['/', '/privacy', '/terms', '/contact', '/quick-contact', '/demo-lab', '/samples/', ...samples.map((name) => `/samples/${name}/`)];
  const { page, context } = await newPage(browser, 1280);
  const offOrigin = new Set();
  page.on('request', (request) => {
    const url = new URL(request.url());
    if (!['data:', 'blob:'].includes(url.protocol) && url.origin !== origin) offOrigin.add(url.origin);
  });
  for (const path of paths) {
    await page.goto(`${origin}${path}`, { waitUntil: 'networkidle' });
  }
  const cookies = await context.cookies();
  const documentCookies = await page.evaluate(() => document.cookie);
  check(cookies.length === 0 && documentCookies === '', `${paths.length} pages set no cookies`, cookies.map((c) => c.name).join(', '));
  check(offOrigin.size === 0, `${paths.length} pages request nothing from another origin`, [...offOrigin].join(', '));
  await context.close();
}

/** The four samples that used to hard-code dates, opened on a fixed later day: they run and show that day's dates. */
async function sampleDateChecks(browser) {
  const expected = {
    'salon-1': ['.today-date', 'Wednesday, Mar 10'],
    'salon-2': ['.field--day .field-aside', 'March'],
    'farm-1': ['.entry-head', 'Week of Mar 8'],
    'farm-2': ['.date-row__date', 'Mar 13'],
  };
  for (const [sample, [selector, text]] of Object.entries(expected)) {
    const { page, context, errors } = await newPage(browser, 390);
    await page.clock.setFixedTime(new Date(2027, 2, 10, 11, 0));
    await page.goto(`${origin}/samples/${sample}/`);
    const shown = await page.locator(selector).first().textContent();
    check(shown.includes(text) && errors.length === 0, `390px: ${sample} on 2027-03-10 shows "${text}"`, `shows "${shown.trim()}"${errors.length ? `; errors: ${errors.join('; ')}` : ''}`);
    await context.close();
  }

  // At 1 pm on a Wednesday only 3:45 is still ahead; the hidden times must not show.
  const { page, context } = await newPage(browser, 390);
  await page.clock.setFixedTime(new Date(2027, 2, 10, 13, 0));
  await page.goto(`${origin}/samples/salon-1/`);
  const visible = await page.locator('.today-chips label').evaluateAll((labels) =>
    labels.filter((label) => label.getClientRects().length > 0).map((label) => label.textContent.trim()));
  check(JSON.stringify(visible) === '["3:45"]', '390px: salon-1 at 1 pm shows only the times still ahead today', `shows ${JSON.stringify(visible)}`);
  await context.close();
}

const server = await startPreview();
const browser = await chromium.launch({ headless: true, executablePath: headlessShell(), args: ['--disable-gpu'] });
try {
  for (const width of PHONE_WIDTHS) await group(`${width}px: menu checks ran`, () => menuChecks(browser, width));
  for (const width of [320, 390]) await group(`${width}px: intake sheet checks ran`, () => intakeSheetChecks(browser, width));
  await group('broken demo checks ran', () => brokenDemoChecks(browser));
  await group('390px: Demo Lab long-word checks ran', () => longWordChecks(browser));
  await group('sample date checks ran', () => sampleDateChecks(browser));
  await group('no-cookie checks ran', () => noCookiesOrThirdPartiesChecks(browser));
  await group('1280px: tab order check ran', () => desktopTabOrder(browser));
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
