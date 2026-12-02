import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const npm = process.env.npm_execpath;
if (!npm) throw new Error('저장소 루트에서 npm run setup을 실행하세요.');
const root = fileURLToPath(new URL('../', import.meta.url));
for (const args of [
  ['--prefix', 'app/server', 'ci'],
  ['--prefix', 'app/web', 'ci'],
  ['--prefix', 'app/web', 'run', 'build'],
]) {
  const result = spawnSync(process.execPath, [npm, ...args], { cwd: root, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
console.log('배곧회의실 준비 완료. npm start 또는 .\\app\\start.ps1로 로컬 서버를 실행하세요.');
