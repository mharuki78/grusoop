// 업로드된 문서에서 텍스트를 꺼내고, 수정본을 DOCX로 만든다
import { createRequire } from 'node:module';
import JSZip from 'jszip';
import { load } from 'cheerio';
import mammoth from 'mammoth';
import { Document, HeadingLevel, Packer, Paragraph, ShadingType, Table, TableCell, TableLayoutType, TableRow, TextRun, WidthType } from 'docx';

const require = createRequire(import.meta.url);
// pdf-parse의 index.js는 ESM에서 불러오면 테스트 파일을 읽으려 해서, 본체를 직접 불러온다
const pdfParse = require('pdf-parse/lib/pdf-parse.js');

function xmlText(xml, tag) {
  const re = new RegExp(`<${tag}[^>]*>([^<]*)</${tag}>`, 'g');
  const out = [];
  for (const m of xml.matchAll(re)) out.push(m[1]);
  return out.join(' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/&quot;/g, '"');
}

function byNumber(a, b) {
  return Number(a.match(/(\d+)\.xml$/)?.[1] ?? 0) - Number(b.match(/(\d+)\.xml$/)?.[1] ?? 0);
}

export async function extractText(name, buffer) {
  const ext = name.toLowerCase().split('.').pop();
  switch (ext) {
    case 'md':
    case 'txt':
      return buffer.toString('utf8');
    case 'docx':
      return (await mammoth.extractRawText({ buffer })).value;
    case 'pdf':
      // Chrome(Skia)이 만든 PDF는 한글 글꼴의 띄어쓰기를 U+0001로 적어 두는 경우가 있다. 글자로 쓰이지 않는 제어 문자는 띄어쓰기로 바꾼다
      return (await pdfParse(buffer)).text.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ' ');
    case 'pptx': {
      const zip = await JSZip.loadAsync(buffer);
      const slides = Object.keys(zip.files).filter((f) => /^ppt\/slides\/slide\d+\.xml$/.test(f)).sort(byNumber);
      const parts = await Promise.all(slides.map(async (f, i) => `## 슬라이드 ${i + 1}\n${xmlText(await zip.file(f).async('string'), 'a:t')}`));
      return parts.join('\n\n');
    }
    case 'xlsx': {
      const zip = await JSZip.loadAsync(buffer);
      const shared = zip.file('xl/sharedStrings.xml');
      const sharedXml = shared && load(await shared.async('string'), { xml: true });
      const strings = sharedXml ? sharedXml('si').map((_, element) => sharedXml(element).find('t').text()).get() : [];
      const sheets = Object.keys(zip.files).filter((f) => /^xl\/worksheets\/sheet\d+\.xml$/.test(f)).sort(byNumber);
      const out = [];
      for (const [i, f] of sheets.entries()) {
        const $ = load(await zip.file(f).async('string'), { xml: true });
        const rows = $('sheetData > row').map((_, row) => $(row).children('c').map((__, element) => {
          const cell = $(element);
          const type = cell.attr('t');
          const value = cell.children('v').text();
          if (type === 's') return value === '' ? '' : strings[Number(value)] ?? '';
          if (type === 'inlineStr') return cell.find('is t').text();
          if (type === 'b') return value === '1' ? 'TRUE' : value === '0' ? 'FALSE' : '';
          return value;
        }).get().join(' | ')).get();
        out.push(`## 시트 ${i + 1}\n${rows.join('\n')}`);
      }
      return out.join('\n\n');
    }
    case 'hwpx': {
      const zip = await JSZip.loadAsync(buffer);
      const sections = Object.keys(zip.files).filter((f) => /^Contents\/section\d+\.xml$/.test(f)).sort(byNumber);
      const parts = await Promise.all(sections.map(async (f) => xmlText(await zip.file(f).async('string'), 'hp:t')));
      return parts.join('\n\n');
    }
    case 'hwp':
      throw new Error('HWP(구버전) 파일은 아직 읽을 수 없습니다. 한글에서 HWPX나 PDF로 저장해 올려 주세요.');
    default:
      throw new Error(`지원하지 않는 형식입니다: .${ext}`);
  }
}

export async function extractChatDocuments(files = []) {
  if (!Array.isArray(files) || files.length > 4) throw new Error('문서는 한 번에 4개까지 첨부할 수 있습니다.');
  let remaining = 40000;
  const documents = [];
  for (const file of files) {
    const name = String(file?.name ?? '').replace(/[\\/]/g, '_').trim().slice(0, 240);
    if (!/\.(docx|pdf|pptx|xlsx|hwpx|md|txt)$/i.test(name)) {
      throw new Error('지원 형식을 확인하세요. PowerPoint는 .pptx, Excel은 .xlsx 파일을 선택하세요.');
    }
    if (typeof file.base64 !== 'string' || !file.base64 || file.base64.length > Math.ceil(10 * 1024 * 1024 / 3) * 4) {
      throw new Error(`${name} 파일을 읽을 수 없습니다. 문서는 파일당 10MB까지 첨부할 수 있습니다.`);
    }
    const source = Buffer.from(file.base64, 'base64');
    const raw = (await extractText(name, source).catch(() => { throw new Error(`${name} 파일을 열지 못했습니다. 손상되었거나 암호가 걸려 있는지 확인하세요.`); })).trim();
    const text = raw.slice(0, Math.min(remaining, 16000));
    remaining -= text.length;
    documents.push({ name, text, truncated: raw.length > text.length });
  }
  return documents;
}

// 마크다운의 제목·목록·문단을 Word 문서로 옮긴다
// 마크다운 표(| 칸 | 칸 |)는 Word 표로 옮긴다. 구분 줄(|---|)은 건너뛰고 첫 줄을 머리글로 둔다.
export async function markdownToDocx(markdown) {
  const HEADINGS = [HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3];
  const runsOf = (text) =>
    text
      .split(/(\*\*[^*]+\*\*)/)
      .filter(Boolean)
      .map((part) => (part.startsWith('**') ? new TextRun({ text: part.slice(2, -2), bold: true }) : new TextRun(part)));
  const cellsOf = (line) => line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim().replace(/<br\s*\/?>/gi, ' / '));
  const children = [];
  const lines = markdown.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) {
        if (!/^\s*\|?\s*:?-{2,}/.test(lines[i])) rows.push(cellsOf(lines[i]));
        i++;
      }
      i--;
      const width = Math.max(...rows.map((r) => r.length));
      // 폭은 고정 단위(DXA)로 준다. 비율로 주면 일부 프로그램에서 표가 세로로 찌그러진다. 본문 폭은 약 9000 DXA.
      const col = Math.floor(9000 / width);
      children.push(
        new Table({
          width: { size: col * width, type: WidthType.DXA },
          columnWidths: Array(width).fill(col),
          layout: TableLayoutType.FIXED,
          rows: rows.map(
            (r, ri) =>
              new TableRow({
                tableHeader: ri === 0,
                children: Array.from({ length: width }, (_, ci) =>
                  new TableCell({
                    width: { size: col, type: WidthType.DXA },
                    ...(ri === 0 && { shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'EEEEEE' } }),
                    children: [new Paragraph({ children: ri === 0 ? [new TextRun({ text: r[ci] ?? '', bold: true })] : runsOf(r[ci] ?? '') })],
                  }),
                ),
              }),
          ),
        }),
      );
      continue;
    }
    const h = line.match(/^(#{1,3})\s+(.*)$/);
    if (h) children.push(new Paragraph({ text: h[2], heading: HEADINGS[h[1].length - 1] }));
    else {
      const li = line.match(/^\s*[-*]\s+(.*)$/);
      if (li) children.push(new Paragraph({ children: runsOf(li[1]), bullet: { level: 0 } }));
      else children.push(new Paragraph({ children: runsOf(line) }));
    }
  }
  return Packer.toBuffer(new Document({ sections: [{ children }] }));
}

// 리뷰 의견 목록을 판정별 표로 만든 Word 문서
export async function reviewItemsToDocx({ docName, reviewers = [], items = [] }) {
  const who = (key) => {
    const r = reviewers.find((x) => x.key === key);
    return r ? `${r.label}${r.persona?.name ? ` · ${r.persona.name}` : ''}` : key;
  };
  const cell = (text, { bold = false, width, fill } = {}) =>
    new TableCell({
      width: { size: width, type: WidthType.PERCENTAGE },
      ...(fill && { shading: { type: ShadingType.CLEAR, color: 'auto', fill } }),
      children: [new Paragraph({ children: [new TextRun({ text: String(text ?? ''), bold, size: 19 })] })],
    });
  const COLS = [
    ['위치', 18],
    ['의견', 52],
    ['낸 AI', 18],
    ['공통 지적', 12],
  ];
  const children = [
    new Paragraph({ text: `${docName} 리뷰 의견`, heading: HeadingLevel.HEADING_1 }),
    new Paragraph({ text: `리뷰어 ${reviewers.length}명 · 의견 ${items.length}개 · ${new Date().toLocaleDateString('ko-KR')}` }),
  ];
  for (const sev of ['중요', '보통', '제안']) {
    const group = items.filter((it) => it.severity === sev);
    if (!group.length) continue;
    children.push(new Paragraph({ text: `${sev} (${group.length}개)`, heading: HeadingLevel.HEADING_2 }));
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({ tableHeader: true, children: COLS.map(([t, w]) => cell(t, { bold: true, width: w, fill: 'EEEEEE' })) }),
          ...group.map(
            (it) =>
              new TableRow({
                children: [cell(it.location || '전체', { width: 18 }), cell(it.text, { width: 52 }), cell(who(it.reviewer), { width: 18 }), cell(it.common ? '공통' : '', { width: 12 })],
              }),
          ),
        ],
      }),
    );
  }
  return Packer.toBuffer(new Document({ sections: [{ children }] }));
}
