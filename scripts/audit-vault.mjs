import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { load } from 'js-yaml';
const require = createRequire(import.meta.url);
const { detectPaths, buildSnapshot, within } = require('../.build/core.cjs');
export async function loadVault(root) {
  if (!root || !path.isAbsolute(root)) throw new Error('Pass the absolute path of a vault. Audit is read-only.');
  const files = [];
  async function walk(folder, rel = '') {
    for (const e of await readdir(folder, { withFileTypes: true })) {
      if (e.name.startsWith('.') || ['node_modules', 'tmp'].includes(e.name)) continue;
      const current = path.join(folder, e.name), relative = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) await walk(current, relative); else if (e.isFile()) files.push({ path: relative });
    }
  }
  await walk(root); const paths = detectPaths(files);
  if (!paths.library) throw new Error('No literature library detected. Configure plugin paths manually for other library names.');
  const docs = await Promise.all(files.map(async f => ({ ...f, text: f.path.endsWith('.md') && Object.values(paths).some(p => p && (f.path === p || within(f.path, p))) ? await readFile(path.join(root, ...f.path.split('/')), 'utf8') : undefined })));
  const byPath = new Map(files.map(f => [f.path, f.path]));
  const aliases = new Map();
  for (const f of files) for (const a of [path.posix.basename(f.path), path.posix.basename(f.path, path.posix.extname(f.path))]) { if (!aliases.has(a)) aliases.set(a, []); aliases.get(a).push(f.path); }
  const resolve = (link, source) => {
    const rel = path.posix.normalize(path.posix.join(path.posix.dirname(source), link));
    for (const p of [link, link + '.md', rel, rel + '.md']) if (byPath.has(p)) return p;
    const candidates = aliases.get(link); return candidates?.length === 1 ? candidates[0] : undefined;
  };
  const snapshot = buildSnapshot(docs, paths, load, resolve);
  return { snapshot, paths };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { snapshot } = await loadVault(process.argv[2]);
  const lanes = Object.fromEntries([...new Set(snapshot.papers.map(p => p.stage))].map(s => [s, snapshot.papers.filter(p => p.stage === s).length]));
  const topics = Object.fromEntries([...new Set(snapshot.papers.map(p => p.topic))].map(t => [t, snapshot.papers.filter(p => p.topic === t).length]));
  console.log(JSON.stringify({ mode: 'READ_ONLY', pdfs: snapshot.papers.length, linkedTasks: snapshot.papers.filter(p => p.task).length, notes: snapshot.papers.reduce((n, p) => n + p.notes.length, 0), topics, planRows: snapshot.plan.length, lanes, issues: snapshot.issues }, null, 2));
}
