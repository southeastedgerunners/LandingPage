#!/usr/bin/env node
// Headless browser checks on the built site: phone menu, intake sheet, sample dates, showroom.
// Run `npm run smoke` (builds first). Always headless with the GPU off.
// Viewports are emulated in Chromium; this is not a real phone, Safari or Firefox.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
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

/** The Privacy Policy says the site sets no cookies and loads no tracking: every page and sample, checked in one browser. */
async function noCookiesOrThirdPartiesChecks(browser) {
  const samples = readdirSync(join(root, 'public/samples')).filter((name) => existsSync(join(root, 'public/samples', name, 'index.html')));
  const paths = ['/', '/privacy', '/terms', '/contact', '/quick-contact', '/demo-lab', '/showroom', '/samples/', ...samples.map((name) => `/samples/${name}/`)];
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

const PINS = JSON.parse(readFileSync(join(root, 'src/showroom/pins.json'), 'utf8')).modules;

/** Whether dist/ holds the pinned build of every demo, as tools/showroom/pin.mjs leaves it before a build. */
function demosBuilt() {
  return PINS.every((pin) => {
    try {
      return JSON.parse(readFileSync(join(root, 'dist/showroom', pin.id, 'showroom-build.json'), 'utf8')).commit === pin.commit;
    } catch {
      return false;
    }
  });
}

/** Answers every demo path with the site's fallback page, as Netlify does where no demos were built. */
async function hideDemos(page) {
  const fallback = readFileSync(join(root, 'dist/index.html'), 'utf8');
  await page.route(/\/showroom\/[a-z]+\//, (route) => route.fulfill({ status: 200, contentType: 'text/html', body: fallback }));
}

/** The showroom at one width, with the pinned demos either served or missing. */
async function showroomChecks(browser, width, built) {
  const tag = `${width}px, ${built ? 'demos built' : 'no demos built'}`;
  const { page, context, errors } = await newPage(browser, width);
  // Built demos are hidden the way a host without them answers. Without built demos, the preview itself answers.
  if (!built && demosBuilt()) await hideDemos(page);
  await page.goto(`${origin}/showroom`);
  await page.waitForFunction((count) => document.querySelectorAll('.showroom__stage, .showroom__missing').length === count, PINS.length);

  const sections = await page.evaluate(() => [...document.querySelectorAll('.showroom__demo')].map((section) => ({
    title: section.querySelector('h2').textContent,
    label: section.querySelector('.showroom__label')?.textContent,
    stamp: section.querySelector('.showroom__stamp')?.textContent ?? '',
    frame: section.querySelector('iframe')?.getAttribute('src') ?? null,
    open: section.querySelector('.showroom__stage a')?.getAttribute('href') ?? null,
    missing: section.querySelector('.showroom__missing a[href="/contact"]') !== null,
  })));
  check(JSON.stringify(sections.map((s) => s.title)) === JSON.stringify(PINS.map((pin) => pin.product)), `${tag}: the showroom shows each pinned demo in order`,
    sections.map((s) => s.title).join(', '));
  check(sections.every((s) => s.label === 'Fictional demo data. Nothing you type leaves your browser.'), `${tag}: every demo is labelled fictional`);
  check(sections.every((s, i) => s.stamp.startsWith(`Version ${PINS[i].commit.slice(0, 7)}`)), `${tag}: every demo shows its pinned version`,
    sections.map((s) => s.stamp).join(' | '));
  if (!built) {
    check(sections.every((s) => s.missing && s.frame === null && s.open === null), `${tag}: every demo shows the placeholder with the contact link, no frame`);
  } else if (width >= 901) {
    check(sections.every((s, i) => s.frame === `/showroom/${PINS[i].id}/` && s.open === s.frame), `${tag}: every demo is framed, with a full-screen link`);
  } else {
    check(sections.every((s, i) => s.frame === null && s.open === `/showroom/${PINS[i].id}/`), `${tag}: no cramped frames; each demo opens full screen`);
  }
  const sideways = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  check(!sideways, `${tag}: the page doesn't scroll sideways`);
  check(await page.locator('.closing a[href="/contact"]').count() === 1, `${tag}: the showroom links to the contact form`);
  check(errors.length === 0, `${tag}: no page errors`, errors.join('; '));
  await context.close();
}

/** Inside each frame: the module's own content policy still applies, the demo stays in its folder and asks nothing of anyone else. */
async function framedDemoChecks(browser) {
  const { page, context } = await newPage(browser, 1280);
  const requests = [];
  page.on('request', (request) => requests.push(request));
  await page.goto(`${origin}/showroom`);
  for (const pin of PINS) {
    const tag = `1280px, ${pin.product} in its frame`;
    const home = `${origin}/showroom/${pin.id}/`;
    await page.locator(`#${pin.id} iframe`).scrollIntoViewIfNeeded();
    const frame = await (await page.locator(`#${pin.id} iframe`).elementHandle()).contentFrame();
    await frame.waitForLoadState('load');
    await frame.waitForFunction(() => document.querySelector('#root')?.children.length > 0, null, { timeout: 5000 }).catch(() => {});
    await page.waitForTimeout(300);

    const policy = await frame.evaluate(() => document.querySelector('meta[http-equiv="Content-Security-Policy"]')?.content ?? '');
    const refused = await frame.evaluate(() => new Promise((done) => {
      document.addEventListener('securitypolicyviolation', (event) => done(event.effectiveDirective), { once: true });
      fetch('/').catch(() => {});
      setTimeout(() => done('nothing refused'), 2000);
    }));
    check(policy.includes("connect-src 'none'") && refused === 'connect-src', `${tag}: its content policy still refuses network requests`,
      `policy has connect-src 'none': ${policy.includes("connect-src 'none'")}; a fetch from the frame: ${refused}`);

    const elsewhere = requests.filter((request) => request.frame() === frame && !request.url().startsWith(home)).map((request) => request.url().replace(origin, ''));
    check(elsewhere.length === 0, `${tag}: it loads nothing outside ${home.replace(origin, '')}`, [...new Set(elsewhere)].slice(0, 3).join(', '));

    const at = frame.url().replace(origin, '');
    const text = await frame.evaluate(() => document.body.innerText);
    check(frame.url().startsWith(home) && !/nothing here|not found|couldn.t find/i.test(text), `${tag}: it runs under ${home.replace(origin, '')} and shows its own start screen`,
      `frame at ${at}${/nothing here|not found|couldn.t find/i.test(text) ? ', showing its not-found screen' : ''}`);
  }
  await context.close();
}

/** Only this site may frame a demo. Holds with or without built demos, since it is a header on every path under /showroom/. */
async function framingChecks(browser) {
  const { page, context } = await newPage(browser, 1280);
  const frameFrom = async (url) => {
    await page.goto(url);
    return page.evaluate((src) => new Promise((done) => {
      const frame = document.createElement('iframe');
      frame.addEventListener('load', () => {
        try {
          done(frame.contentWindow.location.href);
        } catch {
          done('cross-origin');
        }
      }, { once: true });
      frame.src = src;
      document.body.append(frame);
      setTimeout(() => done('no load'), 4000);
    }), `${origin}/showroom/leads/`);
  };
  await page.route('http://elsewhere.test/', (route) => route.fulfill({ contentType: 'text/html', body: '<!doctype html><title>elsewhere</title><body></body>' }));
  const response = await page.request.get(`${origin}/showroom/leads/`);
  const headers = response.headers();
  check(headers['content-security-policy'] === "frame-ancestors 'self'" && headers['x-frame-options'] === 'SAMEORIGIN',
    '/showroom/leads/ is served with frame-ancestors \'self\' and SAMEORIGIN', JSON.stringify([headers['content-security-policy'], headers['x-frame-options']]));
  const own = await frameFrom(`${origin}/`);
  check(own === `${origin}/showroom/leads/`, 'this site can frame a demo', own);
  await frameFrom('http://elsewhere.test/');
  const blocked = page.frames().find((frame) => frame !== page.mainFrame());
  check(blocked && !blocked.url().startsWith(origin), 'another site cannot frame a demo', blocked?.url());
  await context.close();
}

const server = await startPreview();
const browser = await chromium.launch({ headless: true, executablePath: headlessShell(), args: ['--disable-gpu'] });
try {
  for (const width of PHONE_WIDTHS) await group(`${width}px: menu checks ran`, () => menuChecks(browser, width));
  for (const width of [320, 390]) await group(`${width}px: intake sheet checks ran`, () => intakeSheetChecks(browser, width));
  await group('sample date checks ran', () => sampleDateChecks(browser));
  await group('no-cookie checks ran', () => noCookiesOrThirdPartiesChecks(browser));
  await group('1280px: tab order check ran', () => desktopTabOrder(browser));
  await group('framing checks ran', () => framingChecks(browser));
  for (const width of [390, 1280]) await group(`${width}px: showroom checks without demos ran`, () => showroomChecks(browser, width, false));
  if (demosBuilt()) {
    for (const width of [390, 1280]) await group(`${width}px: showroom checks with demos ran`, () => showroomChecks(browser, width, true));
    await group('1280px: framed demo checks ran', () => framedDemoChecks(browser));
  } else {
    console.log('note: no pinned demos in dist/showroom, so the checks with demos did not run. Run node tools/showroom/pin.mjs, then build.');
  }
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
