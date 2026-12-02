import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import os from 'node:os';
import path from 'node:path';
import { childEnv } from '../src/env.mjs';

test('Windows subprocesses find the officially installed Antigravity CLI with an old parent PATH', async (t) => {
  if (process.platform !== 'win32') return t.skip('Windows executable search regression');
  const root = await mkdtemp(path.join(os.tmpdir(), 'baegot-cli-path-'));
  t.after(() => rm(root, { recursive: true, force: true }));
  const cliDir = path.join(root, 'agy', 'bin');
  await mkdir(cliDir, { recursive: true });
  await writeFile(path.join(cliDir, 'agy.cmd'), '@echo synthetic CLI\r\n');
  const env = childEnv({}, { LOCALAPPDATA: root, PATH: path.join(process.env.SystemRoot, 'System32'), PATHEXT: '.COM;.EXE;.BAT;.CMD', SystemRoot: process.env.SystemRoot });
  let found = '';
  try { found = (await promisify(execFile)('where.exe', ['agy'], { env, windowsHide: true })).stdout; } catch { /* Assert the observed lookup failure below. */ }
  assert.ok(found.trim().toLowerCase().includes(path.join(cliDir, 'agy.cmd').toLowerCase()), 'a fresh CLI installation must be found even when the parent process PATH is stale');
});

test('Windows PATH keeps user ordering, removes duplicate casing and honors an explicit override', () => {
  const parent = { LOCALAPPDATA: 'C:\\Fixture\\Local', Path: 'C:\\Existing;C:\\Existing', CLAUDECODE: 'parent-session', KEEP: 'preserved' };
  const env = childEnv({ PATH: 'C:\\Override' }, parent, 'win32');
  const pathKeys = Object.keys(env).filter((key) => key.toLowerCase() === 'path');
  assert.equal(pathKeys.length, 1);
  assert.deepEqual(env[pathKeys[0]].split(';'), ['C:\\Override', 'C:\\Fixture\\Local\\agy\\bin']);
  assert.equal(env.CLAUDECODE, undefined);
  assert.equal(env.KEEP, 'preserved');
});

test('non-Windows child environment preserves PATH and strips parent session markers', () => {
  const env = childEnv({ CUSTOM: 'test' }, { PATH: '/usr/bin', CLAUDE_CODE_SESSION_ID: 'synthetic', KEEP: 'preserved' }, 'linux');
  assert.equal(env.PATH, '/usr/bin');
  assert.equal(env.KEEP, 'preserved');
  assert.equal(env.CUSTOM, 'test');
  assert.equal(env.CLAUDE_CODE_SESSION_ID, undefined);
  assert.equal(Object.keys(env).length, 3);
});
