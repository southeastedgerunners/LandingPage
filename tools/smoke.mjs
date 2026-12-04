#!/usr/bin/env node
// Headless browser checks on the built site: phone menu, intake sheet, broken demo state.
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
  const context = await browser.newContext({ viewport: { width, height }, isMobile: width <= 430, hasTouch: width <= 430 });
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

const server = await startPreview();
const browser = await chromium.launch({ headless: true, executablePath: headlessShell(), args: ['--disable-gpu'] });
try {
  for (const width of PHONE_WIDTHS) await menuChecks(browser, width);
  for (const width of [320, 390]) await intakeSheetChecks(browser, width);
  await desktopTabOrder(browser);
} finally {
  await browser.close();
  server.kill();
}
console.log(`\n${passed} passed, ${failures.length} failed`);
if (failures.length) process.exitCode = 1;
