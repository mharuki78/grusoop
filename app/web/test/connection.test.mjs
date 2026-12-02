import test from 'node:test';
import assert from 'node:assert/strict';
import { apiUrl, DEFAULT_BACKEND, getBackendUrl, normalizeBackendUrl, saveBackendUrl } from '../src/connection.ts';

test('only loopback origins can be selected as backend', () => {
  assert.equal(normalizeBackendUrl(' http://127.0.0.1:8787/ '), DEFAULT_BACKEND);
  assert.equal(normalizeBackendUrl('http://localhost:9999'), 'http://localhost:9999');
  for (const url of ['https://evil.example', 'http://127.0.0.1.evil.example', 'http://user:password@127.0.0.1', 'file:///tmp', 'http://127.0.0.1/path', 'http://127.0.0.1?token=x', 'http://127.0.0.1#x', 'invalid']) {
    assert.throws(() => normalizeBackendUrl(url), undefined, url);
  }
});

test('JSON, image, download and event paths use the selected backend only in hosted mode', () => {
  const values = new Map();
  globalThis.localStorage = { getItem: (key) => values.get(key), setItem: (key, value) => values.set(key, value) };
  globalThis.window = { location: { hostname: 'baegot-meeting-room.vercel.app', search: '' } };
  assert.equal(getBackendUrl(), DEFAULT_BACKEND);
  saveBackendUrl('http://127.0.0.1:9876');
  for (const path of ['/api/agents', '/api/export/docx', '/api/images/session/file.png', '/api/terms/term/stream', '/api/notices']) {
    assert.equal(apiUrl(path), `http://127.0.0.1:9876${path}`);
  }
  assert.throws(() => apiUrl('//evil.example/api'));
  window.location.hostname = '127.0.0.1';
  assert.equal(apiUrl('/api/settings'), '/api/settings', 'desktop dynamic port and Vite proxy stay same-origin');
  window.location.search = '?connect=1';
  assert.equal(apiUrl('/api/settings'), 'http://127.0.0.1:9876/api/settings');
});
