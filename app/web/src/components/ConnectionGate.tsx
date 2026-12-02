import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { animate } from 'animejs';
import { ArrowRightIcon, ComputerDesktopIcon, ArrowPathIcon, CheckCircleIcon } from '@heroicons/react/24/outline';
import { DEFAULT_BACKEND, getBackendUrl, isHosted, isLoopback, normalizeBackendUrl, saveBackendUrl } from '../connection';
import '../connection.css';

export function ConnectionGate({ children }: { children: ReactNode }) {
  const hosted = isHosted();
  const [connected, setConnected] = useState(false);
  const [address, setAddress] = useState(getBackendUrl);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const controller = useRef<AbortController | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!hosted || connected || !panel.current || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const entrance = animate(panel.current, { opacity: [0.75, 1], translateY: [8, 0], duration: 240, ease: 'outExpo' });
    return () => { entrance.revert(); };
  }, [hosted, connected]);
  useEffect(() => () => controller.current?.abort(), []);

  async function connect(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError('');
    let url: string;
    try { url = normalizeBackendUrl(address); }
    catch (err) { setError((err as Error).message); return; }
    setBusy(true);
    const abort = new AbortController();
    controller.current = abort;
    const timeout = setTimeout(() => abort.abort(), 8000);
    try {
      const response = await fetch(`${url}/api/health`, { signal: abort.signal, cache: 'no-store' });
      if (!response.ok) throw new Error('서버가 웹 연결을 허용하지 않았습니다. 아래 실행 명령의 웹 주소를 확인하세요.');
      const info = await response.json().catch(() => null);
      if (info?.service !== 'baegot-meeting-room') throw new Error('배곧회의실 서버를 찾지 못했습니다. 이 저장소의 최신 로컬 서버를 실행하세요.');
      saveBackendUrl(url);
      setConnected(true);
    } catch (err) {
      if (!abort.signal.aborted && err instanceof Error && err.message !== 'Failed to fetch') setError(err.message);
      else setError('로컬 서버에 연결하지 못했습니다. 서버를 실행하고 Chrome의 로컬 네트워크 접근을 허용한 뒤 다시 연결하세요.');
    } finally { clearTimeout(timeout); setBusy(false); }
  }

  if (!hosted) return children;
  if (connected) return (
    <>
      <div className="connection-status" role="status">
        <span><CheckCircleIcon width={15} height={15} aria-hidden="true" /> 이 PC에 연결됨</span>
        <button type="button" onClick={() => setConnected(false)}>서버 연결 변경</button>
      </div>
      {children}
    </>
  );

  const origin = window.location.origin;
  const startCommand = isLoopback(window.location.hostname) ? '.\\app\\start.ps1' : `.\\app\\start.ps1 -WebOrigin '${origin}'`;
  return (
    <main className="connection-page" data-theme="baegot">
      <header className="connection-header">
        <a href="#/" className="connection-brand"><img src="/baegot-mark.svg" width={30} height={30} alt="" />배곧회의실</a>
        <a className="connection-source" href="https://github.com/mharuki78/grusoop" target="_blank" rel="noreferrer">GitHub</a>
      </header>
      <div className="connection-layout" ref={panel}>
        <section className="connection-intro" aria-labelledby="connection-title">
          <h1 id="connection-title">생각을 모으는 곳,<br />배곧회의실</h1>
          <p className="connection-lead">여러 AI와 함께 아이디어를 나누고<br className="connection-desktop-break" /> 토론의 결론을 정리하세요.</p>
          <ul className="connection-capabilities">
            <li>주제 하나로 시작하는 AI 토론</li>
            <li>여러 관점으로 살펴보는 문서 리뷰</li>
            <li>내 PC에서 이어가는 채팅과 터미널</li>
          </ul>
          <p className="connection-note">이 웹 화면은 PC의 AI CLI와 연결해 사용합니다.<br />휴대폰에서는 PC의 로컬 서버에 연결할 수 없습니다.</p>
        </section>
        <section className="connection-setup" aria-labelledby="setup-title">
          <ComputerDesktopIcon className="connection-device" width={28} height={28} aria-hidden="true" />
          <h2 id="setup-title">내 PC에 연결하기</h2>
          <p>로컬 서버를 한 번 실행하면<br />이미 쓰고 있는 AI로 회의를 시작할 수 있습니다.</p>
          <ol className="connection-instructions">
            <li><strong>저장소를 내려받고 준비하세요</strong><pre><code>git clone https://github.com/mharuki78/grusoop.git{`\n`}cd grusoop{`\n`}npm run setup</code></pre></li>
            <li><strong>PowerShell에서 서버를 실행하세요</strong><pre><code>{startCommand}</code></pre><span className="connection-hint">창을 열어 둔 채 아래에서 연결하세요. 이 주소의 접근만 허용합니다.</span></li>
          </ol>
          <form onSubmit={connect} aria-busy={busy}>
            <label htmlFor="backend-address">로컬 서버 주소</label>
            <input id="backend-address" className="bgr-input" type="url" value={address} onChange={(event) => setAddress(event.target.value)} placeholder={DEFAULT_BACKEND} required spellCheck={false} autoComplete="off" aria-describedby={error ? 'connection-error' : 'connection-help'} aria-invalid={Boolean(error)} disabled={busy} />
            <p id="connection-help" className="connection-hint">처음 연결할 때 Chrome의 로컬 네트워크 접근을 허용하세요.</p>
            {error && <p id="connection-error" className="connection-error" role="alert">{error}</p>}
            <button type="submit" className="bgr-btn bgr-btn-primary connection-connect" disabled={busy}>
              {busy ? <><ArrowPathIcon width={18} height={18} aria-hidden="true" className="connection-spinner" />연결 확인 중</> : <>로컬 서버 연결<ArrowRightIcon width={18} height={18} aria-hidden="true" /></>}
            </button>
          </form>
        </section>
      </div>
      <footer className="connection-footer">배곧회의실 <span>Grusoop 오픈소스 기반 · 기록은 연결한 PC에 저장됩니다.</span></footer>
    </main>
  );
}
