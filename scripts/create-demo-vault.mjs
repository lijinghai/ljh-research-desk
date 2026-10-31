import { mkdir, readdir, writeFile, copyFile } from 'node:fs/promises';
import { resolve, isAbsolute, join } from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { demoPapers, demoPlan } = require('../.build/demo.cjs');
const { emptyData, exportPlan, validateRecord } = require('../.build/core.cjs');
const input = process.argv[2];
if (!input || !isAbsolute(input)) throw new Error('Supply an absolute path to a NEW, EMPTY directory outside your real vault.');
const target = resolve(input);
await mkdir(target, { recursive: true });
if ((await readdir(target)).length) throw new Error('Refusing to overwrite a non-empty directory.');
const put = async (path, value) => { const full = join(target, path); await mkdir(resolve(full, '..'), { recursive: true }); await writeFile(full, value); };
// Minimal original PDF fixtures. Eight pages; no copyrighted paper content or claims.
function pdf(title) {
  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', ''];
  const kids = [];
  for (let page = 1; page <= 8; page++) {
    const n = objects.length + 1; kids.push(`${n} 0 R`);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 19 0 R >> >> /Contents ${n + 1} 0 R >>`);
    const content = `BT /F1 22 Tf 55 740 Td (RESEARCH DESK / DEMO ONLY) Tj 0 -55 Td /F1 16 Tf (${title}) Tj 0 -40 Td (Fictional document - not a research paper.) Tj 0 -30 Td (No academic findings or user data.) Tj 0 -80 Td (Page ${page} of 8) Tj ET`;
    objects.push(`<< /Length ${Buffer.byteLength(content)} >>\nstream\n${content}\nendstream`);
  }
  objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  objects[1] = `<< /Type /Pages /Count 8 /Kids [${kids.join(' ')}] >>`;
  let out = '%PDF-1.4\n', offsets = [0];
  objects.forEach((obj, i) => { offsets.push(Buffer.byteLength(out)); out += `${i + 1} 0 obj\n${obj}\nendobj\n`; });
  const start = Buffer.byteLength(out);
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n` + offsets.slice(1).map(n => String(n).padStart(10, '0') + ' 00000 n \n').join('');
  return Buffer.from(out + `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
}
for (const p of demoPapers) {
  await put(p.id, pdf(p.title));
  const meta = { title: p.title, year: p.year, topic: p.topic, summary: p.summary, question: p.question, stage: p.stage, percent: p.percent, page: p.page, position: p.position, next: p.next };
  await put(p.task, '---\n' + Object.entries(meta).map(([k, v]) => `${k}: ${JSON.stringify(v)}`).join('\n') + `\n---\n\n[[${p.id}]]\n\n> Fictional demo task. Not a real reading record.\n`);
  for (const n of p.notes) await put(n.path, `---\nstatus: ${n.prepared ? 'prepared-for-review' : 'demo-note'}\n---\n\n# Fictional demo note\n\n[[${p.id}]]\n\nThis note demonstrates linking only. It is not academic evidence.\n`);
}
await put('Reading/reading-plan.md', exportPlan(demoPlan, demoPapers));
await put('START-HERE.md', '# Research Desk demo\n\nAll papers, notes and progress in this vault are fictional original fixtures. No real research claims. Open Research Desk from the ribbon.\n');
const id = 'ljh-vln-research-desk', plugin = `.obsidian/plugins/${id}`;
await mkdir(join(target, plugin), { recursive: true });
for (const name of ['main.js', 'manifest.json', 'styles.css']) await copyFile(new URL('../' + name, import.meta.url), join(target, plugin, name));
const data = emptyData();
data.paths = { library: 'Papers', tasks: 'Reading', notes: 'Notes', plan: 'Reading/reading-plan.md' };
data.openOnStartup = true;
const stages = { 0: '粗读', 3: '整理笔记', 4: '已读完', 5: '暂缓', 9: '精读' };
for (const [i, stage] of Object.entries(stages)) data.records[demoPapers[i].id] = validateRecord({ stage, percent: stage === '已读完' ? 100 : 42, page: 7, position: '演示位置 · 方法与对照', question: '哪些证据能排除其他解释？（虚构演示）', next: '核对方法与实验设置。', takeaway: '区分作者结论与我的理解。', evidence: '演示页码 p.7；不是真实论文证据。' });
await put(`${plugin}/data.json`, JSON.stringify(data, null, 2));
await put('.obsidian/community-plugins.json', JSON.stringify([id]));
await put('.obsidian/app.json', JSON.stringify({ theme: 'obsidian', cssTheme: '', showInlineTitle: true }));
await put('.obsidian/core-plugins.json', JSON.stringify(['file-explorer', 'global-search', 'switcher', 'command-palette', 'outline']));
console.log('Created an isolated fictional demo vault. No existing vault was modified.');
