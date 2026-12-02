// AI CLI에 넘길 환경변수. Grusoop 서버를 다른 Claude Code 세션 안에서 띄우면(개발 중) 그 세션의 표시와 통신 토큰이
// 그대로 물려 오는데, 그러면 Claude가 대화 기록 저장을 끄고(세션을 이어 가지 못함) 남의 세션 토큰이 CLI에 넘어간다. 이것들은 뺀다.
// CLAUDE_CODE_USE_BEDROCK 같은 사용자 설정은 그대로 둔다.
import path from 'node:path';

const PARENT_SESSION = new Set([
  'CLAUDECODE',
  'CLAUDE_PID',
  'CLAUDE_EFFORT',
  'CLAUDE_CODE_ENTRYPOINT',
  'CLAUDE_CODE_EXECPATH',
  'CLAUDE_CODE_SESSION_ID',
  'CLAUDE_CODE_CHILD_SESSION',
  'CLAUDE_CODE_SESSION_ATTENDED',
  'CLAUDE_CODE_MESSAGING_SOCKET',
  'CLAUDE_CODE_MESSAGING_TOKEN',
  'CLAUDE_CODE_PLUGIN_DIRS',
]);

export function childEnv(extra = {}, parent = process.env, platform = process.platform) {
  const env = {};
  for (const [k, v] of Object.entries(parent)) if (!PARENT_SESSION.has(k)) env[k] = v;
  const merged = { ...env, ...extra };
  if (platform !== 'win32') return merged;

  // A running server keeps its old PATH after a CLI installer updates the user PATH.
  // Antigravity's official Windows installer uses %LOCALAPPDATA%\agy\bin.
  const pathKeys = Object.keys(merged).filter((key) => key.toLowerCase() === 'path');
  const inheritedPath = merged[pathKeys.at(-1)] ?? '';
  const localAppData = merged[Object.keys(merged).find((key) => key.toUpperCase() === 'LOCALAPPDATA')];
  const entries = String(inheritedPath).split(';').filter(Boolean);
  if (localAppData) entries.push(path.win32.join(localAppData, 'agy', 'bin'));
  const seen = new Set();
  const searchPath = entries.filter((entry) => {
    const key = entry.replace(/[\\/]+$/, '').toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  // Node's Windows spawn only uses one of differently cased PATH keys.
  for (const key of pathKeys) delete merged[key];
  merged.PATH = searchPath.join(';');
  return merged;
}
