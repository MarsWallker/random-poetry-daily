#!/usr/bin/env node
'use strict';

const https = require('https');
const http  = require('http');
const fs    = require('fs');
const path  = require('path');

const BASE     = 'https://www.ukrlib.com.ua';
const DELAY_MS = 320;
const DIR      = __dirname;

const RESUME_FILE = path.join(DIR, 'author_years_resume.json');
const OUT         = path.join(DIR, 'author_years.json');
const OUT_ASSETS  = path.join(DIR, '..', 'app', 'src', 'main', 'assets', 'author_years.json');

const TLS_OPTS = {
  secureOptions: require('crypto').constants.SSL_OP_LEGACY_SERVER_CONNECT,
  rejectUnauthorized: false,
};

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function fetchRaw(urlPath) {
  return new Promise((resolve, reject) => {
    const url = urlPath.startsWith('http') ? urlPath : BASE + urlPath;
    const lib = url.startsWith('https') ? https : http;
    const req = lib.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0) Gecko/20100101 Firefox/120.0',
        'Accept': 'text/html,application/xhtml+xml',
        'Accept-Language': 'uk-UA,uk;q=0.9',
        'Accept-Encoding': 'identity',
      },
      ...TLS_OPTS,
    }, (res) => {
      if ([301,302,303].includes(res.statusCode) && res.headers.location) {
        req.destroy(); return fetchRaw(res.headers.location).then(resolve, reject);
      }
      if (res.statusCode !== 200) { res.resume(); return resolve(null); }
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        const preview = buf.slice(0, 500).toString('latin1');
        const enc = /charset=utf-?8/i.test(preview) ? 'utf-8' : 'windows-1251';
        try { resolve(new TextDecoder(enc).decode(buf)); }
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
    catch (e) { if (i < retries - 1) await sleep(1500 * (i+1)); else return null; }
  }
  return null;
}

function extractYears(html) {
  if (!html) return { born: null, died: null };

  // 1. Standard: (1814 — 1861)
  let m = html.match(/\((\d{4})\s*[–—\-]+\s*(\d{4})\)/);
  if (m) return { born: +m[1], died: +m[2] };

  // 2. Full date range: (19 березня 1895 — 24 липня 1964) or (19.03.1895 — 24.07.1964)
  m = html.match(/\([^)]*?(\d{4})\s*[–—\-]+\s*[^)]*?(\d{4})\s*р?\.\s*\)/);
  if (m && +m[1] > 1300 && +m[2] > 1300) return { born: +m[1], died: +m[2] };

  // 3. DD.MM.YYYY format with separator: 6.1.1938 — 4.9.1985
  m = html.match(/\d{1,2}\.\d{1,2}\.(\d{4})\s*[–—\-]+\s*\d{1,2}\.\d{1,2}\.(\d{4})/);
  if (m) return { born: +m[1], died: +m[2] };

  // 4. Living author: (Нар. 1930 р.) or (нар. 1930)
  m = html.match(/\(\s*[Нн]ар\.?\s*(\d{4})/);
  if (m) return { born: +m[1], died: null };

  // 5. Just year with day.month: 1920 (19.12) → born 1920
  m = html.match(/народив[^\d]{0,30}(\d{4})/i);
  if (m) return { born: +m[1], died: null };

  // 6. Standalone year at start of bio (after name line): \n(\d{4}) —
  m = html.match(/\n\s*\((\d{4})\s*[–—\-]+\s*(\d{4})\)/);
  if (m) return { born: +m[1], died: +m[2] };

  // 7. Any year from YYYY-YYYY pattern in first 500 chars
  const head = html.slice(0, 500);
  m = head.match(/(\d{4})\s*[–—]\s*(\d{4})/);
  if (m && +m[1] > 1600 && +m[2] > +m[1] && (+m[2] - +m[1]) >= 25) {
    return { born: +m[1], died: +m[2] };
  }

  return { born: null, died: null };
}

function isPlausible(born, died) {
  if (!born || born < 1300 || born > 2010) return false;
  if (died !== null && (died <= born || (died - born) < 25)) return false;
  return true;
}

async function main() {
  const resume = JSON.parse(fs.readFileSync(RESUME_FILE, 'utf-8'));

  // Find all authors with a name but no years
  const needsRetry = Object.values(resume).filter(e => e.name && !e.born);
  console.log(`Authors with name but no years: ${needsRetry.length}`);

  let fixed = 0;
  for (let i = 0; i < needsRetry.length; i++) {
    const entry = needsRetry[i];
    const bioHtml = await get(`/bio/author.php?id=${entry.id}`);
    const { born, died } = extractYears(bioHtml || '');
    if (born) {
      resume[entry.id].born = born;
      resume[entry.id].died = died;
      fixed++;
      console.log(`  Fixed: ${entry.name} (${born}–${died})`);
    }
    if ((i + 1) % 20 === 0) console.log(`  ${i+1}/${needsRetry.length} checked, ${fixed} fixed`);
    await sleep(DELAY_MS);
  }

  console.log(`\nFixed ${fixed} authors.`);
  fs.writeFileSync(RESUME_FILE, JSON.stringify(resume));

  // Rebuild clean output
  const result = {};
  for (const entry of Object.values(resume)) {
    if (entry.name && isPlausible(entry.born, entry.died)) {
      result[entry.name] = { born: entry.born, died: entry.died };
    }
  }

  const json = JSON.stringify(result);
  fs.writeFileSync(OUT, json);
  fs.writeFileSync(OUT_ASSETS, json);
  console.log(`Written ${Object.keys(result).length} authors to assets.`);
}

main().catch(e => { console.error('Fatal:', e.stack); process.exit(1); });
