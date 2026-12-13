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

test('homepage prefers an eligible pin and omits completed and archived papers', () => {
  const pin = paper('Pinned', '2024');
  const recent = paper('Recent', '2025', { topic: '其他' });
  const archived = paper('Archived', '2026', { id: 'Papers/90-归档/Archived.pdf', topic: '归档' });
  const reassigned = paper('Reassigned archive', '2026', { id: 'Papers/90-Archive/Reassigned.pdf' });
  const done = paper('Done', '2026', { stage: '已读完' });
  const notes = paper('Notes', '2026', { stage: '整理笔记' });
  const papers = [done, recent, reassigned, archived, notes, pin];
  const home = (id, topic = '') => c.recommendForHome(papers, topic, id).map(p => p.title);
  assert.deepEqual(home(pin.id), ['Pinned', 'Recent']);
  for (const id of ['', archived.id, reassigned.id, done.id, notes.id, 'Papers/Missing.pdf']) {
    assert.deepEqual(home(id), ['Recent', 'Pinned']);
  }
  assert.deepEqual(home(pin.id, '其他'), ['Recent']);
  assert.deepEqual(home('', '归档'), ['Archived']);
  assert.equal(c.searchPapers(papers, '').length, papers.length);
  assert.ok(c.recommend(papers, [], '').includes(archived));
  pin.stage = '已读完';
  assert.deepEqual(home(pin.id), ['Recent']);
  recent.stage = '已读完';
  assert.deepEqual(home(pin.id), []);
});

test('homepage pin is optional and only accepts a vault-relative PDF path', () => {
  assert.equal(c.hydrate({}).pinnedPaper, '');
  assert.equal(c.hydrate({ pinnedPaper: 'Papers/Folder/Pinned.PDF' }).pinnedPaper, 'Papers/Folder/Pinned.PDF');
  for (const id of ['Papers/../Pinned.pdf', 'C:/Pinned.pdf', 'Papers/Pinned.md', 123]) {
    assert.equal(c.hydrate({ pinnedPaper: id }).pinnedPaper, '');
  }
});
