/**
 * 【職責】臨時靜態伺服器：把 `frontend/`（index.html／app.js）＋`frontend/public/`（docs/glossary.html）＋
 *        `docs/manual/`（以 /manual/ 掛載）服務到 :5500，讓 run-manual.ps1 的瀏覽器有同源網址可截圖。
 * 【技巧】只讀白名單副檔名、擋 `..` 路徑穿越；不代理 API（前端 axios 直打 http://localhost:8080，後端已開 CORS）。
 * 【概念】SpringBootDemo 前台不由 Spring Boot 服務（frontend/ 是獨立 ESM 靜態檔）；本檔只給手冊產生用，不進 check。
 * 用法：node docs/manual/serve-frontend.mjs [--port=5500]
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(here, '../..');
const port = Number((process.argv.find((a) => a.startsWith('--port=')) || '--port=5500').split('=')[1]);

const roots = [
  { prefix: '/manual/', dir: path.join(projectRoot, 'docs/manual') },
  { prefix: '/', dir: path.join(projectRoot, 'frontend') },
  { prefix: '/', dir: path.join(projectRoot, 'frontend/public') }
];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon'
};

function locate(urlPath) {
  const clean = decodeURIComponent(urlPath.split('?')[0]);
  const target = clean === '/' ? '/index.html' : clean;
  for (const { prefix, dir } of roots) {
    if (!target.startsWith(prefix)) continue;
    const rel = target.slice(prefix.length);
    const file = path.resolve(dir, rel);
    if (!file.startsWith(dir + path.sep) && file !== dir) continue;
    if (path.basename(file).startsWith('_fail-')) continue;
    if (fs.existsSync(file) && fs.statSync(file).isFile() && MIME[path.extname(file).toLowerCase()]) return file;
  }
  return null;
}

http.createServer((req, res) => {
  let file = null;
  try { file = locate(req.url || '/'); } catch { /* bad URI → 404 */ }
  if (!file) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': MIME[path.extname(file).toLowerCase()], 'Cache-Control': 'no-store' });
  fs.createReadStream(file).pipe(res);
}).listen(port, '127.0.0.1', () => console.log(`serve-frontend ready http://127.0.0.1:${port}/`));
