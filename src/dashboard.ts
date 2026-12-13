import { DeskData, Paper, PlanRow, Snapshot, ReadingRecord, STAGES, recommendForHome, searchPapers, validateRecord, generatePlan, exportPlan, localDate } from './core';

export interface Host {
  open(path: string, page?: number | null): Promise<void>;
  saveRecord(id: string, record: ReadingRecord): Promise<void>;
  savePlan(rows: PlanRow[], start: string, minutes: number): Promise<void>;
  restorePlan(): Promise<void>;
  configure(): void;
  refresh(): Promise<void>;
  resource(path: string): string;
  history(): DeskData['history'];
  notify(message: string): void;
}
function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', value = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag); node.className = cls; if (value) node.textContent = value; return node;
}
function button(value: string, action: () => unknown, cls = ''): HTMLButtonElement {
  const b = el('button', cls, value); b.type = 'button';
  b.addEventListener('click', () => Promise.resolve().then(action).catch(e => alert(e.message ?? String(e)))); return b;
}
function select(label: string, values: [string, string][], value: string, change: (v: string) => void): HTMLSelectElement {
  const s = el('select'); s.setAttribute('aria-label', label);
  for (const [key, name] of values) { const o = el('option', '', name); o.value = key; s.append(o); }
  s.value = value; s.onchange = () => change(s.value); return s;
}
export function mountDesk(root: HTMLElement, snapshot: Snapshot, data: DeskData, host: Host): () => void {
  root.replaceChildren(); root.classList.add('ljh-vln');
  let disposed = false;
  const topics = [...new Set(snapshot.papers.map(p => p.topic))].sort();
  let focus = '', query = '', lane = '', topic = '', material = '', layout = 'cards';
  let activeDialog: HTMLDialogElement | null = null;
  const plan = () => data.plan ?? snapshot.plan;
  const shell = el('div', 'vln-shell'), main = el('main', 'vln-main');
  shell.append(main); root.append(shell);
  const header = el('header', 'vln-header');
  const heading = el('h1', '', 'Research Desk · 学术文献工作台');
  const tools = el('div', 'vln-header-tools'), clock = el('div', 'vln-clock');
  function tick() { const now = new Date(); clock.replaceChildren(el('span', '', `${localDate(now).replace(/-/g, '/')} ${now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', hour12: false })}`), el('small', 'vln-muted', now.toLocaleDateString('zh-CN', { weekday: 'long' }))); }
  tick(); const timer = setInterval(tick, 60000);
  tools.append(clock, button('刷新索引', host.refresh), button('设置', host.configure)); header.append(heading, tools); main.append(header);
  const jump = (id: string) => main.querySelector(`#vln-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  const nav = el('nav', 'vln-topnav'); nav.setAttribute('aria-label', '阅读导航');
  nav.append(button('阅读首页', () => { root.scrollTop = 0; }), button('当前主线论文', () => { topic = focus; topicSelect.value = topic; renderLibrary(); jump('library'); }), button('阅读时间线', () => jump('route')), button('馆藏索引', () => { query = ''; search.value = ''; lane = ''; stageSelect.value = ''; topic = ''; topicSelect.value = ''; material = ''; materialSelect.value = ''; renderLibrary(); jump('library'); }), button('已有精读', () => { material = 'notes'; materialSelect.value = material; renderLibrary(); jump('library'); }), button('阅读说明', readingGuide), button('阶段看板', () => { layout = 'board'; updateToggle(); renderLibrary(); jump('library'); })); main.append(nav);
  const surface = el('div', 'vln-surface'); main.append(surface);
  const today = el('section'); today.id = 'vln-today';
  const focusBar = el('div', 'vln-section-heading'); focusBar.append(el('h2', '', '文献 · 阅读工作台'), select('研究主线', [['', '全部研究主线'], ...topics.map(t => [t, t] as [string, string])], focus, v => { focus = v; renderHero(); renderNext(); renderIntro(); })); today.append(focusBar);
  const intro = el('div', 'vln-intro'); today.append(intro);
  function renderIntro() {
    const group = snapshot.papers.filter(p => !focus || p.topic === focus);
    intro.replaceChildren(el('div', 'vln-eyebrow', `当前研究主线 / ${focus || '全部学术文献'}`), el('h3', '', '从读过的论文，到有依据的理解。'), el('p', 'vln-muted', `${focus || '当前主线'} ${group.length} 篇正文 PDF · 已有精读 / 登记读完 ${group.filter(p => p.stage === '已读完').length} 篇 · 全库 ${snapshot.papers.length} 篇与旧阅读记录保留`));
  }
  const hero = el('div', 'vln-hero'); today.append(hero);
  surface.append(today);
  const stats = el('div', 'vln-stats');
  function renderStats() {
    stats.replaceChildren();
    const p = snapshot.papers;
    for (const [n, label] of [[p.length, '本地 PDF'], [p.filter(x => x.stage === '待开始').length, '待开始 / 未登记'], [p.filter(x => x.stage === '粗读').length, '粗读中'], [p.filter(x => x.stage === '精读').length, '精读中'], [p.filter(x => x.stage === '整理笔记').length, '读完待整理'], [p.filter(x => x.stage === '已读完').length, '已读 / 有精读'], [p.filter(x => x.stage === '旧完成待复核').length, '旧完成待复核'], [p.filter(x => x.stage === '暂缓').length, '暂缓']]) {
      const item = el('div', 'vln-stat'); item.append(el('strong', '', String(n)), el('span', 'vln-muted', String(label))); stats.append(item);
    }
  }
  function openPaper(p: Paper) { return host.open(p.id, p.page); }
  function readingBadge(p: Paper, label: string) {
    const badge = el('span', 'vln-badge', label);
    badge.style.setProperty('--vln-progress', `${p.percent ?? 0}%`);
    return badge;
  }
  function actions(p: Paper): HTMLElement {
    const row = el('div', 'vln-actions'); row.append(button('PDF 原文 ↗', () => openPaper(p)));
    if (p.notes.length) row.append(button(p.notes.every(n => n.prepared) ? 'AI 导读 · 待复核 ↗' : '阅读笔记 ↗', () => host.open((p.notes.find(n => !n.prepared) ?? p.notes[0]).path)));
    if (p.diagrams[0]) row.append(button('图解 ↗', () => host.open(p.diagrams[0])));
    row.append(button('记录阅读', () => recordDialog(p), 'vln-quiet')); return row;
  }
  const homeQueue = () => recommendForHome(snapshot.papers, focus, data.pinnedPaper);
  function renderHero() {
    hero.replaceChildren();
    const [p] = homeQueue();
    if (!p) {
      hero.append(el('h3', '', snapshot.papers.length ? '这条路线暂时没有待读论文' : '先连接你的文献库'), el('p', 'vln-muted', snapshot.papers.length ? '可以切换主线；旧完成记录需要本人复核，不会自动算作已读。' : '只读取指定目录中的 PDF 和 Markdown；新记录保存在本插件，不改原笔记。'), button('配置路径 / 自动识别', host.configure, 'vln-primary')); return;
    }
    const planned = plan().find(r => r.id === p.id), content = el('div', 'vln-hero-content');
    const reason = p.id === data.pinnedPaper ? '手动置顶下一篇' : '按论文年份 · 从新到旧';
    const headline = el('div', 'vln-hero-headline'); headline.append(el('h2', '', p.title), button(p.page ? `接着读 · p.${p.page} →` : '打开原文，开始读 →', () => openPaper(p), 'vln-primary'));
    content.append(el('div', 'vln-eyebrow', `${focus || '学术阅读'} · ${reason}`), headline, readingBadge(p, `${p.stage} · ${p.percent === null ? '进度未登记' : p.percent + '%'}`), el('h3', '', p.position ? `停在：${p.position}${p.page ? ' · p.' + p.page : ''}` : '打开 PDF 原文（暂无可恢复的位置）'), el('p', 'vln-hero-question', '接着想：' + (planned?.question || p.question || '研究问题是什么？方法如何支撑结论？证据在哪里？')));
    const controls = actions(p); controls.append(button('记下读到哪里', () => recordDialog(p))); content.append(controls, el('p', 'vln-small vln-muted', '浏览位置不代表已经读懂或读完；AI 预备稿不计为本人已读。'));
    hero.append(content);
  }
  const route = el('section', 'vln-route'); route.id = 'vln-route'; surface.append(route);
  function renderPlan() {
    route.replaceChildren(); const title = el('div', 'vln-section-heading'), controls = el('div', 'vln-actions');
    controls.append(button('调整起点 / 生成计划', planDialog), button('导出 Markdown', () => {
      const blob = new Blob([exportPlan(plan(), snapshot.papers)], { type: 'text/markdown;charset=utf-8' }); const a = el('a'); a.href = URL.createObjectURL(blob); a.download = 'research-reading-plan.md'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    }));
    if (data.plan !== null) controls.append(button('恢复笔记里的计划', async () => { await host.restorePlan(); data.plan = null; renderPlan(); renderHero(); renderNext(); renderIntro(); }));
    title.append(el('h2', '', '阅读时间线'), controls); route.append(title, el('p', 'vln-muted vln-small', `${data.plan === null ? '保留现有 Markdown 计划' : '本插件独立计划，篇数多时会延长周期'} · 工作日每天 60–90 分钟，周末复盘 · 带着问题阅读，留下证据与下一步`));
    if (!plan().length) route.append(el('div', 'vln-empty', '尚无阅读计划。选择研究主线，设置起点，为未完成论文生成第一轮阅读安排。'));
    const groups = new Map<string, PlanRow[]>();
    for (const r of plan()) { if (!groups.has(r.phase)) groups.set(r.phase, []); groups.get(r.phase)!.push(r); }
    const weeks = el('div', 'vln-weeks');
    for (const [phase, rows] of groups) {
      const card = el('div', 'vln-week'); card.append(el('div', 'vln-eyebrow', `${phase.match(/^W\d+/)?.[0] || '阶段'} · ${rows[0].start.slice(5)} — ${rows[rows.length - 1].end.slice(5)}`), el('h3', '', phase.replace(/^W\d+\s*/, '')));
      for (const r of rows) {
        const p = snapshot.papers.find(p => p.id === r.id); if (!p) continue;
        const item = button('', () => quickLook(p), 'vln-plan-item'); item.append(el('span', 'vln-plan-date', `${r.start.slice(5)}–${r.end.slice(5)}`), el('span', 'vln-plan-name', p.title.replace(/^20\d{2}\s+/, '')), el('small', '', p.stage === '待开始' ? '待开始 / 未登记' : p.stage)); item.title = `${r.question}\n产出：${r.output}`; card.append(item);
      }
      card.append(el('p', 'vln-week-output', '本阶段产出 · ' + [...new Set(rows.map(r => r.output))].join('；')));
      weeks.append(card);
    }
    route.append(weeks, el('p', 'vln-small vln-muted', '这是可调整的阅读计划，不是阅读完成记录；不会按日期自动标记已读。原表的日期原样保留，重新生成才按工作日排程。'));
  }
  const twin = el('div', 'vln-twin'), recent = el('section', 'vln-recent'), next = el('section', 'vln-next'); twin.append(recent, next); surface.append(twin, stats);
  function renderNext() {
    next.replaceChildren(el('h2', '', '接下来读什么 · 为什么读'));
    const queue = homeQueue().slice(1, 3);
    if (!queue.length) next.append(el('p', 'vln-muted', '先完成眼前这一篇；也可以切换研究主线。'));
    queue.forEach((p, i) => {
      const r = plan().find(r => r.id === p.id), item = el('article', 'vln-next-item');
      item.append(el('div', 'vln-eyebrow', `${String(i + 1).padStart(2, '0')} / ${p.topic}${r ? ` · ${r.start.slice(5)}—${r.end.slice(5)}` : ''}`), el('h3', '', p.title), el('p', '', r?.question || p.question || p.summary || '梳理问题、方法、证据与适用边界。'), el('p', 'vln-small vln-muted', '读后留下：' + (r?.output || '一条原文证据与一个待验证问题')));
      const links = el('div', 'vln-actions'); links.append(button('先速览', () => quickLook(p)), button('开始阅读 ↗', () => openPaper(p))); item.append(links); next.append(item);
    });
  }
  const library = el('section', 'vln-library'); library.id = 'vln-library'; surface.append(library);
  const libHeading = el('div', 'vln-section-heading'); libHeading.append(el('h2', '', '你的论文库'), el('span', 'vln-small vln-muted', '年份从新到旧 · 同年按标题 · 未知年份置后')); library.append(libHeading);
  const filters = el('div', 'vln-filters'), search = el('input', 'vln-search'); search.type = 'search'; search.placeholder = '搜索论文、方法、疑问或证据…'; search.setAttribute('aria-label', '搜索论文'); search.oninput = () => { query = search.value; renderLibrary(); }; filters.append(search);
  const stageSelect = select('阅读阶段', [['', '全部阅读阶段'], ...[...STAGES, '旧完成待复核'].map(s => [s, s] as [string, string])], lane, v => { lane = v; renderLibrary(); });
  const topicSelect = select('论文主题', [['', '全部主题'], ...topics.map(t => [t, t] as [string, string])], topic, v => { topic = v; renderLibrary(); });
  const materialSelect = select('材料筛选', [['', '所有材料'], ['notes', '有非预备稿笔记'], ['question', '有阅读疑问'], ['figure', '有论文配图']], material, v => { material = v; renderLibrary(); });
  filters.append(stageSelect, topicSelect, materialSelect); library.append(filters);
  const viewBar = el('div', 'vln-viewbar'), count = el('span', 'vln-muted vln-small'), toggles = el('div', 'vln-segmented');
  for (const [key, name] of [['cards', '图文卡片'], ['list', '紧凑列表'], ['board', '阶段看板']]) {
    const b = button(name, () => { layout = key; updateToggle(); renderLibrary(); }); b.dataset.layout = key; toggles.append(b);
  }
  function updateToggle() { for (const b of Array.from(toggles.querySelectorAll('button'))) b.setAttribute('aria-pressed', String(b.dataset.layout === layout)); }
  viewBar.append(count, toggles); library.append(viewBar);
  const items = el('div'); library.append(items);
  function renderLibrary() {
    if (disposed) return; items.replaceChildren();
    const found = searchPapers(snapshot.papers, query, lane, topic, material); count.textContent = `${found.length} / ${snapshot.papers.length} 篇`;
    items.className = 'vln-items vln-' + layout;
    if (!found.length) { items.append(el('div', 'vln-empty', '没有匹配的论文。试试缩短关键词或放宽筛选；这不会删除任何记录。')); return; }
    const card = (p: Paper, compact = false) => {
      const c = el('article', 'vln-paper'); c.dataset.paper = p.id;
      if (!compact) {
        if (p.figure) { const img = el('img', 'vln-paper-image'); img.src = host.resource(p.figure); img.alt = p.title + ' 论文配图'; img.loading = 'lazy'; c.append(img); }
        else { const cover = el('div', 'vln-paper-cover'); cover.append(el('span', 'vln-eyebrow', p.topic), el('span', 'vln-cover-title', p.title.replace(/^20\d{2}\s+/, '').split(' ').slice(0, 3).join(' ')), el('span', 'vln-small', 'LOCAL PAPER / ' + (p.year || '年份待核对'))); c.append(cover); }
      }
      const body = el('div', 'vln-paper-body'); body.append(el('h3', '', p.title), readingBadge(p, p.stage + (p.percent === null ? '' : ` · ${p.percent}%`)), el('p', 'vln-paper-summary', p.summary || p.question || '尚无概述。先打开原文，确认研究问题、方法和核心结论。'));
      const note = p.notes.some(n => n.prepared) ? '含 AI 导读 · 不计为本人已读' : p.origin;
      body.append(el('p', 'vln-small vln-muted', `${p.topic} · ${note}`), actions(p)); c.append(body); return c;
    };
    if (layout === 'board') {
      for (const stage of [...STAGES, '旧完成待复核']) {
        const group = found.filter(p => p.stage === stage), column = el('div', 'vln-board-column'); column.append(el('h3', '', `${stage} · ${group.length}`)); group.forEach(p => column.append(card(p, true))); items.append(column);
      }
    } else found.forEach(p => items.append(card(p, layout === 'list')));
  }
  function renderRecent() {
    recent.replaceChildren(el('h2', '', '最近看过的论文与笔记'));
    const history = host.history().filter(h => snapshot.papers.some(p => p.id === h.id)).slice(0, 4);
    if (!history.length) recent.append(el('p', 'vln-muted', '启用独立插件后开始记录真实打开时间；不会把文件修改时间冒充阅读时间。'));
    for (const h of history) { const p = snapshot.papers.find(p => p.id === h.id)!, item = el('article', 'vln-recent-item'); item.append(el('h3', '', p.title), el('p', 'vln-small vln-muted', `${new Date(h.at).toLocaleString()} · ${p.stage}`), actions(p)); recent.append(item); }
    recent.append(el('p', 'vln-small vln-muted', '按真实打开记录关联 PDF、图解与笔记；不等于已读。'));
  }
  if (snapshot.issues.length) {
    const details = el('details', 'vln-issues'); details.append(el('summary', '', `数据核对 · ${snapshot.issues.length} 项需要检查`)); snapshot.issues.forEach(s => details.append(el('p', 'vln-small', s))); main.append(details);
  }
  surface.append(el('footer', 'vln-footer', 'Research Desk · 本地优先 / 不依赖 Xove、Dataview 或云服务 · v0.3.0'));
  function readingGuide() {
    const { box } = dialog('每天 60–90 分钟，带着问题读');
    box.append(el('p', '', '15′ 摘要与方法图 → 35′ 研究问题、方法与论证 → 20′ 核对一条实验依据 → 05′ 留下问题与下次入口。'), el('p', '', '周末复盘本周结构图与证据。AI 导读只是预备材料，打开 PDF 和阅读百分比不会自动升级成“已读完”。'));
  }
  function quickLook(p: Paper) {
    const { box } = dialog(p.title), r = plan().find(r => r.id === p.id);
    box.append(el('p', 'vln-muted', p.summary || '还没有概述，请打开原文核对。'), el('h3', '', '带着什么问题读'), el('p', '', r?.question || p.question || '研究问题、方法、证据与结论分别是什么？'), el('h3', '', '本篇阅读产出'), el('p', '', r?.output || '一张结构图 · 一条页码证据 · 一个问题'), actions(p));
  }
  function dialog(title: string): { box: HTMLElement; close: () => void } {
    activeDialog?.close(); activeDialog?.remove();
    const d = el('dialog', 'vln-dialog'), box = el('div'); d.setAttribute('aria-label', title);
    const before = document.activeElement as HTMLElement | null;
    const close = () => { d.close(); d.remove(); activeDialog = null; before?.focus(); };
    const top = el('div', 'vln-section-heading'); top.append(el('h2', '', title), button('关闭', close)); box.append(top); d.append(box); root.append(d); activeDialog = d;
    d.addEventListener('cancel', e => { e.preventDefault(); close(); }); d.showModal(); return { box, close };
  }
  function field(box: HTMLElement, label: string, node: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement) {
    const wrap = el('label', 'vln-field'); wrap.append(el('span', '', label), node); box.append(wrap); return node;
  }
  function input(value: string, type = 'text') { const i = el('input'); i.type = type; i.value = value; return i; }
  function recordDialog(p: Paper) {
    const { box, close } = dialog(p.title);
    box.append(el('p', 'vln-muted vln-small', '只保存到独立插件数据，不修改原任务。AI 导读和 PDF 打开记录不会自动标为已读。'));
    const form = el('form'); box.append(form);
    const stage = field(form, '本人确认的阅读阶段', select('本人确认的阅读阶段', STAGES.map(s => [s, s]), STAGES.includes(p.stage as any) ? p.stage : '待开始', () => {})) as HTMLSelectElement;
    const percent = field(form, '阅读进度 %（未知可留空）', input(p.percent === null ? '' : String(p.percent), 'number')) as HTMLInputElement; percent.min = '0'; percent.max = '100'; percent.step = 'any';
    const page = field(form, 'PDF 页码（从 1 开始）', input(p.page === null ? '' : String(p.page), 'number')) as HTMLInputElement; page.min = '1'; page.step = '1';
    const position = field(form, '当前读到哪里', input(p.position)) as HTMLInputElement;
    const areas: Record<string, HTMLTextAreaElement> = {};
    for (const [key, label] of [['question', '我的疑问'], ['evidence', '关键证据及页码'], ['takeaway', '这次的收获'], ['next', '下一次做什么']]) { const area = el('textarea'); area.value = p[key as keyof Paper] as string; area.rows = 2; areas[key] = field(form, label, area) as HTMLTextAreaElement; }
    const error = el('p', 'vln-error'); error.setAttribute('role', 'alert'); const save = el('button', 'vln-primary', '保存独立阅读记录'); save.type = 'submit'; form.append(error, save);
    form.onsubmit = async event => {
      event.preventDefault(); save.disabled = true;
      try {
        const r = validateRecord({ stage: stage.value as ReadingRecord['stage'], percent: percent.value === '' ? null : Number(percent.value), page: page.value === '' ? null : Number(page.value), position: position.value, ...Object.fromEntries(Object.entries(areas).map(([k, a]) => [k, a.value])) });
        await host.saveRecord(p.id, r); Object.assign(p, r, { origin: '本人登记' }); data.records[p.id] = r;
        close(); renderHero(); renderStats(); renderPlan(); renderLibrary(); renderRecent(); renderNext(); renderIntro(); host.notify('已保存独立阅读记录；原任务和笔记未改动');
      } catch (e) { error.textContent = (e as Error).message; save.disabled = false; }
    };
  }
  function planDialog() {
    const { box, close } = dialog('安排下一轮阅读');
    box.append(el('p', 'vln-muted', '每篇先分配 180 分钟，按预算拆到工作日；周末留给复盘。按论文年份从新到旧安排，跳过已读、暂缓和待复核论文。不是 AI 自动判断难度。'));
    const start = field(box, '计划起点', input(data.start, 'date')) as HTMLInputElement;
    const budget = field(box, '工作日时长（60–90 分钟）', input(String(data.minutes), 'number')) as HTMLInputElement; budget.min = '60'; budget.max = '90';
    const mainline = field(box, '阅读主线', select('计划阅读主线', [['', '全部研究主线'], ...topics.map(t => [t, t] as [string, string])], focus, () => {})) as HTMLSelectElement;
    const error = el('p', 'vln-error'); box.append(error, button('生成并保存独立计划', async () => {
      try { const rows = generatePlan(snapshot.papers, plan(), mainline.value, start.value, +budget.value); if (!rows.length) throw new Error('该主线没有可安排的待读论文'); await host.savePlan(rows, start.value, +budget.value); data.plan = rows; data.start = start.value; data.minutes = +budget.value; focus = mainline.value; renderPlan(); renderHero(); renderNext(); renderIntro(); close(); }
      catch (e) { error.textContent = (e as Error).message; }
    }, 'vln-primary'));
  }
  renderIntro(); renderHero(); renderStats(); renderPlan(); updateToggle(); renderLibrary(); renderRecent(); renderNext();
  return () => { disposed = true; clearInterval(timer); activeDialog?.close(); activeDialog?.remove(); root.replaceChildren(); root.classList.remove('ljh-vln'); };
}
