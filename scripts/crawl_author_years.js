#!/usr/bin/env node
'use strict';

const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const BASE     = 'https://www.ukrlib.com.ua';
const DELAY_MS = 320;

const DIR          = __dirname;
const PROGRESS_SRC = path.join(DIR, 'crawl_progress.json');
const INDEX_SRC    = path.join(DIR, '..', 'app', 'src', 'main', 'assets', 'poems_index.json');
const RESUME_FILE  = path.join(DIR, 'author_years_resume.json');
const OUT          = path.join(DIR, 'author_years.json');
const OUT_ASSETS   = path.join(DIR, '..', 'app', 'src', 'main', 'assets', 'author_years.json');
const LOG          = path.join(DIR, 'author_years.log');

const TLS_OPTS = {
  secureOptions: require('crypto').constants.SSL_OP_LEGACY_SERVER_CONNECT,
  rejectUnauthorized: false,
};

function log(msg) {
  const line = `[${new Date().toTimeString().slice(0, 8)}] ${msg}`;
  console.log(line);
  try { fs.appendFileSync(LOG, line + '\n'); } catch {}
}

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function fetchRaw(urlPath) {
  return new Promise((resolve, reject) => {
    const url = urlPath.startsWith('http') ? urlPath : BASE + urlPath;
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        'User-Agent'     : 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
        'Accept'         : 'text/html,application/xhtml+xml',
        'Accept-Language': 'uk-UA,uk;q=0.9',
        'Accept-Encoding': 'identity',
        'Connection'     : 'keep-alive',
      },
      ...TLS_OPTS,
    }, (res) => {
      if ([301, 302, 303].includes(res.statusCode) && res.headers.location) {
        req.destroy();
        return fetchRaw(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode === 404) { res.resume(); return resolve(null); }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const preview = buf.slice(0, 500).toString('latin1');
        const enc = /charset=utf-?8/i.test(preview) ? 'utf-8' : 'windows-1251';
        try   { resolve(new TextDecoder(enc).decode(buf)); }
        catch { resolve(buf.toString('utf-8')); }
      });
      res.on('error', reject);
    });
    req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function get(url, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fetchRaw(url); }
    catch (e) {
      if (i < retries - 1) await sleep(1500 * (i + 1));
      else return null;
    }
  }
  return null;
}

// Extract all tids linked from an author's books page
function extractTids(html) {
  return [...new Set([...html.matchAll(/printit\.php\?tid=(\d+)/g)].map(m => +m[1]))];
}

// Extract birth/death years from bio article text
// Handles: (1814 — 1861), (1814-1861), (1814 р. — 1861 р.), (н. 1814)
function extractYears(html) {
  if (!html) return { born: null, died: null };
  // Most common: (1814 — 1861)
  let m = html.match(/\((\d{4})\s*[–—\-]+\s*(\d{4})\)/);
  if (m) return { born: +m[1], died: +m[2] };
  // Born only with dash: (1814 —
  m = html.match(/\((\d{4})\s*[–—\-]/);
  if (m) return { born: +m[1], died: null };
  // Standalone birth year near "народився" or "народилась"
  m = html.match(/народив[^\d]{0,20}(\d{4})/i);
  if (m) return { born: +m[1], died: null };
  return { born: null, died: null };
}

async function main() {
  // Load all author IDs from the finished crawl
  const { authorIds } = JSON.parse(fs.readFileSync(PROGRESS_SRC, 'utf-8'));
  log(`Author IDs from crawl: ${authorIds.length}`);

  // Build tid→authorName lookup from the existing poems index
  const index = JSON.parse(fs.readFileSync(INDEX_SRC, 'utf-8'));
  const tidToAuthor = new Map();
  for (const w of index.works) {
    if (!tidToAuthor.has(w.tid)) tidToAuthor.set(w.tid, w.author);
  }
  log(`Loaded poems index: ${tidToAuthor.size} tids`);

  // Load resume state
  let done = {};
  if (fs.existsSync(RESUME_FILE)) {
    done = JSON.parse(fs.readFileSync(RESUME_FILE, 'utf-8'));
    log(`Resuming — already done: ${Object.keys(done).length}`);
  }

  let processed = 0;
  let withYears = 0;
  let withName  = 0;

  for (let i = 0; i < authorIds.length; i++) {
    const id = authorIds[i];
    if (done[id] !== undefined) continue;

    // --- Books page: get tids to look up author name from index ---
    const booksHtml = await get(`/books/author.php?id=${id}`);
    let indexName = null;
    if (booksHtml) {
      const tids = extractTids(booksHtml);
      for (const tid of tids) {
        const name = tidToAuthor.get(tid);
        if (name) { indexName = name; break; }
      }
    }
    await sleep(DELAY_MS);

    // --- Bio page: get birth/death years ---
    const bioHtml = await get(`/bio/author.php?id=${id}`);
    const { born, died } = extractYears(bioHtml);
    await sleep(DELAY_MS);

    done[id] = { id, name: indexName, born, died };
    processed++;
    if (indexName)   withName++;
    if (born !== null) withYears++;

    if (processed % 25 === 0) {
      log(`${i + 1}/${authorIds.length} — processed ${processed}, names ${withName}, years ${withYears} — last: ${indexName} (${born}–${died})`);
      fs.writeFileSync(RESUME_FILE, JSON.stringify(done));
    }
  }

  fs.writeFileSync(RESUME_FILE, JSON.stringify(done));
  log(`Crawl done. ${processed} new, ${withName} names matched, ${withYears} with birth year`);

  // Build the final output: object keyed by index author name
  const result = {};
  for (const entry of Object.values(done)) {
    if (entry.name && (entry.born !== null || entry.died !== null)) {
      result[entry.name] = { born: entry.born, died: entry.died };
    }
  }

  const json = JSON.stringify(result);
  fs.writeFileSync(OUT, json);
  fs.writeFileSync(OUT_ASSETS, json);
  log(`Written ${Object.keys(result).length} authors to ${OUT_ASSETS}`);
}

main().catch(e => { log('Fatal: ' + e.stack); process.exit(1); });
