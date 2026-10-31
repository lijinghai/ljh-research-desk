const test = require('node:test');
const assert = require('node:assert/strict');
const c = require('../.build/core.cjs');
const paper = (title, year, fields = {}) => ({ id: `Papers/${title}.pdf`, title, year, topic: '语义地图', stage: '待开始', notes: [], summary: '', question: '', position: '', next: '', takeaway: '', evidence: '', order: Infinity, ...fields });

test('newest-first overrides manual order, old plan ranks and an older in-progress paper', () => {
  const papers = [paper('Old', '2020', { stage: '精读', order: 1 }), paper('Recent', '2026', { order: 20 }), paper('Middle', '2025')];
  const plan = papers.map((p, i) => ({ id: p.id, order: i + 1 }));
  const before = JSON.stringify({ papers, plan });
  assert.deepEqual(c.recommend(papers, plan, '语义地图').map(p => p.year), ['2026', '2025', '2020']);
  assert.deepEqual(c.searchPapers(papers, '').map(p => p.year), ['2026', '2025', '2020']);
  assert.equal(JSON.stringify({ papers, plan }), before);
});

test('unknown years go last; same-year titles and duplicate-title paths break ties consistently', () => {
  const papers = [paper('Unknown', ''), paper('B', '2025'), paper('A', '2025', { id: 'Papers/z.pdf' }), paper('A', '2025', { id: 'Papers/a.pdf' }), paper('Bad', 'invalid'), paper('LastCentury', '1999')];
  const sorted = c.searchPapers(papers, '');
  assert.deepEqual(sorted.slice(0, 4).map(p => p.id), ['Papers/a.pdf', 'Papers/z.pdf', 'Papers/B.pdf', 'Papers/LastCentury.pdf']);
  assert.equal(sorted.slice(4).every(p => !/^\d{4}$/.test(p.year)), true);
});

test('filtered library keeps newest-first while recommendation retains stage and topic exclusions', () => {
  const papers = [paper('Old map', '2020'), paper('Done map', '2026', { stage: '已读完' }), paper('New map', '2025'), paper('Other map', '2026', { topic: '其他' }), paper('Paused map', '2026', { stage: '暂缓' }), paper('Review map', '2026', { stage: '旧完成待复核' })];
  assert.deepEqual(c.searchPapers(papers, 'map', '待开始', '语义地图').map(p => p.year), ['2025', '2020']);
  assert.deepEqual(c.recommend(papers, [], '语义地图').map(p => p.year), ['2025', '2020']);
});
