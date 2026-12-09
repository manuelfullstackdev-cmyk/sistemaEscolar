/**
 * Aula Control — RBAC: roles, permisos y mapa de autorización.
 * Run: node tests/rbac.test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const sandbox = { console, Object, Array, String, Number, JSON, Error };
sandbox.globalThis = sandbox;
const context = vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(root, 'assets/js/constants.js'), 'utf8'), context, { filename: 'constants.js' });

const AC = sandbox.AC;
// La sesión simulada lee AC.ui.role; el test lo controla directamente.
AC.ui = { role: 'Director' };

let passed = 0;
const failures = [];

function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ✓ ${name}`);
  } catch (err) {
    failures.push({ name, err });
    console.log(`  ✗ ${name}\n    ${err.message}`);
  }
}

const R = AC.ROLES;
const P = AC.PERMISOS;
const todos = Object.values(P);

console.log('\nConstantes');

test('ROLES tiene los cuatro perfiles del producto', () => {
  assert.deepEqual(Object.values(R).sort(), ['Coordinador', 'Director', 'Docente', 'Superadministrador']);
});

test('no hay permisos duplicados', () => {
  assert.equal(new Set(todos).size, todos.length);
});

test('todas las vistas declaran un permiso existente', () => {
  const vistas = Object.keys(AC.PERMISO_VISTA);
  assert.equal(vistas.length, 11);
  for (const vista of vistas) {
    assert.ok(todos.includes(AC.PERMISO_VISTA[vista]), `permiso inválido en ${vista}`);
  }
});

console.log('\nMapa de permisos');

test('cada rol tiene entrada en RolePermissions', () => {
  for (const rol of Object.values(R)) {
    assert.ok(Array.isArray(AC.RolePermissions[rol]), `falta ${rol}`);
  }
});

test('Superadministrador y Director tienen todos los permisos', () => {
  for (const rol of [R.SUPERADMIN, R.DIRECTOR]) {
    for (const permiso of todos) {
      assert.equal(AC.tienePermiso(rol, permiso), true, `${rol} debería tener ${permiso}`);
    }
  }
});

test('Docente solo captura asistencia y calificaciones', () => {
  assert.equal(AC.tienePermiso(R.DOCENTE, P.GUARDAR_ASISTENCIA), true);
  assert.equal(AC.tienePermiso(R.DOCENTE, P.EDITAR_CALIFICACIONES), true);
  assert.equal(AC.tienePermiso(R.DOCENTE, P.CREAR_ALUMNO), false);
  assert.equal(AC.tienePermiso(R.DOCENTE, P.EDITAR_CONFIGURACION), false);
});

test('Coordinador opera academia pero no finanzas, usuarios ni configuración', () => {
  assert.equal(AC.tienePermiso(R.COORDINADOR, P.EDITAR_GRUPO), true);
  assert.equal(AC.tienePermiso(R.COORDINADOR, P.VER_FINANZAS), false);
  assert.equal(AC.tienePermiso(R.COORDINADOR, P.EDITAR_USUARIOS), false);
  assert.equal(AC.tienePermiso(R.COORDINADOR, P.EDITAR_CONFIGURACION), false);
});

test('un permiso fuera del catálogo se niega', () => {
  assert.equal(AC.tienePermiso(R.SUPERADMIN, 'inventado:accion'), false);
});

test('todos los roles pueden abrir el resumen', () => {
  for (const rol of Object.values(R)) {
    AC.ui.role = rol;
    assert.equal(AC.canView('resumen'), true, `${rol} no puede ver resumen`);
  }
});

test('la navegación del Docente excluye finanzas y usuarios', () => {
  AC.ui.role = R.DOCENTE;
  assert.equal(AC.canView('finanzas'), false);
  assert.equal(AC.canView('usuarios'), false);
  assert.equal(AC.canView('calificaciones'), true);
});

test('usuarioActual refleja el selector "Vista como"', () => {
  AC.ui.role = R.COORDINADOR;
  assert.equal(AC.usuarioActual.rol, R.COORDINADOR);
  AC.ui.role = R.DIRECTOR;
  assert.equal(AC.usuarioActual.rol, R.DIRECTOR);
});

test('can() delega en tienePermiso', () => {
  AC.ui.role = R.DOCENTE;
  assert.equal(AC.can(P.EDITAR_CALIFICACIONES), true);
  assert.equal(AC.can(P.EDITAR_USUARIOS), false);
});

console.log(`\n${passed} pruebas pasaron, ${failures.length} fallaron`);
if (failures.length) {
  for (const f of failures) console.error(`\n${f.name}\n${f.err.stack}`);
  process.exit(1);
}
