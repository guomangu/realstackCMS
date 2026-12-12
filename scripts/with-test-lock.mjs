#!/usr/bin/env node
import { randomUUID } from 'node:crypto';
import { acquire, lockPathFor, readOwner, release, runCommand, tokenVariable } from './test-lock-core.mjs';

const args = process.argv.slice(2);
if (args[0] === '--') args.shift();
if (!args.length) {
  console.error('Usage: node scripts/with-test-lock.mjs -- <command> [args...]');
  process.exit(2);
}

const path = lockPathFor(process.cwd());
const inherited = process.env[tokenVariable];
if (inherited && (await readOwner(path))?.token === inherited) {
  process.exitCode = await runCommand(args);
} else {
  const owner = {
    pid: process.pid,
    token: randomUUID(),
    startedAt: new Date().toISOString(),
    cwd: process.cwd(),
    command: args.join(' '),
  };
  await acquire(path, owner);
  process.env[tokenVariable] = owner.token;
  try {
    process.exitCode = await runCommand(args);
  } finally {
    await release(path, owner.token);
  }
}
