// Druckt den Lebenslauf (site/cv.html) als PDF: site/cv.pdf (Englisch) und site/cv-de.pdf (Deutsch).
//
// Startet dafür einen kleinen Webserver auf site/ (cv.html lädt cv.json per fetch) und öffnet die Seite
// in Chrome über Playwright. Lokal und in der Pipeline: `npm ci` und dann `npm run cv:pdf`.
// Browser: das installierte Google Chrome (auf den GitHub-Runnern vorhanden), mit CV_BROWSER=msedge
// Edge, mit CV_BROWSER=chromium der Chromium von Playwright (vorher `npx playwright install chromium`).
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const SITE = resolve(fileURLToPath(new URL('../site/', import.meta.url)));
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };
const OUT = [
  { lang: 'en', file: 'cv.pdf', title: 'Fiona Tran – CV' },
  { lang: 'de', file: 'cv-de.pdf', title: 'Fiona Tran – Lebenslauf' }
];

const server = createServer(async (req, res) => {
  const path = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname)).replace(/^[\/]+/, '');
  const file = join(SITE, path || 'index.html');
  if (!file.startsWith(SITE + sep)) { res.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file)] || 'application/octet-stream' }).end(body);
  } catch {
    res.writeHead(404).end();
  }
});
await new Promise((ok) => server.listen(0, '127.0.0.1', ok));
const base = 'http://127.0.0.1:' + server.address().port;

const which = process.env.CV_BROWSER || 'chrome';
const browser = await chromium.launch(which === 'chromium' ? {} : { channel: which });
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => console.error('page error:', e.message));
  for (const o of OUT) {
    await page.goto(base + '/cv.html?lang=' + o.lang, { waitUntil: 'networkidle' });
    await page.waitForSelector('html[data-ready]', { timeout: 30000 });
    if (await page.getAttribute('html', 'data-ready') !== '1') throw new Error('cv.html could not render (' + o.lang + ')');
    await page.emulateMedia({ media: 'print' });
    await page.pdf({ path: join(SITE, o.file), format: 'A4', printBackground: true, preferCSSPageSize: true, tagged: true, outline: true });
    console.log('site/' + o.file);
  }
} finally {
  await browser.close();
  server.close();
}
