#!/usr/bin/env node
// Breaks one rule at a time in a disposable copy of the repo and runs the tests that should
// notice. Usage: node tools/mutation-check.mjs [--dir <scratch dir>] [id ...]
// A mutation names either vitest files (`tests`) or a group of smoke checks (`smoke`). Smoke
// mutations build the copy once, with whatever demos public/showroom/ holds, and run
// tools/smoke.mjs on port MUTATION_SMOKE_PORT (4512 by default).
//
// caught   the named tests ran and at least one assertion failed
// survived every named test passed, so nothing guards that rule
// invalid  the mutation didn't apply, the tests couldn't run, or they failed only by crashing
//          or timing out (a crash is not a catch)
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { MUTATIONS } from './mutations.mjs';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const dirFlag = args.indexOf('--dir');
const base = dirFlag >= 0 ? resolve(args[dirFlag + 1]) : tmpdir();
const only = args.filter((arg, i) => !(i === dirFlag || i === dirFlag + 1));
const chosen = only.length ? MUTATIONS.filter((m) => only.includes(m.id)) : MUTATIONS;
const smokePort = process.env.MUTATION_SMOKE_PORT ?? '4512';

mkdirSync(base, { recursive: true });
const copy = mkdtempSync(join(base, 'landingpage-mutants-'));
for (const entry of ['src', 'public', 'tools', 'index.html', 'package.json', 'tsconfig.json', 'vite.config.ts']) {
  cpSync(join(root, entry), join(copy, entry), { recursive: true });
}
symlinkSync(join(root, 'node_modules'), join(copy, 'node_modules'), 'dir');
console.log(`disposable copy: ${copy}\n`);

function runTests(tests) {
  const report = join(copy, 'vitest-report.json');
  rmSync(report, { force: true });
  const run = spawnSync('npx', ['vitest', 'run', ...tests, '--reporter=json', `--outputFile=${report}`], {
    cwd: copy,
    encoding: 'utf8',
  });
  if (!existsSync(report)) return { exit: run.status, results: null, raw: run.stderr };
  return { exit: run.status, results: JSON.parse(readFileSync(report, 'utf8')) };
}

// A Testing Library query that can't find the element the test expects is a failed expectation too.
const ASSERTION_FAILURE = /^(AssertionError|TestingLibraryElementError)\b/;

function classify({ exit, results }) {
  if (!results) return { verdict: 'invalid', why: 'no test report' };
  const loadErrors = results.testResults.filter((file) => file.assertionResults.length === 0);
  if (loadErrors.length) return { verdict: 'invalid', why: `suite failed to load: ${loadErrors[0].message?.split('\n')[0]}` };
  if (results.numTotalTests === 0) return { verdict: 'invalid', why: 'no tests ran' };
  const failed = results.testResults.flatMap((file) => file.assertionResults.filter((t) => t.status === 'failed'));
  if (exit === 0 && failed.length === 0) return { verdict: 'survived', why: `${results.numPassedTests} passed` };
  if (failed.length === 0) return { verdict: 'invalid', why: `exit ${exit} with no failed assertion` };
  // Only a failed expectation is a catch. A timeout or a thrown TypeError means the test broke, not that it noticed.
  const firstLine = (test) => (test.failureMessages[0] ?? '').split('\n')[0];
  const asserted = failed.filter((test) => ASSERTION_FAILURE.test(firstLine(test)));
  if (asserted.length === 0) return { verdict: 'invalid', why: `${failed.length} failed, none by an assertion; first: ${firstLine(failed[0]).slice(0, 140)}` };
  const first = asserted[0];
  const crashed = failed.length - asserted.length;
  return {
    verdict: 'caught',
    why: `${asserted.length} failed by assertion${crashed ? `, ${crashed} otherwise` : ''}; first: "${first.title}": ${firstLine(first).slice(0, 140)}`,
  };
}

function runSmoke(word) {
  const report = join(copy, 'smoke-report.json');
  rmSync(report, { force: true });
  spawnSync(process.execPath, [join(copy, 'tools/smoke.mjs'), word], {
    cwd: copy,
    encoding: 'utf8',
    env: { ...process.env, SMOKE_PORT: smokePort, SMOKE_REPORT: report },
  });
  return existsSync(report) ? JSON.parse(readFileSync(report, 'utf8')) : null;
}

// A failed smoke check is a catch. A check group that threw is a crash, as is a run with no report.
function classifySmoke(report) {
  if (!report) return { verdict: 'invalid', why: 'no smoke report' };
  const asserted = report.failures.filter((failure) => !failure.crashed);
  if (asserted.length) {
    const crashed = report.failures.length - asserted.length;
    return { verdict: 'caught', why: `${asserted.length} checks failed${crashed ? `, ${crashed} groups crashed` : ''}; first: "${asserted[0].label}"` };
  }
  if (report.failures.length) return { verdict: 'invalid', why: `only crashes; first: "${report.failures[0].label}"` };
  if (report.passed === 0) return { verdict: 'invalid', why: 'no smoke checks ran' };
  return { verdict: 'survived', why: `${report.passed} checks passed` };
}

const smokeWords = [...new Set(chosen.filter((m) => m.smoke).map((m) => m.smoke))];
if (smokeWords.length) {
  const build = spawnSync('npm', ['run', 'build'], { cwd: copy, encoding: 'utf8' });
  if (build.status !== 0) throw new Error(`the copy didn't build:\n${build.stdout}${build.stderr}`);
}

const tally = { caught: 0, survived: 0, invalid: 0 };
for (const mutation of chosen) {
  const file = join(copy, mutation.file);
  const original = readFileSync(file, 'utf8');
  const count = original.split(mutation.find).length - 1;
  let outcome;
  if (count !== 1) {
    outcome = { verdict: 'invalid', why: `expected the target text once in ${mutation.file}, found ${count}` };
  } else {
    writeFileSync(file, original.replace(mutation.find, mutation.replace));
    try {
      outcome = mutation.smoke ? classifySmoke(runSmoke(mutation.smoke)) : classify(runTests(mutation.tests));
    } finally {
      writeFileSync(file, original);
    }
  }
  tally[outcome.verdict] += 1;
  console.log(`${outcome.verdict.padEnd(8)} ${mutation.id.padEnd(4)} ${mutation.rule}\n         ${outcome.why}`);
}

const clean = [classify(runTests(['src', 'tools'])), ...smokeWords.map((word) => classifySmoke(runSmoke(word)))];
const dirty = clean.find((outcome) => outcome.verdict !== 'survived');
console.log(`\nrestored copy: ${dirty ? `NOT CLEAN (${dirty.why})` : `all tests pass${smokeWords.length ? `, and the smoke checks for "${smokeWords.join('", "')}"` : ''}`}`);
console.log(`${chosen.length} mutations: ${tally.caught} caught, ${tally.survived} survived, ${tally.invalid} invalid`);
process.exitCode = tally.caught === chosen.length && !dirty ? 0 : 1;
