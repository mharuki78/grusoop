// The server stays on loopback. Only explicitly trusted web frontends may use it.
export const DEFAULT_WEB_ORIGIN = 'https://baegot-meeting-room.vercel.app';

export function isLoopbackHostname(hostname) {
  return ['127.0.0.1', 'localhost', '[::1]'].includes(hostname);
}

export function parseWebOrigins(value = DEFAULT_WEB_ORIGIN) {
  return new Set(value.split(',').map((entry) => entry.trim()).filter(Boolean).map((entry) => {
    const url = new URL(entry);
    if (url.origin !== entry || url.protocol !== 'https:' || url.username || url.password) {
      throw new Error('BAEGOT_WEB_ORIGINS에는 경로 없이 정확한 HTTPS 출처를 입력하세요.');
    }
    return url.origin;
  }));
}

export function webOriginPolicy(trustedOrigins = parseWebOrigins(process.env.BAEGOT_WEB_ORIGINS)) {
  return (req, res, next) => {
    // Prevent DNS rebinding to this loopback-only service.
    try {
      if (!isLoopbackHostname(new URL(`http://${req.headers.host}`).hostname)) {
        return res.status(403).json({ error: '로컬 주소로 연결하세요.' });
      }
    } catch {
      return res.status(403).json({ error: '올바르지 않은 로컬 주소입니다.' });
    }
    const origin = req.headers.origin;
    if (origin) {
      let local = false;
      try {
        const url = new URL(origin);
        local = url.origin === origin && ['http:', 'https:'].includes(url.protocol) && isLoopbackHostname(url.hostname);
      } catch { /* Reject opaque and malformed origins below. */ }
      if (!local && !trustedOrigins.has(origin)) {
        return res.status(403).json({ error: '허용되지 않은 웹 주소입니다. 로컬 서버의 허용 주소를 확인하세요.' });
      }
      res.vary('Origin');
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    }
    if (req.method === 'OPTIONS') return res.status(204).end();
    next();
  };
}
