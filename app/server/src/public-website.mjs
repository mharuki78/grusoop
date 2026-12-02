import { lookup } from 'node:dns/promises';
import http from 'node:http';
import https from 'node:https';
import { loadBuffer } from 'cheerio';
import ipaddr from 'ipaddr.js';

const MAX_BYTES = 1024 * 1024;
const MAX_TEXT = 16000;
const REDIRECTS = new Set([301, 302, 303, 307, 308]);
const PUBLIC_IPV6 = ipaddr.parseCIDR('2000::/3');
const IPV6_DOCUMENTATION = ipaddr.parseCIDR('3fff::/20');
const IPV4_PROTOCOL = ipaddr.parseCIDR('192.0.0.0/24');

class InvalidWebsite extends Error {}

function isPublicAddress(value) {
  const address = ipaddr.parse(value);
  if (address.range() !== 'unicast') return false;
  return address.kind() === 'ipv4'
    ? !address.match(IPV4_PROTOCOL)
    : address.match(PUBLIC_IPV6) && !address.match(IPV6_DOCUMENTATION);
}

export function publicSiteUrl(raw) {
  let url;
  try { url = new URL(raw); } catch { throw new InvalidWebsite('올바른 웹 주소를 입력하세요.'); }
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.port || url.href.length > 4096) {
    throw new InvalidWebsite('공개 웹사이트의 HTTP 또는 HTTPS 주소를 입력하세요.');
  }
  const host = url.hostname.replace(/^\[|\]$/g, '').replace(/\.$/, '');
  if (ipaddr.isValid(host) ? !isPublicAddress(host) : !host.includes('.') || /(?:^|\.)(localhost|local|internal|home\.arpa)$/.test(host)) {
    throw new InvalidWebsite('이 PC나 사설 네트워크 주소는 참고 사이트로 가져올 수 없습니다.');
  }
  url.hash = '';
  return url;
}

export async function resolvePublicAddress(url, signal, lookupHost = lookup) {
  const host = url.hostname.replace(/^\[|\]$/g, '');
  const records = await Promise.race([
    lookupHost(host, { all: true }),
    ...(signal ? [new Promise((_, reject) => {
      if (signal.aborted) reject(signal.reason);
      else signal.addEventListener('abort', () => reject(signal.reason), { once: true });
    })] : []),
  ]);
  if (!records.length || records.some(({ address }) => !isPublicAddress(address))) {
    throw new InvalidWebsite('이 PC나 사설 네트워크 주소는 참고 사이트로 가져올 수 없습니다.');
  }
  return records.find(({ family }) => family === 4) ?? records[0];
}

async function download(url, signal, redirects = 0) {
  const record = await resolvePublicAddress(url, signal);
  const transport = url.protocol === 'https:' ? https : http;
  const response = await new Promise((resolve, reject) => {
    transport.get(url, {
      agent: false,
      signal,
      // Use the checked address for this connection. Keep the URL host for TLS and Host.
      lookup: (_host, options, callback) => options.all
        ? callback(null, [record])
        : callback(null, record.address, record.family),
      headers: { Accept: 'text/html, application/xhtml+xml, text/plain', 'Accept-Encoding': 'identity', 'User-Agent': 'BaegotMeetingRoom/1.0' },
    }, resolve).on('error', reject);
  });

  const { statusCode, headers } = response;
  if (REDIRECTS.has(statusCode)) {
    response.destroy();
    if (!headers.location || redirects >= 3) return null;
    return download(publicSiteUrl(new URL(headers.location, url).href), signal, redirects + 1);
  }

  const contentType = headers['content-type'] ?? '';
  if (statusCode !== 200 || !/^(?:text\/(?:html|plain)|application\/xhtml\+xml)(?:;|$)/i.test(contentType)
    || Number(headers['content-length']) > MAX_BYTES || (headers['content-encoding'] && headers['content-encoding'] !== 'identity')) {
    response.destroy();
    return null;
  }

  let size = 0;
  const chunks = [];
  for await (const chunk of response) {
    size += chunk.length;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return { bytes: Buffer.concat(chunks), contentType, url };
}

const compact = (value) => String(value ?? '').replace(/\s+/g, ' ').trim();

export function extractPublicPage(bytes, contentType = 'text/html') {
  const charset = contentType.match(/charset\s*=\s*["']?([\w-]+)/i)?.[1];
  if (/^text\/plain/i.test(contentType)) {
    let decoder;
    try { decoder = new TextDecoder(charset); } catch { decoder = new TextDecoder(); }
    return { name: '', text: decoder.decode(bytes).trim().slice(0, MAX_TEXT) };
  }
  const $ = loadBuffer(bytes, { encoding: { defaultEncoding: 'UTF-8', transportLayerEncodingLabel: charset } });
  const name = compact($('meta[property="og:title"]').attr('content') || $('title').first().text()).slice(0, 160);
  const description = compact($('meta[property="og:description"]').attr('content') || $('meta[name="description"]').attr('content'));
  $('script, style, noscript, iframe, svg, template, nav, footer, aside, [hidden]').remove();
  const main = $('main, article, [role="main"]').first();
  const blocks = (main.length ? main : $('body')).find('h1, h2, h3, p, li, dt, dd, td').toArray()
    .map((block) => compact($(block).text())).filter(Boolean);
  const text = [...new Set([description, ...blocks].filter(Boolean))].join('\n\n').slice(0, MAX_TEXT);
  const unavailable = /^(?:access denied|just a moment|captcha|접근이 제한|접속이 제한|접근 제한)/i.test(name);
  return unavailable ? { name: '', text: '' } : { name, text };
}

export async function importPublicWebsite(raw, read = download) {
  const url = publicSiteUrl(raw);
  let page;
  try { page = await read(url, AbortSignal.timeout(8000)); }
  catch (error) { if (error instanceof InvalidWebsite) throw error; }
  const finalUrl = page?.url ?? url;
  const preview = page ? extractPublicPage(page.bytes, page.contentType) : null;
  return { name: preview?.name || finalUrl.hostname, text: preview?.text ?? '', source: 'web', url: finalUrl.href };
}
