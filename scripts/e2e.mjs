/**
 * E2E de flujos críticos: alta de alumno, asistencia, pago y alta de escuela.
 * Uso: node scripts/e2e.mjs
 */
import path from 'node:path';
import { pathToFileURL, fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let puppeteer;
try { puppeteer = require(process.env.PUPPETEER_MODULE || 'puppeteer-core'); } catch { puppeteer = require('../../dashboardRetro/node_modules/puppeteer-core'); }
const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');
const url = pathToFileURL(path.join(root, 'index.html')).href;
const chrome = process.env.CHROME_PATH || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';

const browser = await puppeteer.launch({ executablePath: chrome, headless: true, args: ['--no-sandbox', '--allow-file-access-from-files', '--disable-gpu'] });
const page = await browser.newPage();
const errors = [];
const consoleErrors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text()); });
await page.setViewport({ width: 1440, height: 1000 });
await page.goto(url, { waitUntil: 'load' });
await page.waitForSelector('.ac-page-title');
await page.evaluate(() => localStorage.removeItem('aula-control.v2'));
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.ac-page-title');

const result = {};
async function setValue(selector, value) {
  await page.$eval(selector, (el, v) => {
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }, value);
}
async function waitToast() {
  await page.waitForSelector('.ac-toast.show', { timeout: 8000 }).catch(() => {});
  await new Promise((r) => setTimeout(r, 500));
}
async function submitModal() {
  await page.waitForSelector('.modal.show button[form="ac-form"]', { visible: true, timeout: 8000 });
  await page.click('.modal.show button[form="ac-form"]');
  await new Promise((r) => setTimeout(r, 900));
}
async function noModalError() {
  return page.evaluate(() => {
    const err = document.querySelector('.modal .alert-danger:not(.d-none)');
    return err ? err.textContent.trim() : null;
  });
}

/* 1. Alta de alumno */
await page.evaluate(() => { location.hash = '#/escuela/ESC-01/alumnos'; });
await page.waitForSelector('#al-new');
const beforeStudents = await page.evaluate(() => AC.Store.state.alumnos.length);
await page.click('#al-new');
await page.waitForSelector('.modal.show', { visible: true, timeout: 8000 });
await page.waitForSelector('#ac-form');
await setValue('[name="nombres"]', 'Prueba');
await setValue('[name="apellidos"]', 'E2E Automatizada');
await setValue('[name="fechaNacimiento"]', '2019-05-10');
await setValue('[name="tutorNombre"]', 'Tutor de Prueba');
await setValue('[name="tutorTelefono"]', '55 1234 5678');
await setValue('[name="tutorEmail"]', 'tutor@ejemplo.mx');
await submitModal();
const alumnoError = await noModalError();
const afterStudents = await page.evaluate(() => AC.Store.state.alumnos.length);
const drawerName = await page.evaluate(() => {
  const d = document.querySelector('.ac-drawer');
  return d ? d.textContent.includes('Prueba E2E Automatizada') : false;
});
result.altaAlumno = { beforeStudents, afterStudents, drawerName, error: alumnoError };
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 400));
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.ac-page-title');

/* 2. Guardar pase de lista */
await page.evaluate(() => {
  window.scrollTo(0, 0);
  location.hash = '#/escuela/ESC-01/asistencia';
});
await page.waitForSelector('#att-save');
await page.evaluate(() => window.scrollTo(0, 0));
const groupId = await page.evaluate(() => AC.Store.grupo(document.querySelector('#att-group').value).id);
const today = await page.evaluate(() => document.querySelector('#att-date').value);
await page.click('#att-save');
await waitToast();
result.asistencia = await page.evaluate(({ groupId, today }) => ({
  records: AC.Store.asistenciaGrupoFecha(groupId, today).length,
  students: AC.Store.alumnosDeGrupo(groupId).length
}), { groupId, today });
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.ac-page-title');

/* 3. Registrar pago desde el expediente */
await page.evaluate(() => { location.hash = '#/escuela/ESC-01/alumnos'; });
await page.waitForSelector('tr[data-alumno]');
await page.click('tr[data-alumno]');
await page.waitForSelector('.ac-drawer');
await page.evaluate(() => {
  const tabs = Array.from(document.querySelectorAll('.ac-drawer [data-tab]'));
  const fin = tabs.find((t) => t.dataset.tab === 'finanzas');
  if (fin) fin.click();
});
await new Promise((r) => setTimeout(r, 500));
const payButton = await page.$('.ac-drawer [data-pay]');
let pagoResult = { skipped: true };
if (payButton) {
  await payButton.click();
  await page.waitForSelector('.modal.show', { visible: true, timeout: 8000 });
  await submitModal();
  pagoResult = await page.evaluate(() => {
    const paid = AC.Store.state.pagos.filter((p) => p.estatus === 'Pagado').length;
    return { paid, error: (document.querySelector('.modal .alert-danger:not(.d-none)') || {}).textContent || null };
  });
}
result.pago = pagoResult;
await page.keyboard.press('Escape');
await new Promise((r) => setTimeout(r, 400));
await page.reload({ waitUntil: 'load' });
await page.waitForSelector('.ac-page-title');

/* 4. Alta de escuela desde el centro de control */
await page.evaluate(() => { location.hash = '#/central/nueva'; });
await page.waitForSelector('#alta-form');
const beforeSchools = await page.evaluate(() => AC.Store.state.escuelas.length);
await setValue('[name="nombre"]', 'Escuela E2E');
await setValue('[name="cct"]', '09E2E12345');
await page.click('[name="niveles"][value="Preescolar"]');
await setValue('[name="direccion"]', 'Calle Prueba 123');
await setValue('[name="ciudad"]', 'Puebla');
await setValue('[name="cp"]', '72000');
await setValue('[name="telefono"]', '22 1234 5678');
await setValue('[name="email"]', 'contacto@e2e.mx');
await setValue('[name="director"]', 'Directora E2E');
await page.click('[name="acepta"]');
await page.click('#alta-form button[type="submit"]');
await new Promise((r) => setTimeout(r, 1200));
const afterSchools = await page.evaluate(() => AC.Store.state.escuelas.length);
const altaText = await page.evaluate(() => (document.querySelector('#alta-card') || {}).textContent.slice(0, 300));
const altaError = await page.evaluate(() => {
  const e = document.querySelector('#alta-error');
  return e && !e.classList.contains('d-none') ? e.textContent.trim() : null;
});
result.altaEscuela = {
  beforeSchools, afterSchools,
  text: altaText.replace(/\s+/g, ' ').trim(),
  error: altaError,
  ok: !altaError && afterSchools === beforeSchools + 1
};
await page.screenshot({ path: path.join(root, 'shots', '12-e2e-alta-escuela.png'), fullPage: false });

result.errors = errors;
result.consoleErrors = consoleErrors;
console.log(JSON.stringify(result, null, 2));
await browser.close();
