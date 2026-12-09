/**
 * Aula Control — data layer tests (no browser required).
 * Run: node tests/store.test.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

function createStorage() {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => { map.set(k, String(v)); },
    removeItem: (k) => { map.delete(k); },
    clear: () => map.clear(),
    get length() { return map.size; }
  };
}

const storage = createStorage();
const sandbox = {
  window: {},
  localStorage: storage,
  console,
  Date,
  Math,
  JSON,
  Intl,
  String,
  Number,
  Array,
  Object,
  Promise,
  Set,
  Blob: class Blob {},
  URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
  document: { getElementById: () => null, createElement: () => ({ style: {}, addEventListener() {}, appendChild() {}, remove() {} }) }
};
sandbox.globalThis = sandbox;
sandbox.window.localStorage = storage;
vm.createContext(sandbox);

for (const file of ['assets/js/types.js', 'assets/js/seed.js', 'assets/js/store.js']) {
  vm.runInContext(fs.readFileSync(path.join(root, file), 'utf8'), sandbox, { filename: file });
}

const AC = sandbox.AC;
let passed = 0;
function test(name, fn) {
  try {
    fn();
    passed += 1;
    console.log(`  ok  ${name}`);
  } catch (err) {
    console.error(`  FAIL ${name}`);
    console.error(err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

const seedA = AC.createSeedData();
const seedB = AC.createSeedData();

test('el seed es determinista', () => {
  assert.equal(JSON.stringify(seedA), JSON.stringify(seedB));
});

test('estructura base: 4 escuelas, 234 alumnos y colecciones de apoyo', () => {
  assert.equal(seedA.version, 2);
  assert.equal(seedA.escuelas.length, 4);
  assert.equal(seedA.alumnos.length, 234);
  assert.ok(seedA.profesores.length >= 10);
  assert.ok(seedA.grupos.length >= 10);
  assert.ok(seedA.materias.length >= 20);
  assert.ok(seedA.pagos.length > 100);
  assert.ok(seedA.calificaciones.length > 500);
  assert.ok(seedA.asistencia.length >= 400);
});

test('IDs unicos por coleccion', () => {
  const collections = ['escuelas', 'alumnos', 'tutores', 'profesores', 'materias', 'grupos',
    'inscripciones', 'pagos', 'asistencia', 'calificaciones', 'comunicados', 'usuarios', 'actividad'];
  for (const key of collections) {
    const ids = seedA[key].map((x) => x.id);
    assert.equal(new Set(ids).size, ids.length, `IDs duplicados en ${key}`);
  }
});

test('integridad referencial de alumnos, tutores y grupos', () => {
  const schoolIds = new Set(seedA.escuelas.map((e) => e.id));
  const groups = new Map(seedA.grupos.map((g) => [g.id, g]));
  const tutors = new Map(seedA.tutores.map((t) => [t.id, t]));
  const matriculas = new Set();
  for (const a of seedA.alumnos) {
    assert.ok(schoolIds.has(a.escuelaId), `escuela invalida en ${a.id}`);
    const g = groups.get(a.grupoId);
    assert.ok(g, `grupo invalido en ${a.id}`);
    assert.equal(g.escuelaId, a.escuelaId, `grupo de otra escuela en ${a.id}`);
    assert.equal(g.nivel, a.nivel, `nivel inconsistente en ${a.id}`);
    const t = tutors.get(a.tutorId);
    assert.ok(t, `tutor invalido en ${a.id}`);
    assert.equal(t.escuelaId, a.escuelaId, `tutor de otra escuela en ${a.id}`);
    assert.ok(a.nombreCompleto && a.curp && a.fechaNacimiento && a.tipoSangre, `datos incompletos en ${a.id}`);
    assert.ok(!matriculas.has(a.matricula), `matricula duplicada ${a.matricula}`);
    matriculas.add(a.matricula);
  }
});

test('integridad de materias, grupos y docentes', () => {
  const schools = new Map(seedA.escuelas.map((e) => [e.id, e]));
  const teachers = new Map(seedA.profesores.map((p) => [p.id, p]));
  for (const m of seedA.materias) {
    assert.ok(schools.has(m.escuelaId), `materia sin escuela ${m.id}`);
    assert.ok(schools.get(m.escuelaId).niveles.includes(m.nivel), `nivel invalido en materia ${m.id}`);
    assert.ok(m.profesorId === null || teachers.has(m.profesorId), `docente invalido en ${m.id}`);
  }
  for (const g of seedA.grupos) {
    assert.ok(g.titularId === null || teachers.has(g.titularId), `titular invalido en ${g.id}`);
    const count = seedA.alumnos.filter((a) => a.grupoId === g.id).length;
    assert.ok(count <= g.capacidad, `grupo sobrevendido ${g.id}`);
  }
});

test('cada escuela tiene al menos un usuario con rol Director', () => {
  for (const e of seedA.escuelas) {
    const director = seedA.usuarios.find((u) => u.escuelaId === e.id && u.rol === 'Director');
    assert.ok(director, `sin director en ${e.nombre}`);
  }
});

test('colegiaturas solo para escuelas con cuota y montos con beca', () => {
  const schools = new Map(seedA.escuelas.map((e) => [e.id, e]));
  for (const p of seedA.pagos) {
    const school = schools.get(p.escuelaId);
    assert.ok(school.cuota > 0, `pago en escuela sin cuota ${p.id}`);
    const alumno = seedA.alumnos.find((a) => a.id === p.alumnoId);
    assert.ok(alumno, `pago sin alumno ${p.id}`);
    assert.equal(alumno.escuelaId, p.escuelaId);
    const esperado = Math.round(school.cuota * (1 - alumno.beca / 100));
    assert.equal(p.monto, esperado, `monto incorrecto en ${p.id}`);
  }
});

test('calificaciones y asistencia apuntan a registros validos', () => {
  const alumnos = new Set(seedA.alumnos.map((a) => a.id));
  const materias = new Set(seedA.materias.map((m) => m.id));
  const grupos = new Set(seedA.grupos.map((g) => g.id));
  for (const c of seedA.calificaciones) {
    assert.ok(alumnos.has(c.alumnoId), `calificacion sin alumno ${c.id}`);
    assert.ok(materias.has(c.materiaId), `calificacion sin materia ${c.id}`);
    assert.ok(c.valor >= 5 && c.valor <= 10, `calificacion fuera de rango ${c.id}`);
  }
  for (const a of seedA.asistencia) {
    assert.ok(alumnos.has(a.alumnoId), `asistencia sin alumno ${a.id}`);
    assert.ok(grupos.has(a.grupoId), `asistencia sin grupo ${a.id}`);
    assert.ok(['Presente', 'Retardo', 'Ausente', 'Justificado'].includes(a.estado), `estado invalido ${a.id}`);
  }
});

test('Store.init carga el seed y persiste en localStorage', () => {
  const Store = AC.Store;
  Store.init();
  assert.equal(Store.state.escuelas.length, 4);
  assert.ok(storage.getItem('aula-control.v2'), 'no se guardo el estado');
  const before = Store.state.alumnos.length;
  const newId = Store.nextId('alumnos', 'ALU', 4);
  Store.add('alumnos', { id: newId, escuelaId: 'ESC-01', nombreCompleto: 'Prueba Test' });
  assert.equal(Store.state.alumnos.length, before + 1);
  Store.init();
  assert.equal(Store.state.alumnos.length, before + 1, 'no se recargo el estado persistido');
});

test('metricas derivadas son coherentes', () => {
  const Store = AC.Store;
  const stats = Store.statsEscuela('ESC-01');
  assert.ok(stats.activos > 0);
  assert.ok(stats.asistencia >= 0 && stats.asistencia <= 100);
  assert.ok(stats.promedio >= 5 && stats.promedio <= 10);
  assert.ok(stats.tasaCobranza >= 0 && stats.tasaCobranza <= 100);
  const alumno = Store.alumnosDe('ESC-01')[0];
  const pct = Store.asistenciaAlumno(alumno.id);
  assert.ok(pct === null || (pct >= 0 && pct <= 100));
  const avg = Store.promedioAlumno(alumno.id);
  assert.ok(avg === null || (avg >= 5 && avg <= 10));
  const global = Store.globalStats();
  assert.equal(global.escuelas, 4);
  assert.ok(global.ingresos > 0);
});

test('alertas tempranas respetan el criterio', () => {
  const Store = AC.Store;
  const alerts = Store.alertasEscuela('ESC-01');
  assert.ok(Array.isArray(alerts));
  for (const row of alerts) {
    const lowGrade = row.promedio !== null && row.promedio < 7;
    const lowAttendance = row.asistencia !== null && row.asistencia < 86;
    assert.ok(lowGrade || lowAttendance, 'alerta sin criterio');
  }
});

test('reset restaura el seed exacto', () => {
  const Store = AC.Store;
  Store.add('escuelas', { id: 'ESC-99', nombre: 'Temporal' });
  Store.reset();
  assert.equal(Store.state.escuelas.length, 4);
  assert.equal(Store.state.alumnos.length, 234);
});

console.log(`\n${passed} pruebas aprobadas${process.exitCode ? ' (con fallas)' : ''}\n`);
