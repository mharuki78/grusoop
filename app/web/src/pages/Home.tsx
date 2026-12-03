import { useEffect } from 'react';
import {
  ArrowRightIcon,
  ArrowUpRightIcon,
  ChatBubbleLeftRightIcon,
  DocumentTextIcon,
  LightBulbIcon,
  PencilSquareIcon,
} from '@heroicons/react/24/outline';
import { AgentBuddy } from '../components/AgentBuddy';
import { AgentIcon } from '../components/AgentIcon';
import { Shell } from '../components/Shell';
import { isListedAgent, useApp } from '../state';

const TASKS = [
  { path: 'ideation', title: '아이디어 발굴', description: '같은 주제, 여러 관점', icon: LightBulbIcon, tone: 'peach' },
  { path: 'review', title: '문서 검토', description: '기획서와 보고서에 의견 받기', icon: DocumentTextIcon, tone: 'mint' },
  { path: 'chat', title: '작업실', description: 'AI와 대화하고 파일 만들기', icon: PencilSquareIcon, tone: 'blue' },
];

export function Home() {
  const { agents, history, refreshHistory } = useApp();
  const available = (agents ?? []).filter((agent) => agent.installed && agent.runnable && isListedAgent(agent));
  const running = history.filter((entry) => entry.running);

  useEffect(() => {
    const refreshVisible = () => {
      if (document.visibilityState === 'visible') refreshHistory();
    };
    const timer = window.setInterval(refreshVisible, 5000);
    document.addEventListener('visibilitychange', refreshVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refreshVisible);
    };
  }, [refreshHistory]);

  return (
    <Shell title="홈" className="office-shell" wide>
      <main className="office-home">
        <section className="office-hero" aria-labelledby="office-title">
          <div className="office-hero-copy">
            <h1 id="office-title">무슨 일부터<br />같이 해볼까요?</h1>
            <p>AI 동료와 아이디어를 나누고<br className="office-hero-break" /> 다음에 할 일을 정해보세요.</p>
            <a className="office-ui-btn office-primary" href="#/debate"><ChatBubbleLeftRightIcon aria-hidden="true" /> 새 회의 시작</a>
          </div>
          <img className="office-scene" src="/office/meeting.webp" alt="" width={1000} height={750} fetchPriority="high" draggable={false} />
        </section>

        <nav className="office-tasks" aria-label="업무 바로가기">
          {TASKS.map(({ path, title, description, icon: Icon, tone }) => (
            <a className="office-task" href={`#/${path}`} key={path} data-tone={tone}>
              <span className="office-task-icon"><Icon aria-hidden="true" /></span>
              <span className="office-task-text"><strong>{title}</strong><span>{description}</span></span>
              <ArrowRightIcon className="office-task-arrow" aria-hidden="true" />
            </a>
          ))}
        </nav>

        <section className="office-team" aria-labelledby="office-team-title">
          <div className="office-section-top">
            <h2 id="office-team-title">AI 동료</h2>
            <a className="office-settings-link" href="#/settings/agents">연결 관리 <ArrowUpRightIcon aria-hidden="true" /></a>
          </div>
          {agents === null ? (
            <p className="office-empty" role="status">AI 동료를 확인하는 중입니다.</p>
          ) : available.length ? (
            <div className="office-desks">
              {available.map((agent) => {
                const job = running.find((entry) => entry.kind === 'chat'
                  ? entry.agents?.[0]?.id === agent.id
                  : entry.agents?.some(({ id }) => id === agent.id));
                const unavailable = agent.status === 'login' || agent.status === 'error';
                const status = job ? '작업 참여 중' : agent.status === 'ready' ? '대화 가능' : unavailable ? '연결 확인 필요' : '연결 테스트 전';
                const action = job ? '작업 열기' : unavailable ? '연결 확인' : '대화 열기';
                const href = job ? `#/${job.kind}/${job.id}` : unavailable ? '#/settings/agents' : `#/chat?agent=${encodeURIComponent(agent.id)}`;
                return (
                  <a key={agent.id} className="office-desk" href={href} aria-label={`${agent.name} ${action}`} data-state={job ? 'active' : unavailable ? 'attention' : agent.status}>
                    <div className="office-desk-avatar">
                      <AgentBuddy agentId={agent.id} active={Boolean(job)} motion={!unavailable} />
                    </div>
                    <div className="office-desk-copy">
                      <div className="office-desk-name"><AgentIcon id={agent.id} name={agent.name} size={20} /><strong>{agent.name}</strong></div>
                      <span className="office-status"><span aria-hidden="true" />{status}</span>
                      <span className="office-desk-action">{action} <ArrowUpRightIcon aria-hidden="true" /></span>
                    </div>
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="office-empty">
              <p>아직 연결된 AI 동료가 없습니다.</p>
              <a href="#/settings/agents">AI 연결하기 <ArrowRightIcon aria-hidden="true" /></a>
            </div>
          )}
        </section>
      </main>
    </Shell>
  );
}
