import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { once } from 'node:events';
import http from 'node:http';
import { parseWebOrigins, webOriginPolicy, DEFAULT_WEB_ORIGIN } from '../src/web-origin.mjs';

test('origin configuration accepts exact HTTPS origins only', () => {
  assert.deepEqual([...parseWebOrigins()], [DEFAULT_WEB_ORIGIN]);
  for (const origin of ['*', 'null', 'http://app.example.com', 'https://app.example.com/', 'https://app.example.com/path', 'https://a:b@app.example.com']) {
    assert.throws(() => parseWebOrigins(origin), undefined, origin);
  }
  assert.equal(parseWebOrigins('https://a.example.com, https://b.example.com').size, 2);
});

test('CORS protects mutations, streams and downloads while preserving local use', async (t) => {
  const app = express();
  let mutations = 0;
  app.use(webOriginPolicy());
  app.all('/api/test', (req, res) => { if (req.method !== 'GET') mutations++; res.json({ ok: true }); });
  app.get('/api/events', (_req, res) => { res.writeHead(200, { 'Content-Type': 'text/event-stream' }); res.end('data: {}\n\n'); });
  app.get('/api/image', (_req, res) => res.type('image/svg+xml').send('<svg/>'));
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const url = `http://127.0.0.1:${server.address().port}`;

  const preflight = await fetch(`${url}/api/test`, { method: 'OPTIONS', headers: { Origin: DEFAULT_WEB_ORIGIN, 'Access-Control-Request-Method': 'POST', 'Access-Control-Request-Headers': 'content-type' } });
  assert.equal(preflight.status, 204);
  assert.equal(preflight.headers.get('access-control-allow-origin'), DEFAULT_WEB_ORIGIN);
  assert.match(preflight.headers.get('access-control-allow-methods'), /DELETE/);
  assert.match(preflight.headers.get('access-control-allow-headers'), /Content-Type/);
  assert.equal(mutations, 0);

  for (const method of ['GET', 'POST', 'PUT', 'PATCH', 'DELETE']) {
    const response = await fetch(`${url}/api/test`, { method, headers: { Origin: DEFAULT_WEB_ORIGIN, 'Content-Type': 'application/json' } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), DEFAULT_WEB_ORIGIN);
    assert.match(response.headers.get('vary'), /Origin/);
    await response.text();
  }
  assert.equal(mutations, 4);

  for (const origin of ['null', 'https://other.vercel.app', `${DEFAULT_WEB_ORIGIN}.evil.example`, 'http://baegot-meeting-room.vercel.app', 'https://evil.example', 'http://127.0.0.1.evil.example']) {
    for (const method of ['OPTIONS', 'POST']) {
      const response = await fetch(`${url}/api/test`, { method, headers: { Origin: origin } });
      assert.equal(response.status, 403, origin);
      assert.equal(response.headers.get('access-control-allow-origin'), null);
      await response.text();
    }
  }
  assert.equal(mutations, 4, 'rejected requests must never reach mutation handlers');
  for (const origin of [undefined, 'http://127.0.0.1:5173', 'http://localhost:8787']) {
    const response = await fetch(`${url}/api/test`, { headers: origin ? { Origin: origin } : {} });
    assert.equal(response.status, 200);
    await response.text();
  }
  const reboundStatus = await new Promise((resolve, reject) => {
    const request = http.get(`${url}/api/test`, { headers: { Host: 'evil.example' } }, (response) => {
      response.resume();
      response.on('end', () => resolve(response.statusCode));
    });
    request.on('error', reject);
  });
  assert.equal(reboundStatus, 403);
  for (const route of ['events', 'image']) {
    const response = await fetch(`${url}/api/${route}`, { headers: { Origin: DEFAULT_WEB_ORIGIN } });
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('access-control-allow-origin'), DEFAULT_WEB_ORIGIN);
    await response.text();
  }
});
