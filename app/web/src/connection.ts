const STORAGE_KEY = 'baegot.backend-url';
export const DEFAULT_BACKEND = 'http://127.0.0.1:8787';

export function isLoopback(hostname: string) {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
}

export function normalizeBackendUrl(value: string) {
  let url: URL;
  try { url = new URL(value.trim()); } catch { throw new Error('로컬 서버 주소를 확인하세요. 예: http://127.0.0.1:8787'); }
  if (!['http:', 'https:'].includes(url.protocol) || !isLoopback(url.hostname) || url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('이 PC의 로컬 주소(127.0.0.1 또는 localhost)와 포트만 입력하세요.');
  }
  return url.origin;
}

export function isHosted() {
  return !isLoopback(window.location.hostname) || new URLSearchParams(window.location.search).has('connect');
}

export function getBackendUrl() {
  try { return normalizeBackendUrl(localStorage.getItem(STORAGE_KEY) || DEFAULT_BACKEND); }
  catch { return DEFAULT_BACKEND; }
}

export function saveBackendUrl(value: string) {
  const url = normalizeBackendUrl(value);
  try { localStorage.setItem(STORAGE_KEY, url); } catch { /* Session can still use the selected address. */ }
  activeBackend = url;
  return url;
}

let activeBackend: string | undefined;

export function apiUrl(path: string) {
  if (!path.startsWith('/api/')) throw new Error('올바르지 않은 API 경로입니다.');
  return isHosted() ? `${activeBackend ?? getBackendUrl()}${path}` : path;
}
