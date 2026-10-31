import { mkdir, copyFile, readFile } from 'node:fs/promises';
import './build.mjs';
const manifest = JSON.parse(await readFile(new URL('../manifest.json', import.meta.url), 'utf8'));
const out = new URL(`../dist/${manifest.id}/`, import.meta.url); await mkdir(out, { recursive: true });
for (const file of ['manifest.json', 'main.js', 'styles.css']) await copyFile(new URL('../' + file, import.meta.url), new URL(file, out));
console.log(`Release files prepared in dist/${manifest.id}/. No vault was modified.`);
