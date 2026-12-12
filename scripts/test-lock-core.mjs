import { spawn, execFileSync } from 'node:child_process';
import { open, readFile, stat, unlink, mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';

export const tokenVariable = 'REALSTACKCMS_TEST_LOCK_TOKEN';
const staleEmptyLockMs = 15_000;
const waitIntervalMs = 250;

export function lockPathFor(cwd) {
  const commonDir = execFileSync('git', ['rev-parse', '--git-common-dir'], { cwd, encoding: 'utf8' }).trim();
  return join(resolve(cwd, commonDir), 'codex-test.lock');
}

export async function readOwner(path) {
  try { return JSON.parse(await readFile(path, 'utf8')); } catch { return null; }
}

function processIsAlive(pid) {
  if (!Number.isSafeInteger(pid) || pid <= 0) return false;
  try { process.kill(pid, 0); return true; } catch (error) { return error?.code === 'EPERM'; }
}

async function removeStale(path, owner) {
  if (owner && processIsAlive(owner.pid)) return false;
  if (!owner) {
    try { if (Date.now() - (await stat(path)).mtimeMs < staleEmptyLockMs) return false; }
    catch (error) { if (error?.code === 'ENOENT') return true; throw error; }
  }
  try { await unlink(path); console.error('[test-lock] Removed a stale test lock.'); return true; }
  catch (error) { if (error?.code === 'ENOENT') return true; throw error; }
}

export async function acquire(path, owner) {
  await mkdir(dirname(path), { recursive: true });
  let announced = false;
  while (true) {
    let handle;
    let ownsFile = false;
    try {
      handle = await open(path, 'wx', 0o600);
      ownsFile = true;
      await handle.writeFile(JSON.stringify(owner));
      await handle.close();
      return;
    } catch (error) {
      await handle?.close().catch(() => undefined);
      if (ownsFile) await unlink(path).catch((cleanupError) => {
        if (cleanupError?.code !== 'ENOENT') throw cleanupError;
      });
      if (error?.code !== 'EEXIST') throw error;
    }
    const current = await readOwner(path);
    if (current?.token === owner.token) return;
    if (await removeStale(path, current)) continue;
    if (!announced) {
      console.error('[test-lock] Another test is running; waiting for its lock.');
      announced = true;
    }
    await new Promise((resolveWait) => setTimeout(resolveWait, waitIntervalMs));
  }
}

export async function release(path, token) {
  if ((await readOwner(path))?.token !== token) return;
  try { await unlink(path); } catch (error) { if (error?.code !== 'ENOENT') throw error; }
}

export function runCommand(args) {
  const [command, ...options] = args;
  const child = spawn(command, options, { stdio: 'inherit', env: process.env, shell: process.platform === 'win32' });
  let forwarded;
  const interrupt = () => { forwarded = 'SIGINT'; if (child.exitCode === null && child.signalCode === null) child.kill('SIGINT'); };
  const terminate = () => { forwarded = 'SIGTERM'; if (child.exitCode === null && child.signalCode === null) child.kill('SIGTERM'); };
  process.on('SIGINT', interrupt);
  process.on('SIGTERM', terminate);
  return new Promise((resolveExit, reject) => {
    const cleanup = () => {
      process.off('SIGINT', interrupt);
      process.off('SIGTERM', terminate);
    };
    child.once('error', (error) => { cleanup(); reject(error); });
    child.once('close', (code, signal) => {
      cleanup();
      resolveExit(forwarded === 'SIGINT' || signal === 'SIGINT' ? 130 : forwarded === 'SIGTERM' || signal === 'SIGTERM' ? 143 : code ?? 1);
    });
  });
}
