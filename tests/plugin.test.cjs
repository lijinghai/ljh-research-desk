const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const manifest = require('../manifest.json');
function createPlugin(saved = null) {
  const calls = { views: [], events: [], ribbon: [], commands: [], writes: [], ready: [] };
  class Plugin {
    async loadData() { return saved; } async saveData(v) { calls.writes.push(v); }
    registerView(type, ctor) { calls.views.push(type); }
    addRibbonIcon(icon, name, cb) { calls.ribbon.push(name); }
    addCommand(command) { calls.commands.push(command.id); }
    addSettingTab() {} registerEvent(e) { calls.events.push(e); } register() {}
  }
  const obsidian = { Plugin, ItemView: class {}, Modal: class {}, Notice: class {}, PluginSettingTab: class {}, Setting: class {}, TFile: class {}, parseYaml: require('js-yaml').load, normalizePath: p => p.replace(/\\/g, '/'), debounce: fn => Object.assign(fn, { cancel() {} }) };
  const context = { module: { exports: {} }, require: id => { assert.equal(id, 'obsidian'); return obsidian; }, console, Date, setTimeout, clearTimeout };
  vm.runInNewContext(fs.readFileSync(require.resolve('../main.js'), 'utf8'), context);
  const plugin = new context.module.exports.default();
  plugin.app = { vault: { on: name => 'vault:' + name, getFiles: () => [], getAbstractFileByPath: () => ({}) }, workspace: { on: name => 'workspace:' + name, getLeavesOfType: () => [], onLayoutReady: cb => calls.ready.push(cb) }, metadataCache: { on: name => 'cache:' + name } };
  return { plugin, calls, TFile: obsidian.TFile };
}
test('plugin loads without Xove, Dataview or any other plugin dependency', async () => {
  const { plugin, calls } = createPlugin(); await plugin.onload();
  assert.deepEqual(calls.views, ['ljh-vln-research-desk-view']); assert.equal(calls.ribbon.length, 1); assert.equal(calls.commands.length, 2); assert.equal(calls.writes.length, 0);
  assert.equal(calls.events.length, 6); assert.equal(manifest.id, 'ljh-vln-research-desk'); assert.equal(plugin.data.paths.library, '');
});
test('startup homepage is opt-in and cannot run after unload', async () => {
  for (const [saved, expected] of [[null, 0], [{ openOnStartup: 'true' }, 0], [{ openOnStartup: true }, 1]]) {
    const { plugin, calls } = createPlugin(saved); let opens = 0; plugin.openDesk = async () => { opens++; };
    await plugin.onload(); calls.ready[0](); assert.equal(opens, 0);
    await new Promise(resolve => setTimeout(resolve, 10)); assert.equal(opens, expected);
    calls.ready[0](); plugin.onunload();
    await new Promise(resolve => setTimeout(resolve, 10)); assert.equal(opens, expected);
  }
});
test('startup preference persists and rolls back on disk failure', async () => {
  const { plugin, calls } = createPlugin(); await plugin.onload(); await plugin.saveStartup(true);
  assert.equal(calls.writes[0].openOnStartup, true);
  plugin.saveData = async () => { throw new Error('disk full'); };
  await assert.rejects(plugin.saveStartup(false)); assert.equal(plugin.data.openOnStartup, true);
});
test('opening homepage reuses and focuses existing native leaf', async () => {
  const { plugin } = createPlugin(); const leaf = {}; let revealed, active;
  plugin.app.workspace.getLeavesOfType = () => [leaf]; plugin.app.workspace.getLeaf = () => { throw new Error('must not duplicate'); };
  plugin.app.workspace.revealLeaf = async value => { revealed = value; };
  plugin.app.workspace.setActiveLeaf = (value, options) => { active = value; assert.equal(options.focus, true); };
  await plugin.openDesk(); assert.equal(revealed, leaf); assert.equal(active, leaf);
});
test('write queue preserves newer state order', async () => {
  const { plugin, calls } = createPlugin(); await plugin.onload();
  plugin.data.minutes = 60; const first = plugin.persist(); plugin.data.minutes = 90; const second = plugin.persist(); await Promise.all([first, second]);
  assert.equal(calls.writes[0].minutes, 60); assert.equal(calls.writes[1].minutes, 90);
});
test('savePaths fails closed for absolute or escaping paths', async () => {
  const { plugin, calls } = createPlugin(); await plugin.onload();
  await assert.rejects(plugin.savePaths({ library: '../outside', tasks: '', notes: '', plan: '' })); assert.equal(calls.writes.length, 0);
});
test('failed persistence restores original path config and queue can recover', async () => {
  const { plugin } = createPlugin(); await plugin.onload(); const old = plugin.data.paths;
  plugin.saveData = async () => { throw new Error('disk full'); };
  await assert.rejects(plugin.savePaths({ library: 'Papers', tasks: '', notes: '', plan: '' })); assert.equal(plugin.data.paths, old);
  plugin.saveData = async () => {}; await plugin.persist();
});

test('native homepage pin validates the exact library file and rolls back on write failure', async () => {
  const { plugin, calls, TFile } = createPlugin({ paths: { library: 'Papers' } });
  const id = 'Papers/Topic/Example.pdf';
  plugin.app.vault.getAbstractFileByPath = path => [id, 'Other/Example.pdf'].includes(path) ? new TFile() : undefined;
  await plugin.onload();
  for (const path of ['Other/Example.pdf', 'Papers/Missing.pdf', 'Papers/../Example.pdf']) {
    await assert.rejects(plugin.savePinnedPaper(path));
  }
  assert.equal(calls.writes.length, 0);
  await plugin.savePinnedPaper(id);
  assert.equal(calls.writes[0].pinnedPaper, id);
  const save = plugin.saveData;
  plugin.saveData = async () => { throw new Error('disk full'); };
  await assert.rejects(plugin.savePinnedPaper(''), /disk full/);
  assert.equal(plugin.data.pinnedPaper, id);
  plugin.saveData = save;
  await plugin.savePinnedPaper('');
  assert.equal(calls.writes[1].pinnedPaper, '');
});
