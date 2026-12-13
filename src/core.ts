export const STAGES = ['待开始', '粗读', '精读', '整理笔记', '已读完', '暂缓'] as const;
export type Stage = typeof STAGES[number];
export type Lane = Stage | '旧完成待复核';
export interface Paths { library: string; tasks: string; notes: string; plan: string }
export interface ReadingRecord {
  stage: Stage; percent: number | null; page: number | null; position: string;
  question: string; next: string; takeaway: string; evidence: string; updated: string;
}
export interface Paper {
  id: string; title: string; year: string; topic: string; task?: string;
  notes: { path: string; prepared: boolean }[]; diagrams: string[]; figure?: string;
  summary: string; question: string; next: string; takeaway: string; evidence: string;
  position: string; page: number | null; percent: number | null; stage: Lane;
  origin: '本人登记' | '旧任务' | '已有精读' | '未登记'; order: number;
}
export interface PlanRow { id: string; order: number; start: string; end: string; phase: string; question: string; output: string }
export interface Snapshot { papers: Paper[]; plan: PlanRow[]; issues: string[] }
export interface Document { path: string; text?: string }
export interface DeskData {
  version: 1; paths: Paths; records: Record<string, ReadingRecord>; history: { id: string; at: string }[];
  plan: PlanRow[] | null; minutes: number; start: string; openOnStartup: boolean; pinnedPaper: string;
}
export const DEFAULT_PATHS: Paths = { library: '', tasks: '', notes: '', plan: '' };
export const text = (v: unknown): string => typeof v === 'string' || typeof v === 'number' ? String(v) : '';
const cleanPath = (s: string) => s.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
export function validFolder(s: string): boolean {
  return !!s.trim() && !/^(?:[A-Za-z][A-Za-z0-9+.-]*:|\/|\\)/.test(s) && !s.replace(/\\/g, '/').split('/').some(x => x === '..' || x === '.');
}
export const validPaperPath = (s: string) => validFolder(s) && /\.pdf$/i.test(s);
export const within = (path: string, folder: string) => !!folder && path.startsWith(cleanPath(folder) + '/');
export function finite(v: unknown, min: number, max: number): number | null {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  const n = Number(v); return Number.isFinite(n) && n >= min && n <= max ? n : null;
}
export function validDate(s: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s;
}
export function localDate(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
}
export function emptyData(): DeskData {
  return { version: 1, paths: { ...DEFAULT_PATHS }, records: {}, history: [], plan: null, minutes: 75, start: localDate(), openOnStartup: false, pinnedPaper: '' };
}
export function validateRecord(value: Partial<ReadingRecord>): ReadingRecord {
  if (!STAGES.includes(value.stage as Stage)) throw new Error('请选择有效的阅读阶段');
  const percent = finite(value.percent, 0, 100), page = finite(value.page, 1, 100000);
  if (value.percent != null && value.percent !== ('' as unknown) && percent === null) throw new Error('进度必须在 0–100 之间，或留空');
  if (value.page != null && value.page !== ('' as unknown) && (page === null || !Number.isInteger(page))) throw new Error('页码必须为正整数，或留空');
  return {
    stage: value.stage as Stage, percent, page,
    position: text(value.position).slice(0, 2000), question: text(value.question).slice(0, 8000),
    next: text(value.next).slice(0, 8000), takeaway: text(value.takeaway).slice(0, 8000),
    evidence: text(value.evidence).slice(0, 8000), updated: new Date().toISOString()
  };
}
export function hydrate(raw: unknown): DeskData {
  const d = emptyData();
  if (!raw || typeof raw !== 'object') return d;
  const v = raw as Record<string, any>;
  d.openOnStartup = v.openOnStartup === true;
  if (typeof v.pinnedPaper === 'string' && validPaperPath(v.pinnedPaper)) d.pinnedPaper = cleanPath(v.pinnedPaper);
  for (const k of Object.keys(d.paths) as (keyof Paths)[]) {
    const p = text(v.paths?.[k]); if (!p || validFolder(p)) d.paths[k] = cleanPath(p);
  }
  d.minutes = finite(v.minutes, 60, 90) ?? 75;
  d.start = validDate(text(v.start)) ? v.start : d.start;
  for (const [id, record] of Object.entries(v.records ?? {})) {
    if (!validFolder(id) || !id.toLowerCase().endsWith('.pdf')) continue;
    try {
      const r = validateRecord(record as ReadingRecord), original = text((record as ReadingRecord).updated);
      r.updated = Number.isFinite(Date.parse(original)) && Date.parse(original) <= Date.now() ? original : '';
      d.records[id] = r;
    } catch { /* Isolate corrupt records instead of blocking the library. */ }
  }
  d.history = Array.isArray(v.history) ? v.history.filter((x: any) => x && validFolder(text(x.id)) && Number.isFinite(Date.parse(x.at)) && Date.parse(x.at) <= Date.now()).slice(0, 80) : [];
  if (Array.isArray(v.plan) && v.plan.every(validPlanRow) && new Set(v.plan.map((r: PlanRow) => r.id)).size === v.plan.length) d.plan = v.plan;
  return d;
}
function validPlanRow(r: any): r is PlanRow {
  return !!r && typeof r.id === 'string' && validFolder(r.id) && r.id.toLowerCase().endsWith('.pdf') && validDate(text(r.start)) && validDate(text(r.end)) && r.start <= r.end && Number.isInteger(r.order) && r.order > 0 && ['phase', 'question', 'output'].every(k => typeof r[k] === 'string' && r[k].trim());
}
export const wikilinks = (s: string) => [...s.matchAll(/\[\[([^\]|]+)(?:\|[^\]]*)?\]\]/g)].map(m => m[1].split('#')[0]);
export function detectPaths(files: Document[]): Paths {
  // Suggest a common library folder, never assume a research discipline or scan PDF contents.
  const candidates = files.filter(f => /\.pdf$/i.test(f.path)).flatMap(f => f.path.split('/').slice(0, -1).map((part, i, parts) => ({
    path: parts.slice(0, i + 1).join('/'), match: /^(papers|literature|publications|文献库|论文库|.*论文库)$/i.test(part)
  }))).filter(p => p.match);
  const library = candidates.sort((a, b) => a.path.split('/').length - b.path.split('/').length || a.path.localeCompare(b.path))[0]?.path ?? '';
  const folder = (pattern: RegExp) => files.find(f => pattern.test(f.path))?.path.replace(/\/[^/]+$/, '') ?? '';
  return {
    library,
    tasks: folder(/(?:^|\/)(?:Reading|Tasks|阅读任务)\/[^/]+\.md$/i) || folder(/\/阅读 [^/]+\.md$/),
    notes: folder(/(?:^|\/)(?:Notes|Paper Notes|论文精读|精读笔记)\/[^/]+\.md$/i),
    plan: files.find(f => /(?:^|\/)(?:reading[- ]plan|.*阅读时间线|阅读计划)\.md$/i.test(f.path))?.path ?? ''
  };
}
const topicFromFolder = (folder: string) => folder.replace(/^\d+[-_ ]*/, '').split(/[-_](?=[\u3400-\u9fff])/).pop() || '未分类';
const stageAliases: Record<string, Stage> = { unread: '待开始', skim: '粗读', reading: '精读', notes: '整理笔记', done: '已读完', paused: '暂缓' };
export function buildSnapshot(docs: Document[], paths: Paths, parse: (yaml: string) => unknown, resolve: (link: string, source: string) => string | undefined, records: DeskData['records'] = {}): Snapshot {
  const issues: string[] = [], papers: Paper[] = [], byId = new Map<string, Paper>();
  for (const f of docs.filter(f => within(f.path, paths.library) && /\.pdf$/i.test(f.path)).sort((a, b) => a.path.localeCompare(b.path))) {
    const title = f.path.split('/').pop()!.replace(/\.pdf$/i, '').replace(/-/g, ' ');
    const relative = f.path.slice(cleanPath(paths.library).length + 1), folder = relative.includes('/') ? relative.split('/')[0] : '未分类';
    const p: Paper = { id: f.path, title, year: title.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? '', topic: topicFromFolder(folder), notes: [], diagrams: [], summary: '', question: '', next: '', takeaway: '', evidence: '', position: '', page: null, percent: null, stage: '待开始', origin: '未登记', order: Infinity };
    papers.push(p); byId.set(p.id, p);
  }
  const fm = (doc: Document): Record<string, any> => {
    const m = doc.text?.match(/^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/);
    if (!m) return {};
    try { const v = parse(m[1]); return v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, any> : {}; }
    catch { issues.push(`${doc.path}：YAML 无法解析`); return {}; }
  };
  const taskMeta = new Map<string, Record<string, any>>();
  for (const doc of docs.filter(f => f.path !== paths.plan && within(f.path, paths.tasks) && /\.md$/i.test(f.path))) {
    const target = wikilinks(doc.text ?? '').find(l => /\.pdf$/i.test(l));
    if (!target && !/\/阅读 /.test(doc.path)) continue;
    const p = target && byId.get(resolve(target, doc.path) ?? '');
    if (!p) { issues.push(`${doc.path}：未关联到馆藏 PDF`); continue; }
    if (p.task) { issues.push(`${doc.path}：同一 PDF 关联多个阅读任务`); continue; }
    p.task = doc.path; p.title = doc.path.split('/').pop()!.replace(/^阅读\s+|\.md$/g, '');
    const meta = fm(doc); taskMeta.set(p.id, meta);
    p.title = text(meta.title) || p.title;
    p.topic = text(meta.topic) || text(meta['主题']) || p.topic;
    const year = text(meta.year); if (/^(?:19|20)\d{2}$/.test(year)) p.year = year;
    p.summary = text(meta.summary) || text(meta['概述']);
    p.question = text(meta.question ?? meta['阅读疑问']) || doc.text?.match(/^- 阅读问题：(.+)$/m)?.[1] || '';
    p.position = text(meta.position ?? meta['当前读到']); p.next = text(meta.next ?? meta['下一步']); p.takeaway = text(meta.takeaway ?? meta['阅读收获']);
    p.evidence = text(meta.evidence ?? meta['研究摘录']?.['证据位置']);
    p.percent = finite(meta.percent ?? meta['阅读进度'], 0, 100); p.page = finite(meta.page ?? meta['当前页码'], 1, 100000);
    p.order = finite(meta['阅读顺序'], 1, 100000) ?? Infinity;
  }
  for (const doc of docs.filter(f => within(f.path, paths.notes) && /\.md$/i.test(f.path) && !f.path.includes('/归档/'))) {
    const meta = fm(doc), body = doc.text ?? '';
    const prepared = meta.status === 'prepared-for-review' || /不计入已读|未做本人原文复核/.test(body.slice(0, 5000));
    const ids = new Set(wikilinks(body).map(l => resolve(l, doc.path)));
    for (const id of ids) {
      const p = id && byId.get(id); if (!p) continue;
      p.notes.push({ path: doc.path, prepared });
      for (const link of wikilinks(body)) {
        const asset = resolve(link, doc.path);
        if (!asset || !validFolder(asset)) continue;
        if ((/\/assets\/diagrams\//.test(asset) || /\.excalidraw(?:\.md)?$/i.test(asset)) && /\.(md|excalidraw|svg|png)$/i.test(asset)) p.diagrams.push(asset);
        if (/\.(png|jpe?g|webp)$/i.test(asset) && !/\/diagrams\//.test(asset) && (!p.figure || /overview|architecture|framework/i.test(asset))) p.figure = asset;
      }
    }
  }
  for (const doc of docs.filter(f => within(f.path, paths.library) && /全量总结\.md$/.test(f.path))) {
    for (const section of (doc.text ?? '').split(/^### /m).slice(1)) {
      const link = wikilinks(section).find(l => /\.pdf$/i.test(l));
      const p = link && byId.get(resolve(link, doc.path) ?? '');
      if (p) p.summary = section.match(/^- 大概说了什么：(.+)$/m)?.[1] ?? '';
    }
  }
  for (const p of papers) {
    const m = taskMeta.get(p.id) ?? {}, stage = m['阅读阶段'] ?? stageAliases[m.stage] ?? m.stage, explicit = STAGES.includes(stage);
    const verified = p.notes.some(n => !n.prepared) && /^已有单篇精读笔记/.test(text(m['备注']));
    p.stage = explicit ? stage : verified ? '已读完' : m['状态'] === '已完成' ? '旧完成待复核' : m['状态'] === '进行中' ? '精读' : '待开始';
    p.origin = explicit ? '旧任务' : verified ? '已有精读' : p.task ? '旧任务' : '未登记';
    if (records[p.id]) Object.assign(p, records[p.id], { origin: '本人登记' });
    p.diagrams = [...new Set(p.diagrams)];
  }
  const planDoc = docs.find(f => f.path === paths.plan);
  const plan = parsePlan(planDoc?.text ?? '', papers, (l: string) => resolve(l, paths.plan), issues);
  return { papers, plan, issues };
}
export function parsePlan(content: string, papers: Paper[], resolve: (link: string) => string | undefined, issues: string[] = []): PlanRow[] {
  const rows: PlanRow[] = [], seen = new Set<string>(), orders = new Set<number>();
  for (const line of content.split('\n').filter(l => /^\|\s*\d/.test(l))) {
    // A wikilink's display alias may contain a pipe; protect it before splitting table columns.
    const links: string[] = [];
    const protectedLine = line.replace(/\[\[[^\]]+\]\]/g, s => { links.push(s); return `@@LINK${links.length - 1}@@`; });
    const cells = protectedLine.split('|').slice(1, -1).map(s => s.trim().replace(/@@LINK(\d+)@@/g, (_, i) => links[Number(i)]));
    const [order, start, end, phase, ref, question, output] = cells;
    const link = wikilinks(ref ?? '')[0], target = link && resolve(link);
    const p = papers.find(p => p.task === target || p.id === target);
    if (cells.length !== 7 || !p || !validDate(start) || !validDate(end) || start > end || !Number.isInteger(+order) || +order < 1 || !phase || !question || !output || seen.has(p.id) || orders.has(+order)) {
      issues.push('计划表存在无效日期、重复条目或未解析论文，请核对原始表格'); continue;
    }
    rows.push({ id: p.id, order: +order, start, end, phase, question, output }); seen.add(p.id); orders.add(+order);
  }
  return rows.sort((a, b) => a.order - b.order);
}
export function comparePapersNewestFirst(a: Paper, b: Paper): number {
  // Only publication years are indexed; do not infer dates from file modification time.
  const year = (p: Paper) => /^(?:19|20)\d{2}$/.test(p.year) ? Number(p.year) : 0;
  return year(b) - year(a) || a.title.localeCompare(b.title, 'zh-CN', { numeric: true }) || a.id.localeCompare(b.id);
}
export function recommend(papers: Paper[], _plan: PlanRow[], topic: string): Paper[] {
  return papers.filter(p => (!topic || p.topic === topic) && !['已读完', '暂缓', '旧完成待复核'].includes(p.stage)).sort(comparePapersNewestFirst);
}
const archiveName = /^(?:\d+[-_ ]*)?(?:归档|archiv(?:e|es|ed))$/i;
export function recommendForHome(papers: Paper[], topic: string, pinnedPaper: string): Paper[] {
  // 置顶只调整合格候选的顺序，不绕过阅读状态或当前主线；馆藏和排程不受影响。
  const queue = recommend(papers, [], topic).filter(p => p.stage !== '整理笔记' &&
    (archiveName.test(topic) || (!archiveName.test(p.topic) && !p.id.split('/').slice(0, -1).some(part => archiveName.test(part)))));
  const index = queue.findIndex(p => p.id === pinnedPaper);
  if (index > 0) queue.unshift(...queue.splice(index, 1));
  return queue;
}
export function searchPapers(papers: Paper[], query: string, lane = '', topic = '', material = ''): Paper[] {
  const q = query.trim().normalize('NFKC').toLocaleLowerCase();
  return papers.filter(p => (!lane || p.stage === lane) && (!topic || p.topic === topic) &&
    (!material || (material === 'notes' ? p.notes.some(n => !n.prepared) : material === 'question' ? !!p.question : !!p.figure)) &&
    [p.title, p.topic, p.summary, p.question, p.position, p.next, p.takeaway, p.evidence].join(' ').normalize('NFKC').toLocaleLowerCase().includes(q)).sort(comparePapersNewestFirst);
}
export function generatePlan(papers: Paper[], previous: PlanRow[], topic: string, start: string, minutes: number): PlanRow[] {
  if (!validDate(start) || !finite(minutes, 60, 90)) throw new Error('请提供有效开始日期和 60–90 分钟预算');
  const queue = recommend(papers, previous, topic), old = new Map(previous.map(r => [r.id, r]));
  let day = new Date(start + 'T12:00:00Z'), week = 1;
  const nextWorkday = () => { while ([0, 6].includes(day.getUTCDay())) day.setUTCDate(day.getUTCDate() + 1); };
  return queue.map((p, index) => {
    nextWorkday(); const first = day.toISOString().slice(0, 10);
    // A first pass receives 180 minutes. Weekends remain review space, never fake reading completions.
    const sessions = Math.ceil(180 / minutes);
    for (let i = 1; i < sessions; i++) { day.setUTCDate(day.getUTCDate() + 1); nextWorkday(); }
    const last = day.toISOString().slice(0, 10); week = Math.floor((Date.parse(first) - Date.parse(start)) / 604800000) + 1;
    day.setUTCDate(day.getUTCDate() + 1);
    return { id: p.id, order: index + 1, start: first, end: last, phase: `W${week} ${topic || '文献阅读'}`, question: old.get(p.id)?.question || p.question || '研究问题、方法与结论分别是什么？哪些证据支持核心论点？', output: old.get(p.id)?.output || '方法结构图 + 一条带页码的证据 + 一个待验证问题' };
  });
}
export function exportPlan(rows: PlanRow[], papers: Paper[]): string {
  const cell = (s: string) => s.replace(/\|/g, '／').replace(/[\r\n]/g, ' ');
  return '# 学术文献阅读计划\n\n> 建议安排，不代表阅读完成。工作日 60–90 分钟，周末复盘。\n\n| 顺序 | 计划开始 | 计划结束 | 阶段 | 阅读任务 | 带着什么问题读 | 本篇阅读产出 |\n|---|---|---|---|---|---|---|\n' + rows.map(r => `| ${r.order} | ${r.start} | ${r.end} | ${cell(r.phase)} | [[${r.id}]] | ${cell(r.question)} | ${cell(r.output)} |`).join('\n');
}
