import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';
import JSZip from 'jszip';

const fixture = await mkdtemp(path.join(os.tmpdir(), 'baegot-workroom-test-'));
process.env.GRUSOOP_DATA_DIR = path.join(fixture, 'data');
process.env.GRUSOOP_WORKSPACE_DIR = path.join(fixture, 'workspace');
const { titleFromText } = await import('../src/titles.mjs');
const { listHistory, getHistory, saveSettings } = await import('../src/store.mjs');
const { chatInfo, startChat } = await import('../src/chat.mjs');
const { extractChatDocuments } = await import('../src/files.mjs');
const { usageSummary } = await import('../src/agents.mjs');
after(() => rm(fixture, { recursive: true, force: true }));

async function officeFile(name, entries) {
  const zip = new JSZip();
  for (const [part, xml] of Object.entries(entries)) zip.file(part, xml);
  return { name, base64: await zip.generateAsync({ type: 'base64' }) };
}

test('legacy empty titles use the saved topic, and unreadable records are skipped', async () => {
  const history = path.join(fixture, 'data', 'history');
  await mkdir(history, { recursive: true });
  const record = {
    id: 'fixture-debate', kind: 'debate', title: '```', createdAt: '2026-12-02T00:00:00Z',
    data: { topic: '# 상품 페이지 개선\n검토할 항목을 정리합니다.' },
  };
  await writeFile(path.join(history, 'fixture-debate.json'), JSON.stringify(record));
  await writeFile(path.join(history, 'incomplete.json'), '{');
  assert.equal((await getHistory(record.id)).title, '상품 페이지 개선');
  const rows = await listHistory();
  assert.equal(rows.length, 1);
  assert.equal(rows[0].title, '상품 페이지 개선');
  assert.equal(titleFromText('\n```markdown\n## 영업 자료 검토\n```'), '영업 자료 검토');
});

test('the working room extracts PowerPoint text and Excel shared and inline cells', async () => {
  const slides = await officeFile('기획.pptx', {
    'ppt/slides/slide2.xml': '<p:sld><a:t>두 번째</a:t></p:sld>',
    'ppt/slides/slide1.xml': '<p:sld><a:t>첫 번째</a:t></p:sld>',
  });
  const sheet = await officeFile('매출.xlsx', {
    'xl/sharedStrings.xml': '<sst><si><t>상품명 &amp; 수량</t></si></sst>',
    'xl/worksheets/sheet1.xml': '<worksheet><sheetData><row r="1"><c t="s"><v>0</v></c><c t="inlineStr"><is><t>시험 상품</t></is></c><c r="C1"/><c><v>42</v></c></row></sheetData></worksheet>',
  });
  const [presentation, spreadsheet] = await extractChatDocuments([slides, sheet]);
  assert.match(presentation.text, /슬라이드 1\n첫 번째\n\n## 슬라이드 2\n두 번째/);
  assert.match(spreadsheet.text, /상품명 & 수량 \| 시험 상품 \|  \| 42/);
  await assert.rejects(extractChatDocuments([{ ...sheet, name: '구형.xls' }]), /지원 형식/);
});

test('an attachment-only chat uses the selected work root and starts with the file name', async () => {
  const workRoot = path.join(fixture, 'debate');
  await mkdir(workRoot);
  await saveSettings({ workspaceRoot: workRoot });
  const file = { name: '업무 메모.txt', base64: Buffer.from('시험 문서 본문').toString('base64') };
  const session = await startChat({ seat: { agentId: 'synthetic-unsupported', label: '시험' }, files: [file] });
  for (let i = 0; i < 30 && chatInfo(session).status === 'running'; i += 1) await delay(20);
  assert.equal(chatInfo(session).status, 'idle');
  assert.equal(chatInfo(session).title, file.name);
  assert.equal(path.dirname(session.workspace), workRoot);
  assert.equal(chatInfo(session).messages[0].documents[0].text, '시험 문서 본문');
});

test('usage separates new connections from work without assigning old calls a guessed purpose', () => {
  const [claude] = usageSummary({ claude: { days: {
    '2026-12-02': { calls: 8, failures: 1, ms: 12000, byPurpose: { work: 3, connection: 2 }, input: 16, cacheRead: 1200, counted: 3, cost: 1.25 },
    '2026-11-20': { calls: 2, failures: 2, ms: 4000 },
    '2026-11-02': { calls: 99, failures: 99, ms: 10000 },
  } } }, new Date('2026-12-02T05:00:00Z'));
  assert.deepEqual([claude.ranges.week.work, claude.ranges.week.connection, claude.ranges.week.legacy], [3, 2, 3]);
  assert.equal(claude.ranges.week.failures, 1);
  assert.equal(claude.ranges.month.failures, 3);
  assert.equal(claude.ranges.month.legacy, 5);
  assert.equal(claude.ranges.month.tokens.calls, 10);
});
