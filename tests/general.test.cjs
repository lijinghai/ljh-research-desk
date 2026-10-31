const { test } = require('node:test');
const assert = require('node:assert/strict');
const { load } = require('js-yaml');
const c = require('../.build/core.cjs');
const paths = { library: 'Papers', tasks: 'Reading', notes: 'Notes', plan: '' };
test('arbitrary disciplines use folder topics without a VLN category dictionary', () => {
  const s = c.buildSnapshot([{ path: 'Papers/02-Psychology/2024-Study.pdf' }, { path: 'Papers/历史学/Archive.pdf' }], paths, load, l => l);
  assert.deepEqual(s.papers.map(p => p.topic).sort(), ['Psychology', '历史学'].sort());
});
test('English task metadata and arbitrary task/note filenames link by PDF path', () => {
  const id = 'Papers/Study.pdf';
  const docs = [{ path: id }, { path: 'Reading/My-study.md', text: `---\ntitle: Study title\nyear: 2024\ntopic: Medicine\nstage: reading\npage: 7\npercent: 100\nquestion: What is the control?\nevidence: Table 2\n---\n[[${id}]]` }, { path: 'Notes/Methods.md', text: `[[${id}]]\n![[Images/overview.png]]` }];
  const p = c.buildSnapshot(docs, paths, load, l => l).papers[0];
  assert.equal(p.title, 'Study title'); assert.equal(p.year, '2024'); assert.equal(p.topic, 'Medicine');
  assert.equal(p.stage, '精读'); assert.equal(p.page, 7); assert.equal(p.notes.length, 1); assert.equal(p.figure, 'Images/overview.png');
  assert.equal(p.evidence, 'Table 2');
});
test('generic path suggestions work for multidisciplinary library and remain proposals', () => {
  assert.deepEqual(c.detectPaths([{ path: 'Papers/Biology/A.pdf' }, { path: 'Reading/A.md' }, { path: 'Notes/A.md' }, { path: 'Reading/reading-plan.md' }]), { ...paths, plan: 'Reading/reading-plan.md' });
});
test('URI schemes are rejected as local paths', () => {
  for (const p of ['https://example.test/a.png', 'file:///tmp/x', 'data:image/png,x', '../x', 'C:/x']) assert.equal(c.validFolder(p), false);
});
test('configured timeline inside tasks folder is not mistaken for a paper task', () => {
  const id = 'Papers/Study.pdf', planPath = 'Reading/reading-plan.md';
  const docs = [{ path: id }, { path: planPath, text: `[[${id}]]` }, { path: 'Reading/Study.md', text: `---\ntitle: Correct title\n---\n[[${id}]]` }];
  const s = c.buildSnapshot(docs, { ...paths, plan: planPath }, load, l => l);
  assert.equal(s.papers[0].title, 'Correct title'); assert.deepEqual(s.issues, []);
});
