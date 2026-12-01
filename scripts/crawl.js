#!/usr/bin/env node
'use strict';

const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

// ── Config ────────────────────────────────────────────────────────────────────
const BASE        = 'https://www.ukrlib.com.ua';
const MAX_WORDS   = 500;
const CONCURRENCY = 4;    // parallel requests in phase 3
const DELAY_MS    = 280;  // ms between requests in phases 1 & 2 (sequential)
const LOG_EVERY   = 1000; // log a progress line every N works in phase 3
const SAVE_EVERY  = 500;  // save progress every N works in phase 3

const DIR         = __dirname;
const PROGRESS    = path.join(DIR, 'crawl_progress.json');
const OUT         = path.join(DIR, 'poems_index.json');
const OUT_ASSETS  = path.join(DIR, '..', 'app', 'src', 'main', 'assets', 'poems_index.json');
const LOG         = path.join(DIR, 'crawl.log');

// TLS options — site uses an older TLS configuration
const TLS_OPTS = {
  secureOptions: require('crypto').constants.SSL_OP_LEGACY_SERVER_CONNECT,
  rejectUnauthorized: false,
};

// ── Logging ───────────────────────────────────────────────────────────────────
function log(msg) {
  const line = `[${new Date().toTimeString().slice(0, 8)}] ${msg}`;
  console.log(line);
  try { fs.appendFileSync(LOG, line + '\n'); } catch {}
}

// ── HTTP ──────────────────────────────────────────────────────────────────────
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
        // Site consistently uses windows-1251; fall back to utf-8 only if explicitly declared
        const preview = buf.slice(0, 500).toString('latin1');
        const enc     = /charset=utf-?8/i.test(preview) ? 'utf-8' : 'windows-1251';
        let html;
        try   { html = new TextDecoder(enc).decode(buf); }
        catch { html = buf.toString('utf-8'); }
        resolve(html);
      });
      res.on('error', reject);
    });

    req.setTimeout(15000, () => req.destroy(new Error('timeout')));
    req.on('error', reject);
  });
}

async function get(urlPath, retries = 3) {
  for (let i = 0; i < retries; i++) {
    try { return await fetchRaw(urlPath); }
    catch (e) {
      if (i < retries - 1) await sleep(1500 * (i + 1));
      else return null;
    }
  }
  return null;
}

// ── Parsing ───────────────────────────────────────────────────────────────────
function extractAuthorIds(html) {
  return [...new Set([...html.matchAll(/author\.php\?id=(\d+)/g)].map(m => +m[1]))];
}

function extractTids(html) {
  return [...new Set([...html.matchAll(/printit\.php\?tid=(\d+)/g)].map(m => +m[1]))];
}

function hasNextPage(html, page) {
  return html.includes(`page=${page + 1}`);
}

function analyzeWork(html) {
  if (!html || html.length < 300) return null;

  // ── Content type (verse / prose / ...) ────────────────────────────────────
  const ctMatch = html.match(/<meta[^>]*name="ukrlib:content-type"[^>]*content="([^"]+)"/i)
                || html.match(/<meta[^>]*content="([^"]+)"[^>]*name="ukrlib:content-type"/i);
  const contentType = ctMatch ? ctMatch[1].toLowerCase() : null;
  const isPoem = contentType === 'verse';

  // ── Title and author from og:title ─────────────────────────────────────────
  const ogTitle = html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
  const ogVal   = ogTitle ? ogTitle[1] : '';
  const parts   = ogVal.split(/\s+[–—]\s+/);
  const title   = parts[0]?.trim() || '';
  const author  = parts[1] ? parts[1].split(',')[0].trim() : '';

  // ── Extract <article id="content"> ────────────────────────────────────────
  const articleStart = html.indexOf('<article');
  const articleEnd   = html.indexOf('</article>', articleStart);
  if (articleStart === -1 || articleEnd === -1) return null;

  let article = html.slice(articleStart, articleEnd);

  // Strip script and style blocks (removes ad code text)
  article = article
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '');

  // Strip all remaining tags
  const plain = article
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#\d]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Words must start with a Cyrillic or Latin letter
  const wordCount = (plain.match(/[а-яёіїєґА-ЯЁІЇЄҐa-zA-Z][а-яёіїєґА-ЯЁІЇЄҐa-zA-Zʼ'\-]*/g) || []).length;

  return { title, author, wordCount, isPoem, contentType: contentType || 'unknown' };
}

// ── State ─────────────────────────────────────────────────────────────────────
let S = { authorIds: [], authorsDone: [], tids: [], tidsDone: [], qualifying: [] };

function saveState() {
  fs.writeFileSync(PROGRESS, JSON.stringify(S));
}

function loadState() {
  if (!fs.existsSync(PROGRESS)) return false;
  try { S = JSON.parse(fs.readFileSync(PROGRESS, 'utf-8')); return true; }
  catch { return false; }
}

// ── Phase 1 – Author list ─────────────────────────────────────────────────────
async function phase1() {
  log('=== Phase 1: Building author list ===');
  const ids = new Set(S.authorIds);

  for (let p = 1; p <= 150; p++) {
    const url  = p === 1 ? '/books/index.php' : `/books/index.php?page=${p}`;
    const html = await get(url);
    if (!html) { log(`  Page ${p}: no response`); break; }

    const found = extractAuthorIds(html);
    if (!found.length) { log(`  Page ${p}: no authors found, stopping`); break; }
    found.forEach(id => ids.add(id));

    log(`  Page ${p}: +${found.length} authors → ${ids.size} total`);
    if (!hasNextPage(html, p)) break;
    await sleep(DELAY_MS);
  }

  S.authorIds = [...ids];
  log(`Phase 1 done — ${S.authorIds.length} authors`);
  saveState();
}

// ── Phase 2 – TID collection ──────────────────────────────────────────────────
async function phase2() {
  log('=== Phase 2: Collecting TIDs from author pages ===');
  const doneSet = new Set(S.authorsDone);
  const tids    = new Set(S.tids);
  let done      = doneSet.size;

  for (const id of S.authorIds) {
    if (doneSet.has(id)) continue;

    for (let p = 1; p <= 30; p++) {
      const url  = p === 1
        ? `/books/author.php?id=${id}`
        : `/books/author.php?id=${id}&page=${p}`;
      const html = await get(url);
      if (!html) break;
      extractTids(html).forEach(t => tids.add(t));
      if (!hasNextPage(html, p)) break;
      await sleep(DELAY_MS);
    }

    doneSet.add(id);
    done++;

    if (done % 10 === 0) log(`  Author ${done}/${S.authorIds.length} — ${tids.size} TIDs collected`);

    if (done % 50 === 0) {
      S.authorsDone = [...doneSet];
      S.tids        = [...tids];
      saveState();
    }

    await sleep(DELAY_MS);
  }

  S.authorsDone = [...doneSet];
  S.tids        = [...tids];
  log(`Phase 2 done — ${S.tids.length} TIDs`);
  saveState();
}

// ── Phase 3 – Analyze word counts (concurrent worker pool) ────────────────────
async function phase3() {
  log('=== Phase 3: Fetching & analysing individual works ===');
  const doneSet = new Set(S.tidsDone);
  const todo    = S.tids.filter(t => !doneSet.has(t));
  log(`  ${todo.length} to process, ${doneSet.size} already done`);

  let poems    = S.qualifying.filter(w => w.isPoem).length;
  let nonPoems = S.qualifying.length - poems;
  const start  = Date.now();
  let done     = 0;
  let nextIdx  = 0;

  async function worker() {
    while (nextIdx < todo.length) {
      // Safe: single-threaded JS — nextIdx++ completes before any await
      const tid = todo[nextIdx++];
      const html = await get(`/books/printit.php?tid=${tid}`);

      if (html) {
        const r = analyzeWork(html);
        if (r && r.wordCount > 0 && r.wordCount <= MAX_WORDS) {
          S.qualifying.push({
            tid,
            url      : `${BASE}/books/printit.php?tid=${tid}`,
            title    : r.title,
            author   : r.author,
            wordCount: r.wordCount,
            isPoem   : r.isPoem,
            type     : r.contentType,
          });
          if (r.isPoem) poems++; else nonPoems++;
        }
      }

      doneSet.add(tid);
      done++;

      if (done % LOG_EVERY === 0) {
        const elapsed = (Date.now() - start) / 1000;
        const rate    = done / elapsed;
        const rem     = Math.round((todo.length - done) / rate);
        const eta     = rem > 3600 ? `${(rem/3600).toFixed(1)}h`
                      : rem > 60   ? `${Math.round(rem/60)}m`
                      :              `${rem}s`;
        log(`  [${done}/${todo.length}] ${S.qualifying.length} qualifying (${poems} verse, ${nonPoems} non-verse) | ETA ${eta}`);
      }

      if (done % SAVE_EVERY === 0) {
        S.tidsDone = [...doneSet];
        saveState();
      }
    }
  }

  // Launch CONCURRENCY workers, staggered slightly to avoid burst
  const workers = [];
  for (let i = 0; i < CONCURRENCY; i++) {
    if (i > 0) await sleep(150);
    workers.push(worker());
  }
  await Promise.all(workers);

  S.tidsDone = [...doneSet];
  saveState();
  log(`Phase 3 done — ${S.qualifying.length} qualifying (${poems} verse, ${nonPoems} non-verse)`);
}

// ── Write output ──────────────────────────────────────────────────────────────
function writeOutput() {
  const poems    = S.qualifying.filter(w => w.isPoem).length;
  const nonPoems = S.qualifying.length - poems;
  const total    = S.qualifying.length;

  const out = {
    generatedAt: new Date().toISOString(),
    totalWorks : total,
    poems,
    nonPoems,
    poemRate   : total ? `${((poems / total) * 100).toFixed(1)}%` : '0%',
    works      : S.qualifying,
  };

  const json = JSON.stringify(out);
  fs.writeFileSync(OUT, json);
  try { fs.writeFileSync(OUT_ASSETS, json); } catch (e) { log(`Warning — assets write failed: ${e.message}`); }

  log('──────────────────────────────────────────────');
  log(`COMPLETE`);
  log(`Total qualifying works : ${total}`);
  log(`  Poems (verse)        : ${poems}  (${out.poemRate})`);
  log(`  Non-poems            : ${nonPoems}  (${total ? (100 - parseFloat(out.poemRate)).toFixed(1) : 0}%)`);
  log(`Output → ${OUT}`);
  log('──────────────────────────────────────────────');
}

// ── Test mode ─────────────────────────────────────────────────────────────────
async function testMode() {
  log('=== Diagnostic test ===');
  for (const [tid, label] of [[627,'poem ~170w'], [650,'poem ~175w'], [338,'prose ~1933w'], [3790,'prose ~265w']]) {
    const html = await get(`/books/printit.php?tid=${tid}`);
    const r    = analyzeWork(html);
    log(`  tid=${tid} (${label}) → words=${r?.wordCount}  isPoem=${r?.isPoem}  type=${r?.contentType}  title="${r?.title}"`);
    await sleep(DELAY_MS);
  }
}

// ── Entry point ───────────────────────────────────────────────────────────────
async function main() {
  if (process.argv.includes('--test')) return testMode();

  // Skip entirely if the output file already exists (restart-safe)
  if (fs.existsSync(OUT) && !process.argv.includes('--force')) {
    log('Output already exists — crawl complete. Pass --force to re-run.');
    return;
  }

  const resumed = loadState();
  if (resumed) {
    log(`Resumed — ${S.authorIds.length} authors, ${S.tids.length} TIDs, ${S.qualifying.length} qualifying`);
  } else {
    log('Starting fresh crawl of ukrlib.com.ua');
  }

  if (!S.authorIds.length)                            await phase1();
  else log(`Phase 1 skipped (${S.authorIds.length} authors loaded)`);

  if (S.authorsDone.length < S.authorIds.length)      await phase2();
  else log(`Phase 2 skipped (${S.tids.length} TIDs loaded)`);

  await phase3();
  writeOutput();
}

main().catch(err => {
  log(`FATAL: ${err.message}\n${err.stack}`);
  process.exit(1);
});
