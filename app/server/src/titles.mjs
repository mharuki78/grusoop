// 기록 제목은 사용자 입력에서 만들어 별도 AI 호출 없이 바로 표시한다.
export function titleFromText(text, fallback) {
  for (const line of String(text ?? '').split('\n')) {
    const title = line.trim()
      .replace(/^(?:#{1,6}|>|[-*]+)\s+/, '')
      .replace(/^제목\s*[:：]\s*/, '')
      .replace(/^[`*"“”]+|[`*"“”]+$/g, '').trim();
    if (!/^(?:```|~~~)/.test(line.trim()) && /[\p{L}\p{N}]/u.test(title)) {
      const chars = [...title];
      return chars.length > 60 ? `${chars.slice(0, 59).join('')}…` : title;
    }
  }
  return fallback;
}

export function restoreHistoryTitle(record) {
  if (titleFromText(record.title)) return record.title;
  const data = record.data ?? {};
  if (record.kind === 'chat') {
    const firstMessage = data.messages?.find((message) => message?.role === 'user');
    return titleFromText(firstMessage?.text, firstMessage?.documents?.[0]?.name ?? '작업실 대화');
  }
  if (record.kind === 'review') return titleFromText(data.docName === '붙여넣은 문서' ? data.docText : data.docName, '문서 검토');
  return titleFromText(data.topic, record.kind === 'ideation' ? '아이디어 발굴' : '토론');
}
