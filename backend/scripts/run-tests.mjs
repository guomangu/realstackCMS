#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { readdir } from 'node:fs/promises';

const args = process.argv.slice(2);
const hasTestFile = args.some((arg) => /\.test\.tsx?$/.test(arg));
const testFiles = hasTestFile ? [] : (await readdir('tests', { withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith('.test.ts'))
  .map((entry) => `tests/${entry.name}`)
  .sort();

if (!hasTestFile && testFiles.length === 0) {
  console.error('No backend tests found in tests/*.test.ts.');
  process.exit(1);
}

const child = spawn('tsx', ['--test', ...args, ...testFiles], { stdio: 'inherit' });
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => child.kill(signal));
}
child.once('error', (error) => {
  console.error(error);
  process.exitCode = 1;
});
child.once('close', (code, signal) => {
  process.exitCode = signal === 'SIGINT' ? 130 : signal === 'SIGTERM' ? 143 : code ?? 1;
});
