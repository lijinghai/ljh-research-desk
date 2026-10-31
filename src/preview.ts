import { emptyData, hydrate, Paper, PlanRow, Snapshot } from './core';
import { mountDesk } from './dashboard';

import { demoPapers as papers, demoPlan as plan } from './demo';
let data = hydrate(JSON.parse(localStorage.getItem('ljh-vln-demo-v1') || 'null'));
const params = new URLSearchParams(location.search), empty = params.has('empty');
let snapshot: Snapshot = { papers: empty ? [] : papers, plan: empty ? [] : plan, issues: [] };
const remote = await fetch('/private-snapshot.json').then(r => r.ok ? r.json() : null).catch(() => null);
if (remote && !empty) { snapshot = remote; data = emptyData(); for (const p of snapshot.papers) if (p.order == null) p.order = Infinity; }
const root = document.querySelector<HTMLElement>('#app')!;
const notice = document.querySelector<HTMLElement>('#preview-notice')!;
notice.textContent = remote ? '本地只读预览 · 当前 Vault 数据未上传 / 不写入原笔记' : '开发预览 · 示例资料和示例进度，不代表用户真实阅读记录';
function persist() { localStorage.setItem('ljh-vln-demo-v1', JSON.stringify(data)); }
for (const p of snapshot.papers) if (data.records[p.id]) Object.assign(p, data.records[p.id], { origin: '本人登记' });
mountDesk(root, snapshot, data, {
  open: async (id, page) => { data.history = [{ id, at: new Date().toISOString() }, ...data.history.filter(h => h.id !== id)].slice(0, 80); persist(); notice.textContent = `预览不能打开真实 PDF：${id}${page ? '#page=' + page : ''}`; },
  saveRecord: async (id, r) => { if (params.has('fail-save')) throw new Error('模拟磁盘写入失败，记录未保存'); data.records[id] = r; persist(); },
  savePlan: async (rows, start, minutes) => { Object.assign(data, { plan: rows, start, minutes }); persist(); },
  restorePlan: async () => { data.plan = null; persist(); },
  configure: () => { notice.textContent = 'Obsidian 插件内提供路径配置与自动识别；浏览器仅预览界面。'; },
  refresh: async () => { location.reload(); }, resource: path => '/vault-resource?path=' + encodeURIComponent(path),
  history: () => data.history, notify: message => notice.textContent = message
});
