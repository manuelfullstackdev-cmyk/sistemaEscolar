/**
 * Aula Control — template engine + generated templates (no browser).
 * Run: node tests/templates.test.mjs  (antes: npm run templates)
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '..');

const sandbox = {
  console, Object, Array, String, Number, JSON, RegExp, Error, Intl, Date, Math, isNaN,
  window: {},
  Blob: class Blob {},
  URL: { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} },
  document: {
    getElementById: () => null,
    querySelector: () => null,
    querySelectorAll: () => [],
    createElement: () => ({ style: {}, classList: { add() {}, remove() {} }, addEventListener() {}, appendChild() {}, remove() {} }),
    body: { appendChild() {} }
  }
};
sandbox.globalThis = sandbox;
const context = vm.createContext(sandbox);

for (const file of ['assets/js/ui.js', 'assets/js/templates.js', 'assets/js/template.js']) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) {
    console.error(`Falta ${file}. Ejecuta: npm run templates`);
    process.exit(1);
  }
  vm.runInContext(fs.readFileSync(full, 'utf8'), context, { filename: file });
}

const AC = sandbox.AC;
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

function render(source, data) {
  const name = 't-' + Math.random().toString(36).slice(2);
  AC.Templates[name] = source;
  return AC.Tpl.render(name, data);
}

console.log('\nPlantillas generadas');

test('existen las plantillas de finanzas', () => {
  const names = AC.Tpl.names();
  for (const expected of ['finanzas', 'finanzas-cargos', 'finanzas-inscripciones']) {
    assert.ok(names.includes(expected), `falta ${expected}`);
  }
});

test('no queda ninguna etiqueta de plantilla sin resolver', () => {
  const html = AC.Tpl.render('finanzas', {
    cabecera: '<h1>Finanzas</h1>',
    kpis: ['<div class="kpi">1</div>'],
    tabColegiaturas: true,
    tabInscripciones: false,
    iconoWallet: '',
    iconoFile: ''
  });
  assert.ok(!/\{\{|\}\}/.test(html), 'la salida contiene {{ }}');
});

console.log('\nMotor');

test('{{campo}} escapa HTML', () => {
  assert.equal(
    render('<p>{{nombre}}</p>', { nombre: '<b>Ana & "Luis"</b>' }),
    '<p>&lt;b&gt;Ana &amp; &quot;Luis&quot;&lt;/b&gt;</p>'
  );
});

test('{{{campo}}} conserva HTML de confianza', () => {
  assert.equal(render('<div>{{{html}}}</div>', { html: '<span>ok</span>' }), '<div><span>ok</span></div>');
});

test('{{#each}} itera con @index y @first', () => {
  const html = render('{{#each filas}}{{#if @first}}*{{/if}}{{@index}}:{{nombre}};{{/each}}', {
    filas: [{ nombre: 'Ana' }, { nombre: 'Luis' }]
  });
  assert.equal(html, '*0:Ana;1:Luis;');
});

test('{{#each}} accede al contexto padre con ../', () => {
  assert.equal(
    render('{{#each filas}}{{../titulo}}-{{nombre}};{{/each}}', { titulo: 'T', filas: [{ nombre: 'x' }] }),
    'T-x;'
  );
});

test('{{#if}} usa else y trata listas vacías como falsas', () => {
  assert.equal(render('{{#if activo}}sí{{else}}no{{/if}}', { activo: false }), 'no');
  assert.equal(render('{{#if items}}hay{{else}}vacío{{/if}}', { items: [] }), 'vacío');
});

test('renders anidados no se contaminan entre bloques', () => {
  const html = render('{{#each filas}}{{#if visible}}{{nombre}}{{/if}}{{/each}}', {
    filas: [{ nombre: 'A', visible: true }, { nombre: 'B', visible: false }, { nombre: 'C', visible: true }]
  });
  assert.equal(html, 'AC');
});

test('una plantilla inexistente falla con un mensaje accionable', () => {
  assert.throws(() => AC.Tpl.render('no-existe'), /Ejecuta "npm run templates"/);
});

console.log('\nFiltros');

test('{{monto | money}} formatea moneda y {{x | upper}} transforma', () => {
  assert.equal(render('{{monto | money}}', { monto: 1200 }), AC.UI.fmtMoney(1200));
  assert.equal(render('{{nombre | upper}}', { nombre: 'ana' }), 'ANA');
});

test('{{#each}} con filtros dentro del bucle', () => {
  const html = render('{{#each filas}}{{monto | money}};{{/each}}', { filas: [{ monto: 100 }, { monto: 200 }] });
  assert.equal(html, AC.UI.fmtMoney(100) + ';' + AC.UI.fmtMoney(200) + ';');
});

test('un filtro desconocido falla al renderizar', () => {
  assert.throws(() => render('{{x | nope}}', { x: 1 }), /filtro desconocido "nope"/);
});

console.log('\nVistas con plantilla');

test('finanzas marca la pestaña activa correctamente', () => {
  const base = { cabecera: '', kpis: [], iconoWallet: '', iconoFile: '' };
  const cargos = AC.Tpl.render('finanzas', { ...base, tabColegiaturas: true, tabInscripciones: false });
  const inscripciones = AC.Tpl.render('finanzas', { ...base, tabColegiaturas: false, tabInscripciones: true });
  assert.match(cargos, /class="nav-link active" data-fin-tab="colegiaturas"/);
  assert.doesNotMatch(cargos, /class="nav-link active" data-fin-tab="inscripciones"/);
  assert.match(inscripciones, /class="nav-link active" data-fin-tab="inscripciones"/);
});

test('la cuadrícula de KPI envuelve cada tarjeta en su columna', () => {
  const html = AC.Tpl.render('finanzas', {
    cabecera: '', kpis: ['<div class="kpi">1</div>', '<div class="kpi">2</div>'],
    tabColegiaturas: true, tabInscripciones: false, iconoWallet: '', iconoFile: ''
  });
  assert.equal((html.match(/col-12 col-sm-6 col-xl-3/g) || []).length, 2);
});

test('finanzas-cargos escapa el término de búsqueda', () => {
  const q = '"><script>alert(1)</script>';
  const html = AC.Tpl.render('finanzas-cargos', {
    iconoBuscar: '',
    q,
    estatus: [{ valor: 'Todos', seleccionado: true }],
    total: 1,
    hayFilas: true,
    filas: [{
      id: 'PAG-1', concepto: 'Colegiatura', vencimiento: '2026-01-10', monto: 1200,
      estatus: 'Pendiente', pagado: false, metodo: '',
      alumno: { nombreCompleto: 'Ana', matricula: 'ALU-1' }
    }],
    vacio: '',
    paginador: ''
  });
  assert.ok(!html.includes('<script>'), 'el query entró sin escapar');
  assert.match(html, /value="&quot;&gt;&lt;script&gt;/);
  assert.match(html, /data-pay="PAG-1"/);
  assert.ok(html.includes(AC.UI.estatusBadge('Pendiente')), 'falta el badge de estatus');
  assert.ok(html.includes(AC.UI.fmtMoney(1200)), 'el monto no se formateó');
  assert.ok(html.includes(AC.UI.fmtDate('2026-01-10')), 'la fecha no se formateó');
});

test('finanzas-cargos muestra el estado vacío sin filas', () => {
  const html = AC.Tpl.render('finanzas-cargos', {
    iconoBuscar: '', q: '', estatus: [], total: 0, hayFilas: false, filas: [],
    vacio: '<div class="ac-empty">Sin cargos</div>', paginador: '<div class="ac-pager"></div>'
  });
  assert.match(html, /Sin cargos/);
  assert.ok(!html.includes('<tbody>'));
});

test('finanzas-inscripciones degrada a "Alumno eliminado"', () => {
  const html = AC.Tpl.render('finanzas-inscripciones', {
    hayFilas: true,
    filas: [{
      id: 'INS-1', alumno: null, tipo: 'Inscripción', estatus: 'Pendiente',
      fecha: '2026-01-05', monto: 3500, confirmada: false
    }],
    vacio: ''
  });
  assert.match(html, /Alumno eliminado/);
  assert.match(html, /data-confirm-ins="INS-1"/);
});

const modeloAcademico = {
  ciclo: '2026-2027',
  filas: [],
  hayMaterias: false,
  conteo: { Presente: 0, Retardo: 0, Ausente: 0, Justificado: 0 },
  ultimos: [],
  hayAsistencia: false,
  urlCapturar: '#/escuela/ESC-01/calificaciones',
  vacio: '<div class="ac-empty">Sin materias</div>',
  iconoFlecha: '<svg></svg>',
  iconoAsistencia: '',
  iconoReloj: '',
  iconoCalendario: ''
};

test('el botón Capturar depende del permiso EDITAR_CALIFICACIONES', () => {
  const conPermiso = AC.Tpl.render('expediente-academico', { ...modeloAcademico, puedeCapturar: true });
  const sinPermiso = AC.Tpl.render('expediente-academico', { ...modeloAcademico, puedeCapturar: false });
  assert.ok(conPermiso.includes('Capturar'));
  assert.match(conPermiso, /href="#\/escuela\/ESC-01\/calificaciones"/);
  assert.ok(!sinPermiso.includes('Capturar'), 'el botón apareció sin permiso');
});

test('la tabla académica usa un decimal y raya para notas vacías', () => {
  const html = AC.Tpl.render('expediente-academico', {
    ...modeloAcademico,
    hayMaterias: true,
    puedeCapturar: false,
    filas: [{ materia: { nombre: 'Álgebra', clave: 'MAT-01' }, docente: 'Ana', p1: 8, p2: null, media: 8 }],
    conteo: { Presente: 3, Retardo: 1, Ausente: 0, Justificado: 2 },
    ultimos: [{ fecha: '2026-12-01', estado: 'Presente' }],
    hayAsistencia: true
  });
  assert.match(html, /8\.0/);
  assert.match(html, /—/);
  assert.match(html, /Álgebra/);
  assert.match(html, /MAT-01/);
  assert.match(html, /Presente/);
});

console.log(`\n${passed} pruebas pasaron, ${failures.length} fallaron`);
if (failures.length) {
  for (const f of failures) console.error(`\n${f.name}\n${f.err.stack}`);
  process.exit(1);
}
