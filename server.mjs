// Serves the dashboard page and forwards /api/*, /auth/* and /report/* to the Deemona QA backend.
// The browser only ever talks to this site, so sign-in cookies stay same-site and nothing
// about the backend's security (cookies, CSRF header, allowed hosts) has to be loosened.
import http from 'node:http';
import https from 'node:https';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const PORT = Number(process.env.PORT || 4200);
const BACKEND = (process.env.QA_BACKEND_URL || 'http://localhost:4100').replace(/\/+$/, '');
const PAGE = path.join(path.dirname(fileURLToPath(import.meta.url)), 'index.html');
const CSP =
  "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'";
const HOP = new Set(['connection', 'keep-alive', 'transfer-encoding', 'upgrade']);

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://x');
    if (url.pathname === '/' || url.pathname === '/index.html') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Security-Policy': CSP, 'Cache-Control': 'no-cache' });
      res.end(await readFile(PAGE));
      return;
    }
    if (url.pathname === '/favicon.ico') { res.writeHead(204).end(); return; }
    if (url.pathname === '/healthz') { res.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok'); return; }
    if (!/^\/(api|auth|report)\//.test(url.pathname)) { res.writeHead(404, { 'Content-Type': 'text/plain' }).end('Not found'); return; }

    const target = new URL(BACKEND + req.url);
    const headers = {};
    for (const [k, v] of Object.entries(req.headers)) if (!HOP.has(k)) headers[k] = v;
    // Send the request to the backend under the backend's own name (Render routes by host name;
    // keeping this site's name would send the request straight back here and loop).
    delete headers.host;
    headers['x-forwarded-host'] = req.headers.host;
    headers['x-forwarded-for'] = [req.headers['x-forwarded-for'], req.socket.remoteAddress].filter(Boolean).join(', ');
    headers['x-forwarded-proto'] = req.headers['x-forwarded-proto'] || 'http';
    await new Promise((resolve, reject) => {
      const up = (target.protocol === 'https:' ? https : http).request(
        target,
        { method: req.method, headers },
        (r) => {
          const out = {};
          for (const [k, v] of Object.entries(r.headers)) if (!HOP.has(k)) out[k] = v;
          res.writeHead(r.statusCode || 502, out);
          r.pipe(res);
          r.on('end', resolve);
          r.on('error', reject);
        },
      );
      up.on('error', reject);
      req.pipe(up);
    });
  } catch (e) {
    if (res.headersSent) { res.destroy(); return; }
    res.writeHead(502, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'The QA backend could not be reached. Check QA_BACKEND_URL and that the backend is running.' }));
  }
});
server.listen(PORT, () => console.log(`Deemona QA dashboard on http://localhost:${PORT}  (backend: ${BACKEND})`));
