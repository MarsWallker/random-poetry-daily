#!/usr/bin/env node
'use strict';

const http   = require('http');
const https  = require('https');
const fs     = require('fs');
const path   = require('path');
const crypto = require('crypto');

const PORT   = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const ASSETS = path.join(__dirname, '..', 'app', 'src', 'main', 'assets');

const TLS_OPTS = {
  secureOptions: crypto.constants.SSL_OP_LEGACY_SERVER_CONNECT,
  rejectUnauthorized: false,
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js':   'application/javascript; charset=utf-8',
  '.css':  'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico':  'image/x-icon',
};

// ── Fetch ─────────────────────────────────────────────────────────────────────
function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        'User-Agent':      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
        'Accept':          'text/html,application/xhtml+xml',
        'Accept-Language': 'uk-UA,uk;q=0.9',
        'Accept-Encoding': 'identity',
        'Connection':      'keep-alive',
      },
      ...TLS_OPTS,
    }, (res) => {
      if ([301, 302, 303].includes(res.statusCode) && res.headers.location) {
        req.destroy();
        return fetchHtml(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buf     = Buffer.concat(chunks);
        const preview = buf.slice(0, 500).toString('latin1');
        const enc     = /charset=utf-?8/i.test(preview) ? 'utf-8' : 'windows-1251';
        try   { resolve(new TextDecoder(enc).decode(buf)); }
        catch { resolve(buf.toString('utf-8')); }
      });
      res.on('error', reject);
    });
    req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

// ── Parsers ───────────────────────────────────────────────────────────────────
function parsePoem(html) {
  const s = html.indexOf('<article');
  const e = html.indexOf('</article>', s);
  if (s === -1 || e === -1) throw new Error('article not found');
  return html.slice(s, e)
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(+n))
    .split('\n').map(l => l.trim()).join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseBio(html) {
  const og = html.match(/<meta[^>]*property="og:description"[^>]*content="([^"]{20,})"/);
  if (og) return og[1].trim();
  const s = html.indexOf('<article');
  const e = html.indexOf('</article>', s);
  if (s === -1 || e === -1) return '';
  return html.slice(s, e)
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ').trim().slice(0, 600);
}

function extractAuthorId(html) {
  const m = html.match(/\/books\/author\.php\?id=(\d+)/);
  return m ? parseInt(m[1]) : null;
}

// ── Response helpers ──────────────────────────────────────────────────────────
function json(res, data, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// ── API routes ────────────────────────────────────────────────────────────────
async function handleApi(pathname, params, res) {
  if (pathname === '/api/poems') {
    const raw   = fs.readFileSync(path.join(ASSETS, 'poems_index.json'), 'utf-8');
    const works = JSON.parse(raw).works;
    return json(res, works
      .filter(w => w.isPoem)
      .map(({ tid, url, title, author }) => ({ tid, url, title, author })));
  }

  if (pathname === '/api/author_years') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
    return res.end(fs.readFileSync(path.join(ASSETS, 'author_years.json'), 'utf-8'));
  }

  if (pathname === '/api/poem') {
    const url = params.get('url');
    if (!url?.startsWith('https://www.ukrlib.com.ua'))
      return json(res, { error: 'invalid url' }, 400);
    try {
      const html = await fetchHtml(url);
      if (!html) return json(res, { error: 'fetch failed' }, 502);
      return json(res, { body: parsePoem(html) });
    } catch (e) { return json(res, { error: e.message }, 502); }
  }

  if (pathname === '/api/author_bio') {
    const poemUrl = params.get('poemUrl');
    if (!poemUrl?.startsWith('https://www.ukrlib.com.ua'))
      return json(res, { error: 'invalid url' }, 400);
    try {
      const poemHtml = await fetchHtml(poemUrl);
      if (!poemHtml) return json(res, { bio: '' });
      const authorId = extractAuthorId(poemHtml);
      if (!authorId) return json(res, { bio: parseBio(poemHtml) });
      const authorHtml = await fetchHtml(`https://www.ukrlib.com.ua/books/author.php?id=${authorId}`);
      return json(res, { bio: (authorHtml ? parseBio(authorHtml) : '') || parseBio(poemHtml) });
    } catch (e) { return json(res, { error: e.message }, 502); }
  }

  json(res, { error: 'not found' }, 404);
}

// ── Server ────────────────────────────────────────────────────────────────────
http.createServer(async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const url = new URL(req.url, `http://localhost:${PORT}`);

  if (url.pathname.startsWith('/api/')) {
    return handleApi(url.pathname, url.searchParams, res).catch(e => {
      console.error(e);
      json(res, { error: 'internal error' }, 500);
    });
  }

  const rel      = url.pathname === '/' ? '/index.html' : url.pathname;
  const filePath = path.resolve(PUBLIC, '.' + rel);
  if (!filePath.startsWith(PUBLIC)) {
    res.writeHead(403); return res.end('Forbidden');
  }

  try {
    const data = fs.readFileSync(filePath);
    const ext  = path.extname(filePath);
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404); res.end('Not found');
  }
}).listen(PORT, () => {
  console.log(`\nКазино Поезії — http://localhost:${PORT}\n`);
});
