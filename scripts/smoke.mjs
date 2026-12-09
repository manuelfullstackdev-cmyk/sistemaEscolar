/**
 * Aula Control — browser smoke test + screenshots.
 * Usage: node scripts/smoke.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let puppeteer;
try {
  puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core');
} catch (err) {
  puppeteer = require('../../dashboardRetro/node_modules/puppeteer-core');
}

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const shots = path.join(root, 'shots');
fs.mkdirSync(shots, { recursive: true });

const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const url = pathToFileURL(path.join(root, 'index.html')).href;
const errors = [];
const consoleErrors = [];
const results = {};

const browser = await puppeteer.launch({
  executablePath: chrome,
  headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-gpu', '--hide-scrollbars']
});
const page = await browser.newPage();
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
await page.goto(url, { waitUntil: 'load', timeout: 45000 });
await page.waitForSelector('.ac-page-title', { timeout: 20000 });
await new Promise((r) => setTimeout(r, 600));

results.storage = await page.evaluate(() => {
  try { return { ok: true, keys: localStorage.length, value: localStorage.getItem('aula-control.v2') ? 'present' : 'missing' }; }
  catch (e) { return { ok: false, error: String(e) }; }
});
results.centralTitle = await page.$eval('.ac-page-title', (el) => el.textContent.trim());
results.kpis = await page.$$eval('.ac-kpi', (els) => els.map((e) => e.textContent.trim().slice(0, 80)));
await page.screenshot({ path: path.join(shots, '01-central-1440.png'), fullPage: true });

async function go(hash, waitText) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await new Promise((r) => setTimeout(r, 700));
  if (waitText) {
    await page.waitForFunction((t) => (document.querySelector('.ac-page-title') || {}).textContent.includes(t), { timeout: 15000 }, waitText);
  }
  return page.evaluate(() => ({
    title: (document.querySelector('.ac-page-title') || {}).textContent.trim(),
    h1: document.querySelectorAll('h1').length,
    cards: document.querySelectorAll('.card').length,
    width: document.documentElement.scrollWidth,
    viewport: window.innerWidth
  }));
}

results.schoolDashboard = await go('#/escuela/ESC-01/resumen', 'Colegio Alfa');
await page.screenshot({ path: path.join(shots, '02-escuela-resumen-1440.png'), fullPage: true });

const views = ['alumnos', 'profesores', 'materias', 'grupos', 'asistencia', 'calificaciones', 'finanzas', 'comunicados', 'usuarios', 'configuracion'];
results.views = {};
for (const v of views) {
  const info = await go('#/escuela/ESC-01/' + v);
  results.views[v] = info;
  await page.screenshot({ path: path.join(shots, '03-' + v + '-1440.png'), fullPage: true });
}

await go('#/escuela/ESC-01/alumnos', 'Padrón');
await page.click('tr[data-alumno]');
await page.waitForSelector('.offcanvas.show', { timeout: 10000 });
await new Promise((r) => setTimeout(r, 500));
results.drawer = await page.evaluate(() => {
  const d = document.querySelector('.ac-drawer');
  return {
    title: d ? (d.querySelector('.offcanvas-title') || {}).textContent : null,
    width: d ? Math.round(d.getBoundingClientRect().width) : null,
    backdrop: document.querySelectorAll('.offcanvas-backdrop').length,
    tabs: Array.from(document.querySelectorAll('.ac-drawer .nav-link')).map((t) => t.textContent.trim()),
    body: (document.querySelector('.ac-drawer-content') || {}).textContent.slice(0, 160)
  };
});
await page.screenshot({ path: path.join(shots, '04-expediente-1440.png'), fullPage: false });
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 600));

await go('#/central/escuelas', 'Escuelas');
await page.screenshot({ path: path.join(shots, '05-escuelas-1440.png'), fullPage: true });
await go('#/central/nueva', 'nueva escuela');
await page.screenshot({ path: path.join(shots, '06-alta-1440.png'), fullPage: true });

await go('#/alta', 'Tu escuela');
results.altaPublica = await page.evaluate(() => ({
  title: (document.querySelector('.ac-page-title') || {}).textContent.trim(),
  form: !!document.querySelector('#alta-form'),
  width: document.documentElement.scrollWidth,
  viewport: window.innerWidth
}));
await page.screenshot({ path: path.join(shots, '10-alta-publica-1440.png'), fullPage: true });

await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 1 });
await go('#/central', 'control escolar');
await new Promise((r) => setTimeout(r, 500));
results.mobileCentral = await page.evaluate(() => ({
  width: document.documentElement.scrollWidth,
  viewport: window.innerWidth,
  overflow: document.documentElement.scrollWidth > window.innerWidth + 1
}));
await page.screenshot({ path: path.join(shots, '07-central-390.png'), fullPage: true });

await go('#/escuela/ESC-01/alumnos', 'Padrón');
results.mobileAlumnos = await page.evaluate(() => ({
  width: document.documentElement.scrollWidth,
  viewport: window.innerWidth,
  overflow: document.documentElement.scrollWidth > window.innerWidth + 1
}));
await page.screenshot({ path: path.join(shots, '08-alumnos-390.png'), fullPage: true });

await page.setViewport({ width: 768, height: 1024, deviceScaleFactor: 1 });
await go('#/escuela/ESC-01/resumen', 'Colegio Alfa');
results.tablet = await page.evaluate(() => ({ width: document.documentElement.scrollWidth, viewport: window.innerWidth }));
await page.screenshot({ path: path.join(shots, '09-resumen-768.png'), fullPage: true });

results.errors = errors;
results.consoleErrors = consoleErrors;
fs.writeFileSync(path.join(shots, 'smoke.json'), JSON.stringify(results, null, 2));
console.log(JSON.stringify(results, null, 2));
await browser.close();
