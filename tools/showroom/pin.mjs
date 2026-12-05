#!/usr/bin/env node
// Builds the showroom's module demos from pinned commits into public/showroom/, which git ignores.
//
//   node tools/showroom/pin.mjs                    build the commits pinned in src/showroom/pins.json
//   node tools/showroom/pin.mjs --update           first pin each module to the head of alpha/connected-local
//   node tools/showroom/pin.mjs --update --ref=X   ... or to the head of branch X
//
// EDGEDESK_REPOS is the folder holding the module repositories. By default it is the folder holding this one.
// The module repositories are only read. Each build runs in a temporary export of the pinned commit.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { CONTRACT_DECLARATION, MODULES, STAMP_FILE, contractVersionFrom, nextManifest, serializeManifest } from './manifest.mjs';

const root = resolve(import.meta.dirname, '../..');
const MANIFEST = join(root, 'src/showroom/pins.json');
const BUNDLES = join(root, 'public/showroom');

const args = process.argv.slice(2);
const update = args.includes('--update');
const ref = args.find((arg) => arg.startsWith('--ref='))?.slice('--ref='.length) ?? 'alpha/connected-local';

function run(command, commandArgs, cwd) {
  const result = spawnSync(command, commandArgs, { cwd, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  if (result.status !== 0) {
    throw new Error(`${command} ${commandArgs.join(' ')} failed in ${cwd} (exit ${result.status})\n${result.stdout ?? ''}${result.stderr ?? ''}`);
  }
  return result.stdout;
}

function reposDir() {
  if (process.env.EDGEDESK_REPOS) return resolve(process.env.EDGEDESK_REPOS);
  // The common git dir is the main checkout's .git, also when this runs in a worktree.
  const common = run('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], root).trim();
  return dirname(dirname(common));
}

function assertBundlesIgnored() {
  const probe = spawnSync('git', ['check-ignore', '-q', `public/showroom/${STAMP_FILE}`], { cwd: root });
  if (probe.status !== 0) throw new Error('public/showroom/ is not ignored by git. Ignore it before building: module bundles must never be committed.');
}

function contractVersion(repo, commit) {
  const grep = spawnSync('git', ['grep', '-h', '-E', CONTRACT_DECLARATION, commit], { cwd: repo, encoding: 'utf8' });
  // git grep exits 1 when nothing matches, which is a module without a contract.
  if (grep.status !== 0 && grep.status !== 1) throw new Error(`git grep failed in ${repo}: ${grep.stderr}`);
  return contractVersionFrom(grep.stdout);
}

/** Builds one module's pinned commit with the showroom base path and returns the folder holding the bundle. */
function build(module, repo, commit, work) {
  const source = join(work, 'source');
  mkdirSync(source);
  run('git', ['archive', '--format=tar', `--output=${join(work, 'source.tar')}`, commit], repo);
  run('tar', ['-xf', join(work, 'source.tar'), '-C', source], work);
  run('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund'], source);
  // Arguments after `--` reach the last command of the module's own build script, which is its vite build.
  run('npm', ['run', 'build', '--', `--base=/showroom/${module.id}/`], source);

  const dist = join(source, 'dist');
  const html = readFileSync(join(dist, 'index.html'), 'utf8');
  if (!html.includes(`src="/showroom/${module.id}/assets/`)) {
    throw new Error(`${module.product}: the build ignored the base path /showroom/${module.id}/`);
  }
  // The demos must never reach a server. A bundle that doesn't forbid it is not shown.
  const policy = html.match(/http-equiv="Content-Security-Policy" content="([^"]*)"/)?.[1].replaceAll('&#39;', "'") ?? '';
  if (!policy.split(';').some((directive) => directive.trim() === "connect-src 'none'")) {
    throw new Error(`${module.product}: the bundle's content policy doesn't forbid network requests (connect-src 'none')`);
  }
  return dist;
}

function install(module, commit, dist) {
  const target = join(BUNDLES, module.id);
  rmSync(target, { recursive: true, force: true });
  cpSync(dist, target, { recursive: true });
  writeFileSync(join(target, STAMP_FILE), `${JSON.stringify({ id: module.id, commit })}\n`);
}

function main() {
  assertBundlesIgnored();
  const repos = reposDir();
  const previous = existsSync(MANIFEST) ? JSON.parse(readFileSync(MANIFEST, 'utf8')) : null;
  if (!update && !previous) throw new Error('No pins yet. Run with --update to pin each module first.');

  const pins = MODULES.map((module) => {
    const repo = join(repos, module.repo);
    const commit = update
      ? run('git', ['rev-parse', '--verify', `${ref}^{commit}`], repo).trim()
      : previous.modules.find((entry) => entry.id === module.id)?.commit;
    if (!commit) throw new Error(`${module.product} has no pin. Run with --update.`);
    return { ...module, repo, commit, contractVersion: contractVersion(repo, commit) };
  });

  for (const pin of pins) {
    const work = mkdtempSync(join(tmpdir(), `showroom-${pin.id}-`));
    try {
      install(pin, pin.commit, build(pin, pin.repo, pin.commit, work));
    } finally {
      rmSync(work, { recursive: true, force: true });
    }
    console.log(`built ${pin.product} ${pin.commit.slice(0, 7)} (contract ${pin.contractVersion ?? 'none'}) into public/showroom/${pin.id}/`);
  }

  const today = new Date().toLocaleDateString('en-CA');
  const manifest = serializeManifest(nextManifest(previous, pins, today));
  if (!existsSync(MANIFEST) || readFileSync(MANIFEST, 'utf8') !== manifest) {
    mkdirSync(dirname(MANIFEST), { recursive: true });
    writeFileSync(MANIFEST, manifest);
    console.log('wrote src/showroom/pins.json');
  } else {
    console.log('src/showroom/pins.json unchanged');
  }
}

main();
