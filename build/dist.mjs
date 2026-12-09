#!/usr/bin/env node
/* Empaqueta la app lista para entregar: dist/ con HTML, CSS, JS y licencias.
 *
 * No transforma nada: copia lo que ya generó `npm run build`. Las rutas de
 * index.html son relativas, así que dist/index.html abre con doble clic.
 */

import { rmSync, mkdirSync, cpSync, copyFileSync, statSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const OUT = join(ROOT, 'dist');

const required = ['index.html', 'assets/css/theme.css', 'assets/js/app.js', 'assets/js/templates.js', 'assets/js/template.js'];
for (const file of required) {
  try {
    statSync(join(ROOT, file));
  } catch {
    console.error(`✗ Falta ${file}. Ejecuta "npm run build" antes de empaquetar.`);
    process.exit(1);
  }
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });

copyFileSync(join(ROOT, 'index.html'), join(OUT, 'index.html'));
cpSync(join(ROOT, 'assets'), join(OUT, 'assets'), { recursive: true });
for (const doc of ['LICENSE', 'THIRD-PARTY-NOTICES.md']) {
  try {
    copyFileSync(join(ROOT, doc), join(OUT, doc));
  } catch {
    /* opcional */
  }
}

function bytes(dir) {
  return readdirSync(dir, { withFileTypes: true }).reduce((total, entry) => {
    const full = join(dir, entry.name);
    return total + (entry.isDirectory() ? bytes(full) : statSync(full).size);
  }, 0);
}

const size = bytes(OUT);
console.log(`✓ dist/ listo — ${(size / 1024).toFixed(0)} KB (abre dist/index.html)`);
