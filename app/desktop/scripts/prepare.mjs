import { access } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../../', import.meta.url));
const npm = process.env.npm_execpath;
if (!npm) throw new Error('npm run prepare-app으로 실행하세요.');
for (const file of ['app/server/node_modules/express/package.json', 'app/server/node_modules/node-pty/package.json', 'app/desktop/build/baegot-icon.ico']) {
  try { await access(fileURLToPath(new URL(`../../../${file}`, import.meta.url))); }
  catch { throw new Error(`필요한 파일이 없습니다: ${file}. 저장소 루트에서 npm run setup을 먼저 실행하세요.`); }
}
const build = spawnSync(process.execPath, [npm, '--prefix', 'app/web', 'run', 'build'], { cwd: root, stdio: 'inherit' });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);
console.log('배곧회의실 Windows 앱 준비 완료');
