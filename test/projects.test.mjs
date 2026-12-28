// Prüft die Projekte so, wie Besucher sie sehen: Startseite im Browser öffnen, Karte im Rad wählen, Projektansicht lesen.
// Browser wie beim PDF-Bau: Google Chrome, mit CV_BROWSER=msedge oder CV_BROWSER=chromium ein anderer.
import { after, before, describe, test } from 'node:test';
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serveSite } from '../scripts/serve-site.mjs';

let site, browser;
before(async () => {
  site = await serveSite();
  const which = process.env.CV_BROWSER || 'chrome';
  browser = await chromium.launch(which === 'chromium' ? {} : { channel: which });
});
after(async () => {
  await browser?.close();
  site?.close();
});

async function openHome(t, { locale, viewport = { width: 1440, height: 900 } }) {
  const context = await browser.newContext({ locale, reducedMotion: 'reduce', viewport });
  t.after(() => context.close());
  context.setDefaultTimeout(5000);
  await context.route((url) => url.origin !== site.base, (route) => route.abort()); // ohne Google Fonts, damit der Test kein Netz braucht
  const page = await context.newPage();
  await page.goto(site.base + '/', { waitUntil: 'domcontentloaded' });
  return page;
}
// Titel des Projekts in der Mitte des Rads (das Label darunter öffnet es)
const centred = (page) => page.getByRole('main').getByRole('button', { name: /^Open | öffnen$/ }).last();

// Mit der Pfeiltaste zum Projekt blättern, dann öffnen; gibt die Projektansicht zurück
async function openProject(t, title, lang) {
  const page = await openHome(t, lang);
  await centred(page).waitFor();
  for (let i = 0; i < 12 && await centred(page).getAttribute('aria-label') !== lang.open(title); i++) await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: lang.open(title), exact: true }).last().click();
  return page.getByRole('dialog', { name: title });
}
const EN = { locale: 'en-US', open: (t) => 'Open ' + t };
const DE = { locale: 'de-DE', open: (t) => t + ' öffnen' };

function assertShows(text, expected) {
  for (const e of expected) assert.ok(text.includes(e), `"${e}" is missing in:\n${text}`);
}

describe('Windows Workflow Automation', { concurrency: true }, () => {
test('a visitor can open Windows Workflow Automation and read what it is and what Fiona did', async (t) => {
  const dialog = await openProject(t, 'Windows Workflow Automation', EN);
  assertShows((await dialog.innerText()).replace(/^team$/im, 'Team').replace(/\n+/g, '\n'), [
    'Windows 11 app', 'Everything runs locally', 'Livari GmbH', 'Psyprax',
    '2026', 'Team\n6 people\n', 'Perception & information extraction',
    'C#', '.NET 8', 'Windows OCR', 'UI Automation (FlaUI)', 'SQLite'
  ]);
  assert.equal(await dialog.getByText('xUnit').count(), 0, 'the test framework is not listed');
  assert.equal(await dialog.getByRole('link').count(), 0, 'no dead placeholder links');
});

test('a German visitor reads Windows Workflow Automation in German', async (t) => {
  const dialog = await openProject(t, 'Windows Workflow Automation', DE);
  assertShows((await dialog.innerText()).replace(/^team$/im, 'Team').replace(/\n+/g, '\n'), [
    'Windows-11-App', 'Alles läuft lokal', 'Livari GmbH', 'Psyprax',
    'Team\n6 Personen\n', 'Wahrnehmung & Informationsextraktion'
  ]);
});

test('without screenshots the project view shows only the cover, no empty image tiles', async (t) => {
  const dialog = await openProject(t, 'Windows Workflow Automation', EN);
  assert.equal(await dialog.getByRole('button', { name: 'View image full size' }).count(), 1);
});

test('a visitor can view the architecture diagram full size', async (t) => {
  const dialog = await openProject(t, 'Windows Workflow Automation', EN);
  await dialog.getByRole('button', { name: 'View image full size' }).click();
  const image = dialog.page().getByRole('dialog', { name: 'Image in full size' }).getByRole('img', { name: 'Windows Workflow Automation' });
  await image.waitFor();
  assert.ok(await image.evaluate((img) => img.decode().then(() => img.naturalWidth)) >= 1600, 'sharp enough to read the labels');
});
});

describe('foldie', { concurrency: true }, () => {
test('the wheel opens with foldie, the other projects follow', async (t) => {
  const page = await openHome(t, EN);
  for (const title of ['foldie', 'My portfolio', 'Bunny figure', 'Windows Workflow Automation']) {
    await page.getByRole('main').getByRole('button', { name: 'Open ' + title, exact: true }).last().waitFor();
    await page.keyboard.press('ArrowRight');
  }
});

test('a visitor reads what foldie is and gets to the app, the design and the code', async (t) => {
  const dialog = await openProject(t, 'foldie', EN);
  assertShows(await dialog.innerText(), [
    'gift boxes to a photo booth', 'a tuck flap or a snap-lock bottom', 'packing algorithm',
    '2026', 'Solo', 'Concept, UI/UX design & AI-assisted development',
    'TypeScript', 'React', 'Next.js', 'Tailwind CSS', 'SVG', 'Figma', 'Claude Code'
  ]);
  for (const [name, url] of [
    ['Open foldie', 'https://foldie.fiona-tran.com'],
    ['Design in Figma', 'https://www.figma.com/design/J5fuqFQpmXqWH9INLbTBkV/Foldie'],
    ['Source on GitHub', 'https://github.com/fionatrn/foldie']
  ]) assert.equal(await dialog.getByRole('link', { name }).getAttribute('href'), url);
});

test('a German visitor reads foldie in German', async (t) => {
  const dialog = await openProject(t, 'foldie', DE);
  assertShows(await dialog.innerText(), [
    'Geschenkboxen bis zu Fotoautomat', 'eine Einstecklasche oder ein Steckboden', 'Packalgorithmus',
    'Konzept, UI/UX-Design & KI-gestützte Entwicklung', 'foldie öffnen', 'Quellcode auf GitHub'
  ]);
});

test('a visitor can view all three foldie images full size', async (t) => {
  const dialog = await openProject(t, 'foldie', EN);
  const zoom = dialog.getByRole('button', { name: 'View image full size' });
  assert.equal(await zoom.count(), 3);
  const seen = new Set();
  for (let i = 0; i < 3; i++) {
    await zoom.nth(i).click();
    const image = dialog.page().getByRole('dialog', { name: 'Image in full size' }).getByRole('img', { name: 'foldie' });
    assert.ok(await image.evaluate((img) => img.decode().then(() => img.naturalWidth)) >= 1600);
    seen.add(await image.getAttribute('src'));
    await dialog.page().keyboard.press('Escape');
    await image.waitFor({ state: 'detached' });
  }
  assert.equal(seen.size, 3, 'three different images');
});

test('the large image is cropped the same on a big monitor as on a laptop', async (t) => {
  const shape = async (viewport) => {
    const dialog = await openProject(t, 'foldie', { ...EN, viewport });
    const box = await dialog.getByRole('button', { name: 'View image full size' }).first().boundingBox();
    return box.width / box.height;
  };
  const [laptop, monitor] = await Promise.all([shape({ width: 1440, height: 900 }), shape({ width: 1920, height: 1080 })]);
  assert.ok(Math.abs(monitor - laptop) < 0.1, `laptop ${laptop.toFixed(2)}, monitor ${monitor.toFixed(2)}`);
});
});
