import { App, debounce, ItemView, Modal, Notice, parseYaml, Plugin, PluginSettingTab, Setting, TFile, WorkspaceLeaf, normalizePath } from 'obsidian';
import { buildSnapshot, DeskData, detectPaths, Document, hydrate, Paths, ReadingRecord, PlanRow, Snapshot, validFolder, validPaperPath, within } from './core';
import { mountDesk } from './dashboard';

const VIEW_TYPE = 'ljh-vln-research-desk-view';
export default class ResearchDeskPlugin extends Plugin {
  data!: DeskData;
  private saving: Promise<unknown> = Promise.resolve();
  private unloaded = false;
  async onload() {
    this.unloaded = false;
    this.data = hydrate(await this.loadData());
    this.registerView(VIEW_TYPE, leaf => new ResearchDeskView(leaf, this));
    this.addRibbonIcon('library', 'Research Desk', () => void this.openDesk());
    this.addCommand({ id: 'open-research-desk', name: '打开文献阅读工作台', callback: () => void this.openDesk() });
    this.addCommand({ id: 'configure-research-library', name: '配置文献库路径', callback: () => new PathModal(this.app, this).open() });
    this.addSettingTab(new DeskSettings(this.app, this));
    // Only explicit file-open events count as visits; vault mtime is not reading history.
    this.registerEvent(this.app.workspace.on('file-open', file => {
      if (!file) return;
      for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) {
        const view = leaf.view as ResearchDeskView;
        const p = view.snapshot?.papers.find(p => p.id === file.path || p.task === file.path || p.notes.some(n => n.path === file.path) || p.diagrams.includes(file.path));
        if (p) { this.data.history = [{ id: p.id, at: new Date().toISOString() }, ...this.data.history.filter(x => x.id !== p.id)].slice(0, 80); void this.persist().catch(() => new Notice('阅读历史保存失败，请检查磁盘')); break; }
      }
    }));
    const refresh = debounce(() => this.refreshViews(), 700, true);
    const relevant = (file: { path: string }) => Object.values(this.data.paths).some(p => p && (file.path === p || file.path.startsWith(p.replace(/\/$/, '') + '/')));
    this.registerEvent(this.app.vault.on('modify', file => { if (relevant(file)) refresh(); }));
    this.registerEvent(this.app.vault.on('create', file => { if (relevant(file)) refresh(); }));
    this.registerEvent(this.app.vault.on('delete', file => { if (relevant(file)) refresh(); }));
    this.registerEvent(this.app.vault.on('rename', (file, oldPath) => { if (relevant(file) || relevant({ path: oldPath })) refresh(); }));
    this.registerEvent(this.app.metadataCache.on('resolved', refresh));
    this.register(() => refresh.cancel());
    // Defer one task: plugin reload restores deferred tabs after onload returns.
    this.app.workspace.onLayoutReady(() => {
      const timer = setTimeout(() => {
        if (!this.unloaded && this.data.openOnStartup) void this.openDesk().catch(() => new Notice('阅读主页打开失败，请使用命令重试'));
      }, 0);
      this.register(() => clearTimeout(timer));
    });
  }
  onunload() { this.unloaded = true; }
  persist() {
    const value = JSON.parse(JSON.stringify(this.data));
    // Serialize writes so a slower history write cannot overwrite a newer reading record.
    const task = this.saving.catch(() => {}).then(() => this.saveData(value)); this.saving = task; return task;
  }
  async openDesk() {
    const existing = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    const leaf = existing ?? this.app.workspace.getLeaf('tab');
    if (!existing) await leaf.setViewState({ type: VIEW_TYPE, active: true });
    await this.app.workspace.revealLeaf(leaf);
    this.app.workspace.setActiveLeaf(leaf, { focus: true });
  }
  refreshViews() { for (const leaf of this.app.workspace.getLeavesOfType(VIEW_TYPE)) void (leaf.view as ResearchDeskView).refresh(); }
  async documents(): Promise<Document[]> {
    const paths = this.data.paths, files = this.app.vault.getFiles();
    return Promise.all(files.map(async file => {
      const needed = file.extension === 'md' && Object.values(paths).some(p => p && (file.path === p || file.path.startsWith(p.replace(/\/$/, '') + '/')));
      try { return { path: file.path, text: needed ? await this.app.vault.cachedRead(file) : undefined }; }
      catch { return { path: file.path, text: '---\ninvalid: [\n---' }; }
    }));
  }
  async savePaths(paths: Paths) {
    for (const value of Object.values(paths)) if (value && !validFolder(value)) throw new Error('请使用 Vault 内相对路径，不能包含 .. 或磁盘盘符');
    const old = this.data.paths; this.data.paths = Object.fromEntries(Object.entries(paths).map(([k, v]) => [k, v ? normalizePath(v) : ''])) as unknown as Paths;
    try { await this.persist(); } catch (e) { this.data.paths = old; throw e; }
    this.refreshViews();
  }
  async saveStartup(enabled: boolean) {
    const old = this.data.openOnStartup; this.data.openOnStartup = enabled;
    try { await this.persist(); } catch (e) { this.data.openOnStartup = old; throw e; }
  }
  async savePinnedPaper(path: string) {
    if (path && !validPaperPath(path)) throw new Error('请填写 Vault 内的 PDF 相对路径');
    const id = path ? normalizePath(path) : '';
    if (id && (!within(id, this.data.paths.library) || !(this.app.vault.getAbstractFileByPath(id) instanceof TFile))) {
      throw new Error('未找到该 PDF，请核对已保存的论文库路径');
    }
    const old = this.data.pinnedPaper;
    this.data.pinnedPaper = id;
    try { await this.persist(); } catch (e) { this.data.pinnedPaper = old; throw e; }
    this.refreshViews();
  }
}
class ResearchDeskView extends ItemView {
  snapshot?: Snapshot;
  private cleanup?: () => void;
  private generation = 0;
  private closed = false;
  constructor(leaf: WorkspaceLeaf, private plugin: ResearchDeskPlugin) { super(leaf); }
  getViewType() { return VIEW_TYPE; }
  getDisplayText() { return 'Research Desk'; }
  getIcon() { return 'library'; }
  async onOpen() { this.closed = false; await this.refresh(); }
  async onClose() { this.closed = true; this.generation++; this.cleanup?.(); }
  async refresh() {
    if (this.contentEl.querySelector('dialog[open]')) return;
    const version = ++this.generation;
    try {
      const docs = await this.plugin.documents();
      if (version !== this.generation || this.closed) return;
      const p = this.plugin;
      this.snapshot = buildSnapshot(docs, p.data.paths, parseYaml, (link, source) => this.app.metadataCache.getFirstLinkpathDest(link, source)?.path, p.data.records);
      this.cleanup?.();
      this.cleanup = mountDesk(this.contentEl, this.snapshot, p.data, {
        open: async (path, page) => { const f = this.app.vault.getAbstractFileByPath(path); if (!(f instanceof TFile)) throw new Error('文件不存在，请刷新索引'); await this.app.workspace.openLinkText(path + (page ? '#page=' + page : ''), '', true); },
        saveRecord: async (id: string, record: ReadingRecord) => { const old = p.data.records[id]; p.data.records[id] = record; try { await p.persist(); } catch (e) { if (old) p.data.records[id] = old; else delete p.data.records[id]; throw e; } },
        savePlan: async (rows: PlanRow[], start: string, minutes: number) => { const old = { plan: p.data.plan, start: p.data.start, minutes: p.data.minutes }; Object.assign(p.data, { plan: rows, start, minutes }); try { await p.persist(); } catch (e) { Object.assign(p.data, old); throw e; } },
        restorePlan: async () => { const old = p.data.plan; p.data.plan = null; try { await p.persist(); } catch (e) { p.data.plan = old; throw e; } },
        configure: () => new PathModal(this.app, p).open(), refresh: () => this.refresh(),
        resource: path => { const f = this.app.vault.getAbstractFileByPath(path); return f instanceof TFile ? this.app.vault.getResourcePath(f) : ''; },
        history: () => p.data.history, notify: message => new Notice(message)
      });
    } catch (e) { if (!this.closed) new Notice('文献索引失败：' + (e as Error).message); }
  }
}
function pinSetting(container: HTMLElement, plugin: ResearchDeskPlugin, close?: () => void) {
  let path = plugin.data.pinnedPaper;
  new Setting(container).setName('首页置顶论文（可空）').setDesc('填库内 PDF 的 Vault 相对路径。标为已读完后自动换下一篇；留空按年份推荐。')
    .addText(t => t.setPlaceholder('Papers/主题/论文.pdf').setValue(path).onChange(value => path = value.trim()))
    .addButton(b => b.setButtonText('保存置顶').onClick(async () => {
      try { await plugin.savePinnedPaper(path); new Notice(path ? '已保存首页置顶设置' : '已恢复按年份推荐'); close?.(); }
      catch (e) { new Notice((e as Error).message); }
    }));
}
function pathForm(container: HTMLElement, plugin: ResearchDeskPlugin, close?: () => void) {
  container.classList.add('ljh-research-settings');
  const draft = { ...plugin.data.paths }, labels: Record<keyof Paths, string> = { library: '论文 PDF 根目录', tasks: '阅读任务目录（可空）', notes: '精读笔记目录（可空）', plan: '阅读时间线 Markdown 文件（可空）' };
  container.createEl('p', { text: '所有路径均为 Vault 内相对路径。新记录仅保存在本插件 data.json，不修改原任务或笔记。' });
  new Setting(container).setName('启动时打开阅读主页').setDesc('默认关闭；开启后复用已有阅读工作台标签。不会禁用或删除其他插件。').addToggle(t => t.setValue(plugin.data.openOnStartup).onChange(async enabled => {
    try { await plugin.saveStartup(enabled); } catch { t.setValue(plugin.data.openOnStartup); new Notice('主页设置保存失败'); }
  }));
  const inputs = {} as Record<keyof Paths, { setValue(value: string): unknown }>;
  for (const key of Object.keys(labels) as (keyof Paths)[]) new Setting(container).setName(labels[key]).addText(t => { inputs[key] = t; t.inputEl.style.width = '100%'; t.setValue(draft[key]).onChange(v => draft[key] = v.trim()); });
  new Setting(container).setName('识别已有文献目录').setDesc('只填入候选路径，请核对后保存。不会扫描 PDF 正文或上传文件。').addButton(b => b.setButtonText('自动识别').onClick(() => { Object.assign(draft, detectPaths(plugin.app.vault.getFiles())); for (const key of Object.keys(inputs) as (keyof Paths)[]) inputs[key].setValue(draft[key]); }));
  new Setting(container).addButton(b => b.setButtonText('保存路径').setCta().onClick(async () => {
    try { if (!draft.library) throw new Error('请先选择论文 PDF 根目录'); if (!plugin.app.vault.getAbstractFileByPath(draft.library)) throw new Error('论文目录不存在，请核对相对路径'); await plugin.savePaths(draft); new Notice('已保存独立插件配置'); close?.(); }
    catch (e) { new Notice((e as Error).message); }
  }));
  pinSetting(container, plugin, close);
}
class PathModal extends Modal {
  constructor(app: App, private plugin: ResearchDeskPlugin) { super(app); }
  onOpen() { this.contentEl.createEl('h2', { text: '连接你的文献库' }); pathForm(this.contentEl, this.plugin, () => this.close()); }
  onClose() { this.contentEl.empty(); }
}
class DeskSettings extends PluginSettingTab {
  constructor(app: App, private plugin: ResearchDeskPlugin) { super(app, plugin); }
  display() { this.containerEl.empty(); this.containerEl.createEl('h2', { text: 'Research Desk' }); pathForm(this.containerEl, this.plugin); }
}
