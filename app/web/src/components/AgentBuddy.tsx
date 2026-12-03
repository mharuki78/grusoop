import { useEffect, useRef } from 'react';
import { animate } from 'animejs';

const CHARACTERS: Record<string, number> = {
  claude: 0,
  codex: 1,
  antigravity: 2,
  gemini: 2,
  opencode: 3,
};

export function AgentBuddy({ agentId, active = false, motion = true, size = 'desk' }: {
  agentId: string;
  active?: boolean;
  motion?: boolean;
  size?: 'desk' | 'meeting' | 'work' | 'reply';
}) {
  const figure = useRef<HTMLSpanElement>(null);
  const order = [...agentId].reduce((total, char) => total + char.charCodeAt(0), 0);
  const character = CHARACTERS[agentId] ?? order % 4;

  useEffect(() => {
    if (!figure.current || !motion) return;
    const target = figure.current;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    function setup() {
      if (preference.matches) return;
      return animate(target, {
        y: active ? [0, -4, 0] : [0, -3, 0],
        rotate: active ? [0, -2, 0] : [0, 1.5, 0],
        duration: active ? 850 : 2700,
        delay: active ? 0 : order % 950,
        loop: true,
        loopDelay: active ? 140 : 1500,
        ease: 'inOutSine',
      });
    }
    let animation = setup();
    function onPreferenceChange() {
      animation?.revert();
      animation = setup();
    }
    preference.addEventListener('change', onPreferenceChange);
    return () => {
      preference.removeEventListener('change', onPreferenceChange);
      animation?.revert();
    };
  }, [active, motion, order]);

  return (
    <span className={`office-buddy office-buddy--${size}`} aria-hidden="true" data-character={character} data-working={active}>
      <span className="office-buddy-motion" ref={figure}>
        <span className="office-buddy-art" />
      </span>
      {active && <span className="office-buddy-activity"><i /><i /><i /></span>}
    </span>
  );
}
