import assert from 'node:assert/strict';
import { access, mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';
import { startServer } from './preview.mjs';
const candidates = [process.env.BROWSER_EXECUTABLE, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executablePath;
for (const p of candidates) { try { await access(p); executablePath = p; break; } catch {} }
if (!executablePath) throw new Error('Set BROWSER_EXECUTABLE to a Chromium browser executable.');
const { server, url } = await startServer();
const browser = await chromium.launch({ executablePath, headless: true });
const errors = [], requests = [], results = [];
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 1 });
page.on('pageerror', e => errors.push(e.message)); page.on('request', r => requests.push(r.url()));
const check = async (name, fn) => { await fn(); results.push(name); console.log('PASS ' + name); };
const imageDir = new URL(process.env.VLN_UI_IMAGE_DIR || '../.build/ui/', import.meta.url); await mkdir(imageDir, { recursive: true });
try {
  await page.goto(url); await page.getByRole('heading', { name: 'Research Desk · 学术文献工作台' }).waitFor();
  await check('shared renderer mounts eleven demo papers and four phases', async () => { assert.equal(await page.locator('.vln-paper').count(), 11); assert.equal(await page.locator('.vln-week').count(), 4); });
  await check('homepage and paper library use publication year newest-first without rewriting the timeline', async () => {
    assert.equal(await page.locator('.vln-hero h2').textContent(), '2026 Evidence Notes');
    assert.deepEqual(await page.locator('.vln-next-item h3').allTextContents(), ['2025 Climate Signals', '2025 Genomics Primer']);
    const titles = await page.locator('.vln-paper h3').allTextContents();
    const years = titles.map(t => Number(t.slice(0, 4)));
    assert.equal(years.length, 11); assert.deepEqual(years, [...years].sort((a, b) => b - a));
    assert.equal((await page.locator('.vln-plan-name').first().textContent()), 'Replication Checklist');
    assert.equal(await page.evaluate(() => localStorage.getItem('ljh-vln-demo-v1')), null);
  });
  await page.screenshot({ path: new URL('desktop.png', imageDir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  await page.screenshot({ path: new URL('overview.png', imageDir).pathname.replace(/^\/(\w:)/, '$1') });
  await check('reference layout has horizontal navigation, four timeline columns and eight counters', async () => {
    assert.equal(await page.locator('.vln-topnav button').count(), 7);
    assert.equal(await page.locator('.vln-weeks').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length), 4);
    assert.equal(await page.locator('.vln-twin').evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length), 2);
    assert.equal(await page.locator('.vln-stat').count(), 8);
  });
  await check('timeline quick look and reading guide do not create reading evidence', async () => {
    const before = await page.evaluate(() => localStorage.getItem('ljh-vln-demo-v1'));
    await page.locator('.vln-plan-item').nth(1).click();
    await page.getByRole('dialog').getByText('带着什么问题读', { exact: true }).waitFor();
    await page.getByRole('dialog').getByRole('button', { name: '关闭', exact: true }).click();
    await page.getByRole('button', { name: '阅读说明', exact: true }).click();
    await page.getByRole('dialog').getByText('周末复盘本周结构图与证据。', { exact: false }).waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => localStorage.getItem('ljh-vln-demo-v1')), before);
  });
  await check('top navigation changes library filters and switches to board', async () => {
    await page.getByRole('button', { name: '已有精读', exact: true }).click();
    assert.equal(await page.getByLabel('材料筛选').inputValue(), 'notes');
    await page.getByRole('button', { name: '馆藏索引', exact: true }).click();
    assert.equal(await page.locator('.vln-paper').count(), 11);
    await page.locator('.vln-topnav').getByRole('button', { name: '阶段看板', exact: true }).click();
    assert.equal(await page.locator('.vln-board-column').count(), 7);
    await page.getByRole('button', { name: '图文卡片', exact: true }).click();
  });
  await check('search and topic/material filters work without mutating records', async () => {
    await page.getByRole('searchbox').fill('Field Methods'); assert.equal(await page.locator('.vln-paper').count(), 1);
    await page.getByRole('searchbox').fill('no-such-paper'); await page.getByText('没有匹配的论文。', { exact: false }).waitFor();
    await page.getByRole('searchbox').fill(''); await page.getByLabel('材料筛选').selectOption('notes'); assert.equal(await page.locator('.vln-paper').count(), 2); await page.getByLabel('材料筛选').selectOption('');
  });
  await check('card, compact and seven-lane board layouts switch', async () => {
    await page.locator('.vln-segmented').getByRole('button', { name: '阶段看板', exact: true }).click(); assert.equal(await page.locator('.vln-board-column').count(), 7);
    await page.getByRole('button', { name: '紧凑列表', exact: true }).click(); assert.equal(await page.locator('.vln-list .vln-paper').count(), 11);
    await page.getByRole('button', { name: '图文卡片', exact: true }).click();
  });
  await check('record save persists after reload without auto-completing at 100 percent', async () => {
    await page.getByRole('button', { name: '记下读到哪里', exact: true }).click();
    await page.getByLabel('本人确认的阅读阶段').selectOption('精读'); await page.getByLabel('阅读进度 %').fill('100'); await page.getByLabel('PDF 页码').fill('7'); await page.getByLabel('我的疑问').fill('为什么对象关联失败？');
    await page.getByRole('button', { name: '保存独立阅读记录', exact: true }).click(); await page.reload();
    await page.locator('.vln-hero').getByText('精读 · 100%').waitFor(); await page.getByRole('button', { name: '接着读 · p.7 →', exact: true }).waitFor();
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('ljh-vln-demo-v1'))); assert.equal(Object.keys(saved.records).length, 1); assert.equal(Object.values(saved.records)[0].stage, '精读');
  });
  await check('dialog keyboard Escape closes and returns focus', async () => {
    const opener = page.getByRole('button', { name: '记下读到哪里', exact: true }); await opener.click(); await page.keyboard.press('Escape'); assert.equal(await page.locator('dialog').count(), 0); assert.equal(await opener.evaluate(e => e === document.activeElement), true);
  });
  await check('plan generation excludes weekends and does not mark reading complete', async () => {
    await page.getByRole('button', { name: '调整起点 / 生成计划', exact: true }).click(); await page.getByLabel('计划起点').fill('2026-10-31'); await page.getByRole('button', { name: '生成并保存独立计划', exact: true }).click();
    const d = await page.evaluate(() => JSON.parse(localStorage.getItem('ljh-vln-demo-v1'))); assert.equal(d.plan.length, 11); assert.equal(d.plan[0].start, '2026-11-02'); assert.equal(d.records['Papers/计算机科学/2026-Evidence-Notes.pdf'].stage, '精读'); assert.equal(d.plan[0].id, 'Papers/计算机科学/2026-Evidence-Notes.pdf');
    await page.getByRole('button', { name: '恢复笔记里的计划', exact: true }).click(); assert.equal(await page.locator('.vln-week').count(), 4);
  });
  await check('text from notes is not executed as markup', async () => {
    await page.getByRole('button', { name: '记下读到哪里', exact: true }).click(); await page.getByLabel('我的疑问').fill('<img src=x onerror="window.injected=1">'); await page.getByRole('button', { name: '保存独立阅读记录', exact: true }).click(); assert.equal(await page.evaluate(() => window.injected), undefined);
  });
  await check('save failure is visible and does not close editor', async () => {
    await page.goto(url + '/?fail-save'); await page.getByRole('button', { name: '记下读到哪里', exact: true }).click(); await page.getByRole('button', { name: '保存独立阅读记录', exact: true }).click(); await page.getByRole('alert').getByText('模拟磁盘写入失败', { exact: false }).waitFor(); assert.equal(await page.locator('dialog[open]').count(), 1); await page.keyboard.press('Escape');
  });
  await check('empty vault onboarding renders without crashes', async () => { await page.goto(url + '/?empty'); await page.getByRole('heading', { name: '先连接你的文献库' }).waitFor(); assert.equal(await page.locator('.vln-paper').count(), 0); });
  await check('pinned recommendation advances after completion and stays absent on reload', async () => {
    await page.evaluate(() => localStorage.setItem('ljh-vln-demo-v1', JSON.stringify({ pinnedPaper: 'Papers/地球科学/2025-Climate-Signals.pdf' })));
    await page.goto(url);
    const card = page.locator('.vln-hero');
    await card.getByText('手动置顶下一篇', { exact: false }).waitFor();
    assert.equal(await card.locator('h2').textContent(), '2025 Climate Signals');
    assert.deepEqual(await page.locator('.vln-next-item h3').allTextContents(), ['2026 Evidence Notes', '2025 Genomics Primer']);
    await card.screenshot({ path: new URL('pinned-home.png', imageDir).pathname.replace(/^\/(\w:)/, '$1') });
    await card.getByRole('button', { name: '记录阅读', exact: true }).click();
    await page.getByLabel('本人确认的阅读阶段').selectOption('已读完');
    await page.getByRole('button', { name: '保存独立阅读记录', exact: true }).click();
    await card.getByRole('heading', { name: '2026 Evidence Notes' }).waitFor();
    await page.reload();
    await card.getByRole('heading', { name: '2026 Evidence Notes' }).waitFor();
    assert.ok(!(await page.locator('.vln-next-item h3').allTextContents()).includes('2025 Climate Signals'));
  });
  await page.evaluate(() => localStorage.clear()); await page.goto(url); await page.locator('.vln-paper').first().waitFor();
  await page.setViewportSize({ width: 390, height: 844 });
  await check('390px responsive layout has no page-level horizontal overflow', async () => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true));
  await page.screenshot({ path: new URL('mobile.png', imageDir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  await page.setViewportSize({ width: 1440, height: 1100 }); await page.evaluate(() => document.body.classList.add('theme-dark'));
  await page.screenshot({ path: new URL('dark.png', imageDir).pathname.replace(/^\/(\w:)/, '$1'), fullPage: true });
  await check('runtime does not call external services and has no page errors', async () => { assert.deepEqual(errors, []); assert.equal(requests.some(r => !r.startsWith(url)), false); });
  if (process.env.VLN_AUDIT_VAULT) {
    const { loadVault } = await import('./audit-vault.mjs'); const { snapshot } = await loadVault(process.env.VLN_AUDIT_VAULT);
    const privateServer = await startServer(0, snapshot);
    try { await page.evaluate(() => localStorage.clear()); await page.goto(privateServer.url); await page.locator('.vln-paper').first().waitFor(); assert.equal(await page.locator('.vln-paper').count(), snapshot.papers.length); console.log(`PASS current-vault read-only renderer: ${snapshot.papers.length} PDFs, ${snapshot.plan.length} plan entries (no screenshot committed)`); }
    finally { await new Promise(r => privateServer.server.close(r)); }
  }
  console.log(`UI checks passed: ${results.length}. Real browser shared-renderer preview; not an Obsidian application acceptance test.`);
} finally { await browser.close(); await new Promise(r => server.close(r)); }
