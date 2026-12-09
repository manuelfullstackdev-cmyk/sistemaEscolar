# AGENTS.md — contexto para asistentes

Este archivo resume cómo trabajar en **Aula Control** sin romper la arquitectura.

## Producto

Prototipo de control escolar K-12 multi-escuela. Un operador (superadministrador) da de alta escuelas; cada escuela opera su panel con alumnos, tutores, emergencias, docentes, materias, grupos, asistencia, calificaciones, colegiaturas, comunicados y usuarios.

- **Stack:** Bootstrap 5.3.3 vendorizado + TypeScript 5.9 estricto + CSS propio (tema Carbon) + localStorage.
- **Sin backend ni autenticación real.** El cambio de rol es una simulación de producto.
- **Idioma:** interfaz y documentación en español de México. Código e identificadores en inglés cuando son técnicos, datos en español.

## Comandos

```bash
npm install
npm run templates   # src/views/*.html → assets/js/templates.js
npm run build       # templates + tsc -p tsconfig.json → assets/js/
npm run dist        # build + dist/ (paquete que abre sin servidor)
npm run typecheck
npm test            # store (12) + rbac (12) + plantillas (19)
npm run arch        # auditoría de arquitectura (reglas del repo)
npm run verify      # typecheck + build + test + arch
```

No edites `assets/js/*.js` a mano: es salida de `tsc` o plantillas generadas. Edita `src/ts/*.ts` / `src/views/*.html` y recompila.

## Arquitectura

```text
src/ts/constants.ts  RBAC: ROLES, PERMISOS, RolePermissions, tienePermiso
src/ts/types.ts      entidades + contratos de UI (namespace AC)
src/ts/seed.ts       createSeedData(): AppState determinista
src/ts/store.ts      Store: localStorage, CRUD, selectores, métricas
src/ts/charts.ts     Charts: SVG (bars, line, ring, stacked)
src/ts/ui.ts         UI: formularios, tablas, pagers, modales, offcanvas, toasts
src/ts/template.ts   Tpl: motor de plantillas ({{campo}}, #each, #if)
src/ts/app.ts        shell, router por hash, permisos, boot
src/ts/views-*.ts    lógica de vistas; se registran en AC.CentralViews / AC.EscuelaViews
src/views/*.html     markup de las pantallas (se inlinea en assets/js/templates.js)
build/templates.mjs  generador: src/views → assets/js/templates.js
```

Todo vive en el `namespace AC` de TypeScript, compilado a scripts clásicos (sin imports ni bundler). Cargar los archivos en el orden de `index.html` es obligatorio.

Las plantillas son la excepción deliberada a "todo en TS": el markup no se concatena en strings. `npm run templates` lo convierte en `AC.Templates`; si falta ese paso la app falla con «Plantilla no encontrada».

### Invariantes

1. **Una sola fuente de verdad:** `AC.Store.state` (`AppState`). Toda mutación pasa por `Store.add/update/remove/log/save`. No mutar colecciones desde una vista sin `Store.save()`.
2. **Persistencia:** clave `aula-control.v2`, versión 2. Si cambias el esquema, sube `SCHEMA` y la versión del seed, y documenta la migración.
3. **IDs:** prefijos estables (`ESC-`, `ALU-`, `TUT-`, `PRO-`, `MAT-`, `GRP-`, `INS-`, `PAG-`, `ASI-`, `CAL-`, `COM-`, `USR-`, `ACT-`). Usa `Store.nextNum()`/`nextId()`.
4. **Referencias:** todo alumno apunta a una escuela, grupo y tutor existentes de la misma escuela. Los tests lo verifican.
5. **Métricas derivadas:** promedio, asistencia, adeudo y alertas se calculan en `Store`, nunca se guardan como campos duplicados.
6. **Roles:** la navegación se filtra con `AC.canView(view)` y las acciones con `AC.can(PERMISOS.X)`; no dupliques matrices en las vistas.
7. **Ciclo:** `Store.cycle()` es el ciclo activo. Finanzas e inscripciones se filtran por ciclo; la matrícula es la actual.

## RBAC

- `src/ts/constants.ts` es la única fuente: `ROLES`, `PERMISOS`, `RolePermissions` y `PERMISO_VISTA`.
- Pregunta por un permiso con `tienePermiso(usuarioActual.rol, PERMISOS.X)` o el atajo `can(PERMISOS.X)`; para una pantalla, `canView('finanzas')`.
- Prohibido comparar roles a mano (`rol === 'Director'`) en vistas, mapas de navegación o botones.
- `UserRole` y `Permission` se derivan con `typeof`; no los declares a mano.
- Al añadir un permiso: agrégalo a `PERMISOS`, repártelo en `RolePermissions` y cubre el caso en `tests/rbac.test.mjs`.
- `usuarioActual.rol` lee `ui.role`, así que respeta el selector "Vista como".

## UI y Bootstrap

- Usa los helpers de `AC.UI` antes de escribir HTML repetido:
  - `UI.pageHead`, `UI.kpi`, `UI.table`, `UI.pager`, `UI.formGrid`, `UI.field`, `UI.formModal`, `UI.confirm`, `UI.openDrawer`, `UI.toast`, `UI.empty`, `UI.alert`, `UI.badge`.
- Bootstrap 5 es la base: `row/col-*`, `card`, `table table-striped table-hover`, `btn btn-primary`, `form-control`, `form-select`, `modal`, `offcanvas`, `toast`, `badge`, `progress`, `nav-tabs`.
- El look Carbon se aplica en `assets/css/theme.css`. No agregues estilos inline salvo geometría puntual; usa los tokens `--ac-*` y `--bs-*`.
- Etiquetas de formulario: `form-label` en mono mayúsculas. Cifras: `ac-mono`. Nunca uses `rounded` en cards/tablas/botones (el tema fuerza radio 0).
- Iconos: sprite de `index.html` (`<symbol id="i-...">`), se usan con `UI.icon('nombre', tamaño)`. No agregues librerías de iconos.
- Gráficas: `AC.Charts.*`, sin Chart.js.

### Plantillas

- El markup de una pantalla vive en `src/views/<vista>.html`; el `.ts` solo calcula datos y llama `tpl('finanzas', {...})`.
- Cada vista se parte en dos: `construirModeloX()` (obtiene y calcula, cero HTML) y `renderX()` (solo `tpl` + iconos). `tabX()` queda como una línea que encadena ambas.
- Nada de `.filter()`/`.find()` dentro de `.map()`: indexa antes con `Map` y recorre una sola vez.
- `{{campo}}` escapa por defecto; `{{{campo}}}` inserta HTML ya confiable (iconos, badges de `UI`). Nunca pases datos de usuario por `{{{ }}}`.
- Bloques: `{{#if x}}…{{else}}…{{/if}}`, `{{#each filas}}…{{/each}}` con `{{@index}}`, `{{@first}}`, `{{../campo}}`.
- Filtros: `{{monto | money}}`, `{{vencimiento | date}}`, `{{{estatus | badge}}}`. Registra uno nuevo con `AC.Tpl.filter('nombre', fn)`.
- Pasa entidades crudas (`filas: pagos`), no cadenas ya formateadas: el formato vive en el filtro, no en la vista.
- Tras editar una plantilla: `npm run templates`. No edites `assets/js/templates.js` (es salida generada).
- Si un fragmento se repite en dos plantillas, muévelo a un helper de `AC.UI`; no lo copies.

### Modales y drawers

- `UI.formModal` ya maneja validación nativa, mensajes de error, foco y cierre.
- Los formularios usan `novalidate` + `checkValidity()` para mostrar errores con el estilo propio.
- `UI.openDrawer` crea un offcanvas de Bootstrap; el expediente del alumno se reabre tras `app.refresh()` mediante `ui.drawer`.
- No uses `alert()`/`confirm()` del navegador; usa `UI.toast` y `UI.confirm`.

## Datos demo

- `createSeedData()` es determinista (LCG con semillas fijas). No uses `Math.random()` en el seed.
- 4 escuelas: 3 activas y 1 pendiente; 234 alumnos; 15 docentes; 15 grupos; 41 materias.
- Nombres, CURP, teléfonos y correos son ficticios. No introduzcas PII real.
- Para restablecer: botón “Restablecer demo” (`Store.reset()`).

## Rutas

`#/central`, `#/central/escuelas`, `#/central/nueva`, `#/central/actividad`, `#/alta`, `#/escuela/:id/:vista` con vistas `resumen`, `alumnos`, `profesores`, `materias`, `grupos`, `asistencia`, `calificaciones`, `finanzas`, `comunicados`, `usuarios`, `configuracion`.

Al agregar una vista:

1. Añádela a `CENTRAL_NAV` o a `schoolNav()` en `src/ts/app.ts`.
2. Crea la lógica en el namespace de vistas correspondiente (`export function nombre(view, ctx)`) y su markup en `src/views/<vista>.html`.
3. Declara su permiso en `PERMISO_VISTA` (constants.ts) y repártelo en `RolePermissions`.
4. Verifica `#/escuela/ESC-01/nuevaVista` en el navegador.

## Pruebas y verificación

- `tests/store.test.mjs` carga `assets/js/types.js`, `seed.js` y `store.js` en un `vm` con localStorage falso. Si cambias la estructura, actualiza los conteos.
- `scripts/smoke.mjs` abre `index.html` con Chrome headless, recorre las vistas, abre el expediente, mide overflow y guarda capturas en `shots/`. Requiere `puppeteer-core` y Chrome; ajusta `PUPPETEER_MODULE`/`CHROME_PATH` si hace falta.
- Antes de entregar: `npm run verify` y una pasada de `node scripts/smoke.mjs`; revisa que `errors` y `consoleErrors` estén vacíos.

## Convenciones de código

- TypeScript estricto; evita `any` nuevo salvo en datos de formulario (`Record<string, any>`) y opciones de UI.
- Sangría de 2 espacios, comillas simples, punto y coma.
- Funciones de vista: `export function vista(view: HTMLElement, ctx: { school: Escuela }): void`.
- Escapa siempre datos de usuario con `UI.esc()`.
- No uses `innerHTML` con texto sin escapar; los helpers ya lo hacen.
- Fechas en ISO `YYYY-MM-DD`; muestra con `UI.fmtDate`/`fmtDateTime`.
- Dinero en MXN con `UI.fmtMoney` (sin decimales).

## Documentos relacionados

- `README.md`: visión general, capturas y ejecución.
- `docs/api-contract.md`: contrato REST futuro.
- `docs/contract.d.ts`: tipos del contrato.
- `docs/components.md`: catálogo de UI.
- `docs/accessibility.md`: accesibilidad, contraste medido y limitaciones.
- `SECURITY.md`: alcance de seguridad, reporte y riesgos conocidos.
- `docs/customization.md`: tema y datos.
- `docs/integration.md`: conectar backend.
- `docs/recipes.md`: recetas de extensión.
