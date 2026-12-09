# Componentes de interfaz

La UI combina Bootstrap 5 con los helpers de `AC.UI` (`src/ts/ui.ts`). Regla práctica: si el fragmento se repite en dos vistas, vive en `UI`; si es específico del dominio, vive en la vista.

## Plantillas

El markup de cada pantalla vive en `src/views/*.html`; la vista calcula datos y lo renderiza:

```ts
view.innerHTML = tpl('finanzas', {
  cabecera: head(school, { title: 'Finanzas <strong>escolares</strong>' }),
  kpis: [UI.kpi({ label: 'Cobrado', value: UI.fmtMoney(stats.cobrado) })],
  tabColegiaturas: true,
  tabInscripciones: false
});
```

- `{{campo}}` escapa por defecto; `{{{campo}}}` es solo para HTML ya confiable (iconos, badges de `UI`).
- `{{#if x}}…{{else}}…{{/if}}` y `{{#each filas}}…{{/each}}` con `{{@index}}`, `{{@first}}`, `{{@last}}` y acceso al padre con `{{../campo}}`.
- Filtros de formato: `{{monto | money}}`, `{{vencimiento | date}}`, `{{{estatus | badge}}}`. Así la vista pasa la entidad cruda (`filas: pagos`) en lugar de pre-formatear cada celda; añade los tuyos con `AC.Tpl.filter('nombre', fn)`.
- `npm run templates` regenera `assets/js/templates.js`; `npm run templates:check` valida el balance de bloques sin escribir.
- Un dato ausente o vacío no imprime `undefined`: se resuelve a cadena vacía, y si es una lista vacía el bloque `{{#if}}` toma la rama `{{else}}`.

## Datos, render y permisos

Una vista se escribe en tres piezas, nunca en una sola función:

```ts
interface ModeloAcademico { … }              // 1. modelo tipado de la vista
function construirModeloAcademico(a) { … }   // 2. datos y cálculos, cero HTML
function renderAcademico(m) { return tpl('expediente-academico', m); } // 3. render
```

Regla de rendimiento: indexa antes de iterar. Un `filter()` dentro de un `map()` recorre la colección una vez por fila; un `Map` la recorre una sola vez.

El botón de acción se decide con RBAC, nunca comparando roles a mano:

```ts
puedeCapturar: tienePermiso(usuarioActual.rol, PERMISOS.EDITAR_CALIFICACIONES)
```

```html
{{#if puedeCapturar}}<a class="btn btn-ghost btn-sm" href="{{urlCapturar}}">Capturar {{{iconoFlecha}}}</a>{{/if}}
```

## Cabecera de página

```ts
UI.pageHead({
  eyebrow: 'Plataforma · Instituciones',
  title: 'Escuelas <strong>dadas de alta</strong>',
  helper: 'Activa, suspende o edita las escuelas de la red.',
  actions: '<a class="btn btn-primary" href="#/central/nueva">Nueva escuela</a>'
});
```

Genera `.ac-page-head` con borde inferior y acciones a la derecha. En móvil las acciones se apilan y ocupan el ancho.

## KPI

```ts
UI.kpi({
  key: true,                 // borde inferior azul (indicador principal)
  label: 'Alumnos activos',
  value: UI.fmtNum(stats.activos),
  sub: 'de 178 de capacidad',
  delta: '54% ocupado',
  deltaClass: 'delta-pos'    // o delta-warn / delta-err
});
```

Usa una rejilla Bootstrap alrededor:

```html
<div class="row g-3">
  <div class="col-12 col-sm-6 col-xl-3">…</div>
</div>
```

Las cifras usan IBM Plex Mono en peso 300. En tarjetas anidadas el valor baja a 1.32 rem para evitar saltos de línea.

## Tabla

```ts
UI.table(
  ['Alumno', 'Grupo', 'Asistencia', ''],
  rows,                                  // string[][] con HTML ya escapado
  { rowAttrs: (i) => 'data-alumno="' + rows[i].id + '"' }
);
```

Produce `.table-responsive` + `table.table.table-striped.table-hover.align-middle.ac-table`. Reglas:

- Cabecera gris `#e0e0e0`, mono mayúsculas de 9.5 px.
- Cebra suave (`#fbfbfb`) y hover `#f4f4f4`.
- Sin líneas verticales.
- Cifras con clase `ac-mono` y alineación derecha (`text-end` o `num`).
- En móvil las tablas anchas hacen scroll horizontal; `min-width: 680px` se aplica a `.table-responsive > .ac-table` en `≤767px`.

Para celdas con dos líneas:

```html
<span class="ac-cell-main">Nombre</span>
<span class="ac-cell-sub ac-mono">ALF26-0001 · Primaria</span>
```

## Paginación

```ts
UI.pager(page, pages, total)
```

Devuelve `.ac-pager` con `ul.pagination.pagination-sm`. Las vistas escuchan `[data-page]` y vuelven a pintar solo el contenedor de la tabla.

## Formularios

`UI.field` y `UI.formGrid` generan Bootstrap:

```ts
const fields: FieldOpt[] = [
  { type: 'section', name: 's1', label: 'Datos del alumno' },
  { name: 'nombres', label: 'Nombre(s)', span: 3, required: true },
  { name: 'grupoId', label: 'Grupo', span: 2, type: 'select', options: grupos, required: true },
  { name: 'notas', label: 'Notas', span: 6, type: 'textarea', rows: 2 },
  { name: 'autorizaSalida', label: 'Autoriza salida', span: 3, type: 'checkbox' }
];

const html = UI.formGrid(fields, values);
```

- `span` va de 1 a 6 (rejilla de 6 columnas) y se traduce a `col-12 col-md-*`.
- `type: 'checks'` genera un grupo de checkboxes para niveles.
- Los campos obligatorios llevan `required` nativo y asterisco visual.
- `pattern`, `min`, `max`, `step`, `maxlength`, `minlength`, `autocomplete` e `inputmode` se pasan al control.

### Modal de formulario

```ts
UI.formModal({
  title: 'Editar escuela',
  subtitle: school.cct,
  fields,
  values: school,
  submitLabel: 'Guardar cambios',
  onSubmit: (data) => {
    Store.update('escuelas', school.id, data);
    UI.toast('Escuela actualizada.', 'success');
    app.refresh();
  }
});
```

El helper:

- Crea un `modal` de Bootstrap con `modal-dialog-scrollable`.
- Valida con `checkValidity()` y marca `.is-invalid`.
- Muestra el error en un `alert` interno y enfoca el primer campo inválido.
- Cierra al guardar si `onSubmit` no devuelve `false` ni un string de error.
- Devuelve un string para mostrar un error de negocio (p. ej. CCT duplicada).

## Confirmación

```ts
const ok = await UI.confirm({
  title: 'Suspender escuela',
  message: 'La escuela dejará de tener acceso operativo.',
  confirmLabel: 'Suspender',
  tone: 'danger',
  note: 'Los datos se conservan.'
});
```

Devuelve `Promise<boolean>`. No uses `window.confirm`.

## Drawer (offcanvas)

```ts
UI.openDrawer({
  title: 'Expediente del alumno',
  subtitle: matricula,
  wide: true,                 // 760 px; si no, 560 px
  body: html,
  footer: '<button class="btn btn-outline-secondary" data-bs-dismiss="offcanvas">Cerrar</button>',
  onClose: () => { ui.drawer = null; }
});
```

Es un `offcanvas offcanvas-end` de Bootstrap. El expediente usa `ui.drawer = { type: 'alumno', id }` para reabrirse tras `app.refresh()`. Los tabs son `ul.nav.nav-tabs.ac-tabs` con botones `data-tab` y un panel `#alumno-tab`.

## Toasts

```ts
UI.toast('Pago registrado.', 'success');   // success | error | warning
```

`bootstrap.Toast` con borde izquierdo de color, autocierre a 4.2 s y `role="status"`.

## Vacíos y alertas

```ts
UI.empty({
  icon: 'school',
  title: 'Ninguna escuela coincide',
  message: 'Prueba otro estatus.',
  action: '<button class="btn btn-outline-primary btn-sm">Limpiar filtros</button>'
});

UI.alert('<strong>Escuela pendiente.</strong> …', 'warn');
```

Tonos de alerta: `info` (azul, por defecto), `warn`, `error`, `success`.

## Badges y medidores

```ts
UI.badge('Activa', 'green');           // green | blue | amber | red | gray | purple
UI.estatusBadge('Pendiente');          // mapea estatus de dominio
UI.meter(94.2);                        // porcentaje + barra de 6 px
```

El badge siempre es `rounded-pill`; el resto de la UI evita radios.

## Gráficas

```ts
Charts.line({ labels, series: [{ name, color, values }], min: 80, max: 100, threshold: { value: 85, label: 'Umbral 85%' } });
Charts.bars([{ label: 'Grupo A', value: 18 }], { format: (v) => v + '' });
Charts.ring({ value: 75, label: '75%', sub: 'cobranza' });
Charts.stacked([{ label: 'Pagado', value: 10, color: '#198038' }]);
```

Todas devuelven SVG/HTML responsive, sin dependencias. Usan `role="img"` y `aria-label`.

## Iconos

Sprite en `index.html`:

```ts
UI.icon('users', 18);   // <svg class="ac-icon"><use href="#i-users">
```

Iconos decorativos llevan `aria-hidden="true"`; si un botón solo tiene icono, añade `aria-label`.

## Componentes Bootstrap usados

`container`/`row`/`col-*`, `card`, `card-body`, `card-header`, `table`, `table-responsive`, `btn` (`primary`, `outline-primary`, `outline-secondary`, `outline-danger`, `ghost` propio), `form-control`, `form-select`, `form-label`, `form-check`, `input-group`, `modal`, `offcanvas`, `toast`, `alert`, `badge`, `progress`, `pagination`, `nav nav-tabs`, `list-unstyled`, utilidades de espaciado y flex.

## Accesibilidad

- Un `h1` por vista; secciones con `h2`/`h3` coherentes.
- Formularios con `label for` y errores asociados visualmente; validación nativa.
- Modales y offcanvas de Bootstrap con `aria-modal`, cierre con `Escape` y foco inicial.
- Toasts `aria-live="polite"`.
- Iconos decorativos `aria-hidden`; botones de icono con `aria-label`.
- Enlace “Saltar al contenido” al inicio del `body`.
- Se respeta `prefers-reduced-motion`.
