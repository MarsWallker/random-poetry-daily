'use strict';
const https = require('https');

const BASE_OPTS = {
  secureOptions: require('crypto').constants.SSL_OP_LEGACY_SERVER_CONNECT,
  rejectUnauthorized: false,
};

function fetch627(tid) {
  return new Promise((resolve, reject) => {
    https.get(`https://www.ukrlib.com.ua/books/printit.php?tid=${tid}`, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:120.0)',
        'Accept': 'text/html',
        'Accept-Encoding': 'identity',
      },
      ...BASE_OPTS,
    }, (res) => {
      const chunks = [];
      res.on('data', c => chunks.push(c));
      res.on('end', () => {
        const buf = Buffer.concat(chunks);
        // This site always uses windows-1251
        let html;
        try { html = new TextDecoder('windows-1251').decode(buf); }
        catch { html = buf.toString('utf-8'); }
        resolve(html);
      });
    }).on('error', reject);
  });
}

function analyze(html, tid) {
  const ctMatch = html.match(/<meta[^>]*name="ukrlib:content-type"[^>]*content="([^"]+)"/i)
                || html.match(/<meta[^>]*content="([^"]+)"[^>]*name="ukrlib:content-type"/i);
  const contentType = ctMatch ? ctMatch[1] : 'NOT FOUND';

  // og:title: "WorkTitle — AuthorName, ..."
  const ogTitle = html.match(/<meta[^>]*property="og:title"[^>]*content="([^"]+)"/i);
  const ogTitleVal = ogTitle ? ogTitle[1] : '';
  const titleParts = ogTitleVal.split(/\s+[–—]\s+/);
  const title  = titleParts[0] || '';
  const author = titleParts[1] ? titleParts[1].split(',')[0].trim() : '';

  // Extract <article id="content"> ... </article>
  const articleStart = html.indexOf('<article');
  const articleEnd   = html.indexOf('</article>', articleStart);
  const article = articleStart > -1 ? html.slice(articleStart, articleEnd) : '';

  const plain = article
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z#\d]+;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Words must start with a letter (avoid counting lone apostrophes)
  const words = (plain.match(/[а-яёіїєґА-ЯЁІЇЄҐa-zA-Z][а-яёіїєґА-ЯЁІЇЄҐa-zA-Zʼ'\-]*/g) || []).length;

  console.log(`\ntid=${tid}:`);
  console.log(`  title         = "${title}"`);
  console.log(`  author        = "${author}"`);
  console.log(`  content-type  = "${contentType}"`);
  console.log(`  article words = ${words}`);
  console.log(`  snippet       = "${plain.slice(0, 200)}"`);
}

async function main() {
  for (const tid of [627, 650, 338, 3790]) {
    try {
      const html = await fetch627(tid);
      analyze(html, tid);
    } catch(e) { console.log(`tid=${tid}: ERROR ${e.message}`); }
    await new Promise(r => setTimeout(r, 400));
  }
}
main();
