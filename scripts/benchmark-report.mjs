// Match the requested release's full-run rows by column name. Reports may
// use one combined `mode` table (`FTS <version>` / `local <version>`) or
// per-mode headings (`## Zero-LLM FTS...` / `## Local embeddings...`) with an
// `overall` row under `# ... <version> ...`.
export function releaseMetrics(markdown, version) {
  const rows = new Map();
  const lines = markdown.split('\n');
  const titleHasVersion = lines.some(l => /^#\s+/.test(l) && new RegExp(`(?<![\\d.])${version.replaceAll('.', '\\.')}(?![\\d.])`).test(l));
  let columns;
  let sectionMode;
  for (const line of lines) {
    if (/^##\s+/.test(line)) {
      sectionMode = /^##\s+Zero-LLM FTS\b/i.test(line) ? 'FTS'
        : /^##\s+Local embeddings\b/i.test(line) ? 'local'
        : undefined;
      columns = undefined;
      continue;
    }
    const cells = line.split('|').slice(1, -1).map(cell => cell.replaceAll('*', '').trim());
    if (cells[0] === 'mode' || (titleHasVersion && sectionMode && cells[0] === 'slice')) {
      columns = { kind: cells[0], hit1: cells.indexOf('hit@1'), hit5: cells.indexOf('hit@5') };
      continue;
    }
    if (!columns || columns.hit1 < 0 || columns.hit5 < 0) continue;
    if (columns.kind === 'slice' && sectionMode && cells[0] === 'overall') {
      const hit1 = Number(cells[columns.hit1]);
      const hit5 = Number(cells[columns.hit5]);
      if (cells[columns.hit1] && cells[columns.hit5] && Number.isFinite(hit1) && Number.isFinite(hit5)) rows.set(sectionMode, { hit1, hit5 });
      continue;
    }
    for (const mode of ['FTS', 'local']) {
      if (cells[0] !== `${mode} ${version}`) continue;
      const hit1 = Number(cells[columns.hit1]);
      const hit5 = Number(cells[columns.hit5]);
      if (cells[columns.hit1] && cells[columns.hit5] && Number.isFinite(hit1) && Number.isFinite(hit5)) rows.set(mode, { hit1, hit5 });
    }
  }
  return rows;
}
