#!/usr/bin/env node
/* Auditoría de arquitectura de Aula Control.
 *
 * Complementa a design_fidelity_check con lo que este refactor dejó al
 * descubierto: que las reglas de la casa no se rompan en silencio.
 *
 * Uso: node scripts/architecture-check.mjs   (o npm run arch)
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TS_DIR = path.join(ROOT, 'src', 'ts');
const VIEWS_DIR = path.join(ROOT, 'src', 'views');

const findings = [];
function fail(check, file, message, line) {
  findings.push({ check, file, line, message });
}

function walk(dir, ext) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walk(full, ext));
    else if (entry.name.endsWith(ext)) out.push(full);
  }
  return out;
}

const tsFiles = walk(TS_DIR, '.ts').filter((f) => !f.endsWith('.d.ts'));
const rel = (f) => path.relative(ROOT, f).split(path.sep).join('/');

/* 1. Cero concatenación de HTML con + ------------------------------------- */
for (const file of tsFiles) {
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    const code = line.replace(/\/\/.*$/, '');
    if (/\+\s*['"`]\s*</.test(code) || /['"]\s*<[^'"]*['"]\s*\+/.test(code)) {
      fail('no-html-concat', rel(file), `concatenación de HTML con +: ${line.trim().slice(0, 90)}`, i + 1);
    }
  });
}

/* 2. Plantillas: toda referencia existe y ninguna plantilla queda huérfana -- */
const templateFiles = walk(VIEWS_DIR, '.html').map((f) =>
  path.relative(VIEWS_DIR, f).split(path.sep).join('/').replace(/\.html$/, '')
);
const used = new Set();
const tplCall = /tpl\(\s*['"]([^'"]+)['"]/g;
for (const file of tsFiles) {
  const text = fs.readFileSync(file, 'utf8');
  let m;
  while ((m = tplCall.exec(text))) used.add(m[1]);
}
for (const name of used) {
  if (!templateFiles.includes(name)) fail('templates', 'src/ts', `tpl('${name}') no tiene archivo en src/views`);
}
for (const name of templateFiles) {
  if (!used.has(name)) fail('templates', `src/views/${name}.html`, 'plantilla sin uso (huérfana)');
}

/* 3. RBAC: roles por constante, nunca por string en comparaciones ---------- */
const roleLiteral = /(?:rol|role)\s*===\s*'(Superadministrador|Director|Coordinador|Docente)'/;
for (const file of tsFiles) {
  if (path.basename(file) === 'constants.ts') continue;
  const lines = fs.readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, i) => {
    if (roleLiteral.test(line)) fail('rbac', rel(file), `compara el rol con string: ${line.trim().slice(0, 90)}`, i + 1);
  });
}

/* 4. Rutas citadas en la documentación existen ---------------------------- */
// El CHANGELOG es histórico: puede citar rutas que ya no existen (p. ej. un
// archivo renombrado). Solo se valida la documentación vigente.
const docFiles = [path.join(ROOT, 'README.md'), path.join(ROOT, 'AGENTS.md'), ...walk(path.join(ROOT, 'docs'), '.md')];
const pathRef = /(?:^|[\s(`])((?:src\/(?:ts|views)|docs|tests|scripts|build)\/[\w./-]+\.(?:ts|md|mjs|html))/g;
for (const doc of docFiles) {
  const lines = fs.readFileSync(doc, 'utf8').split('\n');
  lines.forEach((line, i) => {
    let m;
    while ((m = pathRef.exec(line))) {
      const target = m[1];
      if (target.includes('<') || target.includes('*')) continue;
      if (!fs.existsSync(path.join(ROOT, target))) fail('docs-paths', rel(doc), `ruta inexistente: ${target}`, i + 1);
    }
    pathRef.lastIndex = 0;
  });
}

/* 4b. Archivos comunitarios que GitHub usa para las pestañas Security y Accessibility */
const hasFile = (routes) => routes.some((r) => fs.existsSync(path.join(ROOT, r)));
const securityPolicy = hasFile(['SECURITY.md', '.github/SECURITY.md']);
const accessibility = hasFile(['ACCESSIBILITY.md', '.github/ACCESSIBILITY.md', 'docs/ACCESSIBILITY.md', 'docs/accessibility.md']);
const readmePath = path.join(ROOT, 'README.md');
const readmeText = fs.existsSync(readmePath) ? fs.readFileSync(readmePath, 'utf8') : '';
if (!securityPolicy) fail('community-docs', 'SECURITY.md', 'falta la política de seguridad (GitHub no mostrará la pestaña Security policy)');
if (!accessibility) fail('community-docs', 'docs/accessibility.md', 'falta el documento de accesibilidad (GitHub no mostrará la pestaña Accessibility)');
if (securityPolicy && !/SECURITY\.md/.test(readmeText)) fail('community-docs', 'README.md', 'no enlaza SECURITY.md');
if (accessibility && !/accessibility\.md/i.test(readmeText)) fail('community-docs', 'README.md', 'no enlaza el documento de accesibilidad');

/* 5. Versión sincronizada: package.json == APP_VERSION == CHANGELOG ------- */
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const types = fs.readFileSync(path.join(TS_DIR, 'types.ts'), 'utf8');
const appVersion = (types.match(/APP_VERSION\s*=\s*'([^']+)'/) || [])[1];
const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
const changelogVersion = (changelog.match(/^##\s*\[([^\]]+)\]/m) || [])[1];
if (appVersion !== pkg.version) fail('version', 'src/ts/types.ts', `APP_VERSION ${appVersion} != package.json ${pkg.version}`);
if (changelogVersion !== pkg.version) fail('version', 'CHANGELOG.md', `última versión ${changelogVersion} != package.json ${pkg.version}`);

/* Reporte ----------------------------------------------------------------- */
const byCheck = findings.reduce((acc, f) => {
  acc[f.check] = (acc[f.check] || 0) + 1;
  return acc;
}, {});

const checks = ['no-html-concat', 'templates', 'rbac', 'docs-paths', 'community-docs', 'version'];
const labels = {
  'no-html-concat': 'Sin concatenación de HTML',
  templates: 'Plantillas referenciadas y sin huérfanas',
  rbac: 'Roles por constante (RBAC)',
  'docs-paths': 'Rutas de la documentación existen',
  'community-docs': 'Archivos comunitarios (SECURITY / ACCESSIBILITY)',
  version: 'Versión sincronizada'
};

console.log('\nAuditoría de arquitectura');
for (const check of checks) {
  const n = byCheck[check] || 0;
  console.log(`  ${n === 0 ? '✓' : '✗'} ${labels[check]}${n ? ` (${n})` : ''}`);
}
if (findings.length) {
  console.log('');
  for (const f of findings) console.log(`  ${f.file}${f.line ? `:${f.line}` : ''} — [${f.check}] ${f.message}`);
  console.log(`\n${findings.length} hallazgo(s)`);
  process.exit(1);
}
console.log(`\n${templateFiles.length} plantillas, ${tsFiles.length} archivos TS, 0 hallazgos`);
