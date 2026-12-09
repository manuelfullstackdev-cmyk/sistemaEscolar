#!/usr/bin/env node
/* Inlinea las plantillas .html de src/views (y subcarpetas) en assets/js/templates.js.
 *
 * Sin bundler y sin dependencias: la salida es un script clásico que define
 * AC.Templates, de modo que index.html sigue abriendo con doble clic.
 *
 * Uso: node build/templates.mjs [--check]
 *   --check  valida las plantillas y no escribe nada (para CI).
 */

import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VIEWS_DIR = join(ROOT, 'src', 'views');
const OUT_FILE = join(ROOT, 'assets', 'js', 'templates.js');
const CHECK_ONLY = process.argv.includes('--check');

/** Valida el balance de {{#if}}/{{#each}} y que no queden etiquetas abiertas. */
function validate(name, source) {
  const stack = [];
  let i = 0;
  while (i < source.length) {
    const open = source.indexOf('{{', i);
    if (open === -1) break;
    i = open + 2;

    if (source.charAt(i) === '{') {
      const close = source.indexOf('}}}', i + 1);
      if (close === -1) throw new Error(`${name}: "{{{" sin cerrar (offset ${open})`);
      i = close + 3;
      continue;
    }

    const close = source.indexOf('}}', i);
    if (close === -1) throw new Error(`${name}: "{{" sin cerrar (offset ${open})`);
    const tag = source.slice(i, close).trim();
    i = close + 2;

    if (tag.startsWith('#')) {
      const m = /^#(if|each)\s+\S/.exec(tag);
      if (!m) throw new Error(`${name}: bloque no reconocido "${tag}"`);
      stack.push(m[1]);
    } else if (tag === 'else' || tag === '/if' || tag === '/each') {
      if (tag === 'else') {
        if (!stack.length) throw new Error(`${name}: "{{else}}" fuera de bloque`);
        continue;
      }
      const expected = stack.pop();
      if (expected !== tag.slice(1)) {
        throw new Error(`${name}: cierre "${tag}" no coincide con "{{#${expected || '?'}}}"`);
      }
    }
  }
  if (stack.length) throw new Error(`${name}: bloque "{{#${stack[stack.length - 1]}}}" sin cerrar`);
}

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else if (entry.endsWith('.html')) files.push(full);
  }
  return files;
}

const files = walk(VIEWS_DIR).sort();
if (!files.length) {
  console.error(`No hay plantillas en ${relative(ROOT, VIEWS_DIR)}`);
  process.exit(1);
}

const templates = {};
let totalBytes = 0;

for (const file of files) {
  const key = relative(VIEWS_DIR, file).split(sep).join('/').replace(/\.html$/, '');
  const source = readFileSync(file, 'utf8');
  try {
    validate(key, source);
  } catch (err) {
    console.error(`✗ ${err.message}`);
    process.exit(1);
  }
  templates[key] = source;
  totalBytes += Buffer.byteLength(source);
}

const entries = Object.keys(templates)
  .sort()
  .map((key) => `    ${JSON.stringify(key)}: ${JSON.stringify(templates[key])}`)
  .join(',\n');

const banner = '/* AUTO-GENERADO por build/templates.mjs desde src/views — no editar a mano. */';

const output = `${banner}
var AC;
(function (AC) {
    AC.Templates = {
${entries}
    };
})(AC || (AC = {}));
`;

if (!CHECK_ONLY) writeFileSync(OUT_FILE, output, 'utf8');

console.log(
  `${CHECK_ONLY ? '✓ válidas' : '✓ escrito assets/js/templates.js'} — ` +
    `${files.length} plantillas, ${totalBytes} B de HTML, ${Buffer.byteLength(output)} B de salida`
);
