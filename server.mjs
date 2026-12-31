// Grudge on its own server: hands out the page and carries messages between two browsers. It never sees a hidden card.
// Run it with: node server.mjs   (Node 18 or newer, nothing to install). PORT picks the port, 8080 if you don't.
import http from 'node:http'; import { readFile } from 'node:fs/promises'; import { fileURLToPath } from 'node:url'; import path from 'node:path';
const DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'docs'), TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.webp': 'image/webp', '.png': 'image/png', '.json': 'application/json' };
const games = new Map(), DAY = 864e5, MAX = 400000;       // a game is forgotten a day after its last move
setInterval(() => { for (const [k, g] of games) if (Date.now() - g.at > DAY) games.delete(k); }, 36e5).unref();
const reply = (res, n, body, type = 'application/json') => { res.writeHead(n, { 'content-type': type, 'cache-control': 'no-store' }); res.end(typeof body === 'string' ? body : JSON.stringify(body)); };
const read = (req) => new Promise((ok, no) => { let s = ''; req.setEncoding('utf8'); req.on('data', (d) => { s += d; if (s.length > MAX) { req.destroy(); no(new Error('too long')); } }); req.on('end', () => { try { ok(JSON.parse(s)); } catch (e) { no(e); } }); req.on('error', no); });

export const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x').pathname;
    if (url === '/api/ping') return reply(res, 200, 'grudge', 'text/plain');
    const m = /^\/api\/([a-z0-9]{6})\/([01])$/.exec(url);
    if (m) {
      const [, code, seat] = m; let g = games.get(code);
      if (req.method === 'POST') {
        const b = await read(req);
        if (typeof b?.key !== 'string' || b.key.length < 16 || b.key.length > 64) return reply(res, 400, { error: 'That didn’t work.' });
        if (!g) { if (seat !== '0' || !b.claim) return reply(res, 404, { error: 'There’s no game with that code.' }); if (games.size >= 20000) return reply(res, 503, { error: 'The server is full. Try again later.' }); games.set(code, g = { at: 0, keys: [], logs: [[], []], ears: [new Set(), new Set()] }); }
        if (b.claim) { if (g.keys[seat]) return reply(res, 409, { error: 'That game already has two players.' }); g.keys[seat] = b.key; g.at = Date.now(); return reply(res, 200, {}); }
        if (g.keys[seat] !== b.key) return reply(res, 403, { error: 'That isn’t your seat.' });
        if (!Array.isArray(b.log)) return reply(res, 400, { error: 'That didn’t work.' });
        if (b.log.length >= g.logs[seat].length) { g.logs[seat] = b.log; g.at = Date.now(); for (const e of g.ears[seat]) e.write(`data: ${JSON.stringify(b.log)}\n\n`); }
        return reply(res, 200, {});
      }
      if (req.method === 'GET') {
        if (!g) return reply(res, 404, { error: 'There’s no game with that code.' });
        res.writeHead(200, { 'content-type': 'text/event-stream', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); res.write(`data: ${JSON.stringify(g.logs[seat])}\n\n`);
        const ears = g.ears[seat]; ears.add(res); const beat = setInterval(() => res.write(':\n\n'), 20000); req.on('close', () => { clearInterval(beat); ears.delete(res); }); return;
      }
      return reply(res, 405, { error: 'No.' });
    }
    const f = url === '/' ? '/index.html' : url; if (req.method !== 'GET' || !/^\/(look\/(art|frame)\/[a-z0-9-]+|[a-z-]+)\.(html|js|css|webp|png|json)$/.test(f)) return reply(res, 404, 'Nothing here.', 'text/plain');
    const body = await readFile(path.join(DIR, f)); res.writeHead(200, { 'content-type': TYPES[path.extname(f)], 'cache-control': 'no-cache' }); res.end(body);
  } catch { if (!res.headersSent) reply(res, 400, { error: 'That didn’t work.' }); else res.end(); }
});
if (process.argv[1] === fileURLToPath(import.meta.url)) server.listen(process.env.PORT || 8080, () => console.log(`Grudge is on http://localhost:${process.env.PORT || 8080}`));
