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

// Karte im Rad anklicken (rückt in die Mitte), dann öffnen; gibt die Projektansicht zurück
async function openProject(t, title, { locale, show, open }) {
  const context = await browser.newContext({ locale, reducedMotion: 'reduce', viewport: { width: 1440, height: 900 } });
  t.after(() => context.close());
  context.setDefaultTimeout(5000);
  await context.route((url) => url.origin !== site.base, (route) => route.abort()); // ohne Google Fonts, damit der Test kein Netz braucht
  const page = await context.newPage();
  await page.goto(site.base + '/', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: show(title), exact: true }).click();
  await page.getByRole('button', { name: open(title), exact: true }).last().click();
  return page.getByRole('dialog', { name: title });
}
const EN = { locale: 'en-US', show: (t) => 'Show ' + t, open: (t) => 'Open ' + t };
const DE = { locale: 'de-DE', show: (t) => t + ' zeigen', open: (t) => t + ' öffnen' };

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
