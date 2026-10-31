const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('js-yaml');
const c = require('../.build/core.cjs');
const paths = { library: 'Papers', tasks: 'Reading', notes: 'Notes', plan: 'Reading/plan.md' };
const pdf = { path: 'Papers/07-semantic-mapping/2022-Hydra.pdf' };
const task = (yaml = '', body = '') => ({ path: 'Reading/阅读 2022 Hydra.md', text: `---\n${yaml}\n---\n[[${pdf.path}]]\n${body}` });
const resolve = (link, source) => {
  if (link === '阅读 2022 Hydra') return 'Reading/阅读 2022 Hydra.md';
  return [pdf.path, 'Notes/2022-Hydra.md', 'Papers/assets/figures/overview.png', 'Papers/assets/diagrams/Hydra.md'].includes(link) ? link : undefined;
};
function snapshot(docs = [], records = {}) { return c.buildSnapshot([pdf, ...docs], paths, load, resolve, records); }
const row = '| 01 | 2026-11-02 | 2026-11-04 | W1 几何地图 | [[阅读 2022 Hydra]] | 节点存什么？ | 结构图 |';
test('indexes only PDFs inside configured folder boundary', () => {
  const s = c.buildSnapshot([pdf, { path: 'Papers-other/hidden.pdf' }, { path: 'Papers/a.PDF' }], paths, load, resolve);
  assert.equal(s.papers.length, 2); assert.equal(snapshot().papers[0].stage, '待开始');
});
test('AI prepared note never creates done progress', () => {
  const s = snapshot([task('状态: 待办\n备注: 已有单篇精读笔记'), { path: 'Notes/2022-Hydra.md', text: `---\nstatus: prepared-for-review\n---\n[[${pdf.path}]]` }]);
  assert.equal(s.papers[0].stage, '待开始'); assert.equal(s.papers[0].notes[0].prepared, true);
});
test('legacy completed task without independent reading evidence requires review', () => assert.equal(snapshot([task('状态: 已完成')]).papers[0].stage, '旧完成待复核'));
test('explicit reading stage has precedence; percent 100 does not imply completion', () => {
  const p = snapshot([task('状态: 已完成\n阅读阶段: 粗读\n阅读进度: 100')]).papers[0]; assert.equal(p.stage, '粗读'); assert.equal(p.percent, 100);
});
test('existing fine-reading note plus legacy marker preserves existing completed evidence', () => {
  assert.equal(snapshot([task('备注: 已有单篇精读笔记，待补充'), { path: 'Notes/2022-Hydra.md', text: `[[${pdf.path}]]` }]).papers[0].stage, '已读完');
});
test('prepared notice in body is respected even without YAML marker', () => {
  const p = snapshot([task(), { path: 'Notes/2022-Hydra.md', text: `未做本人原文复核\n[[${pdf.path}]]` }]).papers[0]; assert.equal(p.notes[0].prepared, true);
});
test('independent records override without mutating source documents', () => {
  const docs = [task('状态: 待办')], before = JSON.stringify(docs), r = c.validateRecord({ stage: '精读', percent: 35, page: 6 });
  const p = snapshot(docs, { [pdf.path]: r }).papers[0]; assert.equal(p.stage, '精读'); assert.equal(p.page, 6); assert.equal(p.origin, '本人登记'); assert.equal(JSON.stringify(docs), before);
});
test('record validation rejects invalid stages, percentages and fractional pages', () => {
  for (const r of [{ stage: '自动读完' }, { stage: '粗读', percent: 101 }, { stage: '粗读', percent: NaN }, { stage: '粗读', page: 1.5 }, { stage: '粗读', page: 0 }]) assert.throws(() => c.validateRecord(r));
  assert.equal(c.validateRecord({ stage: '待开始', percent: null, page: null }).percent, null);
});
test('malformed YAML is isolated and reported', () => { const s = snapshot([task('bad: [')]); assert.equal(s.papers.length, 1); assert.equal(s.issues.length, 1); });
test('duplicate tasks and unresolved PDF links are reported', () => {
  const s = snapshot([task(), { ...task(), path: 'Reading/阅读 another.md' }, { path: 'Reading/阅读 missing.md', text: '[[missing.pdf]]' }]); assert.equal(s.issues.length, 2);
});
test('links are resolved by actual PDF path, never a fuzzy title', () => {
  const s = c.buildSnapshot([pdf, { path: 'Papers/2023-Hydra.pdf' }, task()], paths, load, resolve); assert.equal(s.papers.filter(p => p.task).length, 1); assert.equal(s.papers.find(p => p.task).id, pdf.path);
});
test('plan parser reads original seven-column timeline', () => { const s = snapshot([task(), { path: paths.plan, text: row }]); assert.equal(s.plan.length, 1); assert.equal(s.plan[0].id, pdf.path); });
test('plan link alias pipes are protected', () => {
  const s = snapshot([task(), { path: paths.plan, text: row.replace('[[阅读 2022 Hydra]]', '[[阅读 2022 Hydra|Hydra]]') }]); assert.equal(s.plan.length, 1);
});
test('invalid dates, duplicates and missing links cannot become valid plan rows', () => {
  const s = snapshot([task(), { path: paths.plan, text: [row, row, row.replace('2026-11-02', '2026-02-30'), row.replace('阅读 2022 Hydra', 'missing')].join('\n') }]); assert.equal(s.plan.length, 1); assert.equal(s.issues.length, 3);
});
test('recommendation skips completed, paused and review; same-year papers use title order', () => {
  const base = snapshot().papers[0];
  const papers = ['待开始', '已读完', '暂缓', '旧完成待复核', '精读'].map((stage, i) => ({ ...base, id: `Papers/${i}.pdf`, title: String(i), stage }));
  assert.deepEqual(c.recommend(papers, [], '').map(p => p.stage), ['待开始', '精读']);
});
test('search includes evidence and respects stage/topic/material constraints', () => {
  const p = { ...snapshot().papers[0], evidence: 'Table 3 p.6', question: '关联失败', topic: '语义地图' };
  assert.equal(c.searchPapers([p], 'TABLE 3', '', '语义地图', 'question').length, 1); assert.equal(c.searchPapers([p], '', '精读').length, 0); assert.equal(c.searchPapers([p], '', '', '', 'notes').length, 0);
});
test('generated plan uses weekdays, preserves questions, never modifies reading stages', () => {
  const s = snapshot([task(), { path: paths.plan, text: row }]); const before = JSON.stringify(s.papers);
  const result = c.generatePlan(s.papers, s.plan, '', '2026-10-31', 75); assert.equal(result[0].start, '2026-11-02'); assert.equal(result[0].end, '2026-11-04'); assert.equal(result[0].question, '节点存什么？'); assert.equal(JSON.stringify(s.papers), before);
});
test('budget validation and export use portable wikilinks', () => {
  assert.throws(() => c.generatePlan([], [], '', 'bad', 75)); assert.throws(() => c.generatePlan([], [], '', '2026-11-02', 30));
  const s = snapshot([task(), { path: paths.plan, text: row }]); assert.match(c.exportPlan(s.plan, s.papers), /\[\[Papers\/07-semantic-mapping\/2022-Hydra.pdf\]\]/);
});
test('hydrate drops corrupt data, future visits and unsafe paths', () => {
  const d = c.hydrate({ paths: { library: '../escape', tasks: 'C:\\private' }, minutes: 900, start: '2026-02-30', records: { 'Papers/bad.pdf': { stage: 'wrong' } }, history: [{ id: 'Papers/a.pdf', at: '2999-01-01' }], plan: [{ id: 'bad' }] });
  assert.equal(d.paths.library, ''); assert.equal(d.paths.tasks, ''); assert.equal(d.minutes, 75); assert.deepEqual(d.records, {}); assert.equal(d.history.length, 0); assert.equal(d.plan, null);
});
test('valid native overrides survive serialization', () => {
  const d = c.emptyData(); d.records[pdf.path] = c.validateRecord({ stage: '粗读', page: 3 }); assert.equal(c.hydrate(JSON.parse(JSON.stringify(d))).records[pdf.path].page, 3);
});
test('local resources only; external figures are not silently requested', () => {
  const p = snapshot([{ path: 'Notes/2022-Hydra.md', text: `[[${pdf.path}]] ![[Papers/assets/figures/overview.png]] ![[Papers/assets/diagrams/Hydra.md]] ![remote](https://example.com/image.png)` }]).papers[0]; assert.equal(p.figure, 'Papers/assets/figures/overview.png'); assert.equal(p.diagrams.length, 1);
});
test('auto detection proposes vault-relative library paths', () => {
  const found = c.detectPaths([{ path: 'notes/资料库/VLN论文库/07/a.pdf' }, { path: 'notes/阅读/阅读 Hydra.md' }, { path: 'notes/论文精读/2022-Hydra.md' }, { path: 'notes/阅读/语义地图阅读时间线.md' }]);
  assert.equal(found.library, 'notes/资料库/VLN论文库'); assert.equal(found.notes, 'notes/论文精读');
});
test('root-level library detection and unclassified PDFs remain portable', () => {
  assert.equal(c.detectPaths([{ path: 'VLN论文库/a.pdf' }]).library, 'VLN论文库');
  assert.equal(c.buildSnapshot([{ path: 'Papers/a.pdf' }], paths, load, resolve).papers[0].topic, '未分类');
});
test('reload preserves original reading timestamp and rejects malformed plan types', () => {
  const d = c.emptyData(), timestamp = '2026-01-01T00:00:00.000Z';
  d.records[pdf.path] = { ...c.validateRecord({ stage: '精读' }), updated: timestamp };
  assert.equal(c.hydrate(d).records[pdf.path].updated, timestamp);
  assert.equal(c.hydrate({ plan: [{ id: 123 }] }).plan, null);
});
