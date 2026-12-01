// User-facing copy derived from /api/market results.

export function postingScope(scope, location) {
  if (scope === 'global') return ' worldwide';
  return scope === 'location' ? ' in ' + location : '';
}

/** Plain-language note for a partial count (some boards or postings could not be read). */
export function partialNote(m) {
  const parts = [];
  if (m.boards && m.boards.ok < m.boards.queried) parts.push(`${m.boards.queried - m.boards.ok} of ${m.boards.queried} job boards didn’t respond`);
  if (m.detailsFailed > 0) parts.push(`${m.detailsFailed} matching posting${m.detailsFailed === 1 ? '' : 's'} couldn’t be read`);
  if (m.truncated > 0) parts.push(`${m.truncated} skipped due to request limits`);
  return `Partial count: ${parts.join(', ') || 'some sources were unavailable'}. Try again in a few minutes for a fuller sample.`;
}
