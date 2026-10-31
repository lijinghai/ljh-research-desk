import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
const html = '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Research Desk — Development preview</title><link rel="stylesheet" href="/styles.css"><style>body{margin:0;background:#f6f7f3}#preview-notice{background:#e8eee8;padding:6px 20px;font:11px system-ui;color:#38594b}#app{height:auto;min-height:100vh}</style><div id="preview-notice" role="status"></div><div id="app"></div><script type="module" src="/preview.js"></script></html>';
export async function startServer(port = 0, privateSnapshot = null) {
  const server = createServer(async (req, res) => {
    const route = new URL(req.url, 'http://localhost').pathname;
    try {
      if (route === '/') { res.setHeader('Content-Type', 'text/html; charset=utf-8'); return res.end(html); }
      if (route === '/private-snapshot.json' && privateSnapshot) { res.setHeader('Content-Type', 'application/json'); return res.end(JSON.stringify(privateSnapshot)); }
      const asset = { '/styles.css': ['../styles.css', 'text/css'], '/preview.js': ['../.build/preview.js', 'text/javascript'] }[route];
      if (!asset) { res.writeHead(404); return res.end('Not found'); }
      res.setHeader('Content-Type', asset[1] + '; charset=utf-8'); res.end(await readFile(new URL(asset[0], import.meta.url)));
    } catch { res.writeHead(500); res.end('Preview asset missing; run npm run build.'); }
  });
  await new Promise((resolve, reject) => { server.once('error', reject); server.listen(port, '127.0.0.1', resolve); });
  return { server, url: `http://127.0.0.1:${server.address().port}` };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { url } = await startServer(Number(process.env.PORT || 4318)); console.log(`Local-only preview: ${url} (Ctrl+C to stop)`);
}
