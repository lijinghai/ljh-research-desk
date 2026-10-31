import assert from 'node:assert/strict';
import { access, mkdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { startServer } from './preview.mjs';

const candidates = [process.env.BROWSER_EXECUTABLE, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].filter(Boolean);
let executablePath;
for (const path of candidates) { try { await access(path); executablePath = path; break; } catch {} }
if (!executablePath) throw new Error('Set BROWSER_EXECUTABLE to a Chromium executable.');
const { server, url } = await startServer();
const browser = await chromium.launch({ executablePath, headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
const images = new URL(process.env.VLN_STYLE_IMAGE_DIR || '../.build/style/', import.meta.url);
await mkdir(images, { recursive: true });
const errors = [], requests = [], passed = [];
page.on('pageerror', e => errors.push(e.message));
page.on('request', r => requests.push(r.url()));
const check = async (name, action) => { await action(); passed.push(name); console.log('PASS ' + name); };
const columns = selector => page.locator(selector).evaluate(e => getComputedStyle(e).gridTemplateColumns.split(' ').length);
const capture = async name => {
  // Theme switches animate control colors; capture the settled theme, not an intermediate frame.
  await page.waitForTimeout(250);
  return page.screenshot({ path: fileURLToPath(new URL(name + '.png', images)), fullPage: name !== 'overview' && name !== 'before' });
};
const content = () => page.locator('#app').evaluate(root => ({
  papers: [...root.querySelectorAll('.vln-paper')].map(e => e.textContent),
  timeline: [...root.querySelectorAll('.vln-week')].map(e => e.textContent),
  stats: root.querySelector('.vln-stats').textContent,
  hero: root.querySelector('.vln-hero').textContent,
  records: localStorage.getItem('ljh-vln-demo-v1')
}));
function contrast(a, b) {
  const lum = color => color.match(/[\d.]+/g).slice(0, 3).map(Number).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((n, v, i) => n + v * [.2126, .7152, .0722][i], 0);
  const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
}
try {
  // Optional public-demo comparison: the same DOM/data with the previous CSS only.
  let before;
  if (process.env.VLN_STYLE_BEFORE) {
    const css = await readFile(process.env.VLN_STYLE_BEFORE, 'utf8');
    await page.route('**/styles.css', route => route.fulfill({ contentType: 'text/css', body: css }));
    await page.goto(url); await page.locator('.vln-week').first().waitFor();
    before = await content(); await capture('before'); await page.unroute('**/styles.css');
  }
  await page.goto(url); await page.locator('.vln-week').first().waitFor();
  await check('style-only change retains public-demo paper, timeline, counter and record content', async () => {
    if (before) assert.deepEqual(await content(), before);
    assert.equal(await page.locator('.vln-paper').count(), 11);
    assert.equal(await page.locator('.vln-plan-item').count(), 11);
    assert.equal(await page.evaluate(() => localStorage.getItem('ljh-vln-demo-v1')), null);
  });
  await check('desktop uses reference orange fill, readable text accent and unchanged 4/3/8 columns', async () => {
    assert.equal(await page.locator('#app').evaluate(e => getComputedStyle(e).getPropertyValue('--vln-brand').trim()), '#ee7e3a');
    assert.equal(await page.locator('.vln-primary').evaluate(e => getComputedStyle(e).backgroundColor), 'rgb(238, 126, 58)');
    assert.equal(await page.locator('#app').evaluate(e => getComputedStyle(e).getPropertyValue('--vln-accent').trim()), '#b54c0e');
    assert.equal(await page.locator('#vln-today').evaluate(e => getComputedStyle(e).borderRadius), '14px');
    assert.deepEqual(await Promise.all(['.vln-weeks', '.vln-cards', '.vln-stats'].map(columns)), [4, 3, 8]);
  });
  await check('primary button and muted prose meet 4.5:1 computed light-theme contrast', async () => {
    const colors = await page.evaluate(() => {
      const p = getComputedStyle(document.querySelector('.vln-primary')), t = getComputedStyle(document.querySelector('.vln-intro p')), b = getComputedStyle(document.querySelector('.vln-intro'));
      return [p.color, p.backgroundColor, t.color, b.backgroundColor];
    });
    assert.ok(contrast(colors[0], colors[1]) >= 4.5); assert.ok(contrast(colors[2], colors[3]) >= 4.5);
    const accents = await page.locator('.vln-week').evaluateAll(weeks => weeks.map(e => [getComputedStyle(e.querySelector('.vln-eyebrow')).color, getComputedStyle(e).backgroundColor]));
    for (const [foreground, background] of accents) assert.ok(contrast(foreground, background) >= 4.5);
  });
  await capture('overview'); await capture('desktop');
  await check('split pane adapts to its own 980px width, not the 1440px window', async () => {
    await page.locator('#app').evaluate(e => { e.style.width = '980px'; });
    assert.equal(await columns('.vln-weeks'), 2); assert.equal(await columns('.vln-cards'), 2);
    assert.equal(await page.locator('#app').evaluate(e => e.scrollWidth <= e.clientWidth), true);
  });
  await check('540px split pane has a single-column timeline without horizontal overflow', async () => {
    await page.locator('#app').evaluate(e => { e.style.width = '540px'; });
    assert.equal(await columns('.vln-weeks'), 1); assert.equal(await columns('.vln-twin'), 1);
    assert.equal(await page.locator('#app').evaluate(e => e.scrollWidth <= e.clientWidth), true);
    await page.locator('#app').evaluate(e => { e.style.width = ''; });
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await check('390px compact layout fits the viewport with no clipped page', async () => {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    assert.equal(await columns('.vln-weeks'), 1); assert.equal(await columns('.vln-stats'), 2);
  });
  await capture('mobile');
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.evaluate(() => document.body.classList.add('theme-dark'));
  await page.waitForTimeout(250);
  await check('dark theme has legible primary and muted-text contrast', async () => {
    const c = await page.evaluate(() => {
      const p = getComputedStyle(document.querySelector('.vln-primary')), t = getComputedStyle(document.querySelector('.vln-intro p')), b = getComputedStyle(document.querySelector('.vln-intro'));
      return [p.color, p.backgroundColor, t.color, b.backgroundColor];
    });
    assert.ok(contrast(c[0], c[1]) >= 4.5); assert.ok(contrast(c[2], c[3]) >= 4.5);
  });
  await capture('dark'); await page.evaluate(() => document.body.classList.remove('theme-dark'));
  await check('keyboard focus remains visible on navigation', async () => {
    await page.locator('.vln-topnav button').first().focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.vln-topnav button').nth(1).evaluate(e => getComputedStyle(e).outlineWidth), '2px');
  });
  await check('reduced-motion preference removes decorative CSS transitions', async () => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.vln-paper').first().evaluate(e => getComputedStyle(e).transitionDuration), '0s');
    await page.emulateMedia({ reducedMotion: 'no-preference' });
  });
  await check('high-contrast mode keeps a visible primary button boundary', async () => {
    await page.emulateMedia({ forcedColors: 'active' });
    assert.equal(await page.locator('.vln-primary').first().evaluate(e => getComputedStyle(e).borderTopWidth), '2px');
    await page.emulateMedia({ forcedColors: 'none' });
  });
  await check('styles do not leak to host-app buttons outside the ItemView', async () => {
    const result = await page.evaluate(() => {
      const button = document.createElement('button'); button.textContent = 'host probe'; document.body.append(button);
      const custom = getComputedStyle(button).getPropertyValue('--vln-accent'); button.remove(); return custom;
    });
    assert.equal(result, '');
  });
  await check('visual checks create no reading records or external requests', async () => {
    assert.equal(await page.evaluate(() => localStorage.getItem('ljh-vln-demo-v1')), null);
    assert.deepEqual(errors, []); assert.equal(requests.some(r => !r.startsWith(url)), false);
  });
  console.log(`Style checks passed: ${passed.length}. Shared renderer / public demo; not native Obsidian acceptance.`);
} finally { await browser.close(); await new Promise(r => server.close(r)); }
