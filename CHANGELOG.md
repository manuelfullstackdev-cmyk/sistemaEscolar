# Changelog

Todas las versiones relevantes de Aula Control.

## [1.14.0] — 2026-12-09

### Añadido

- Sección **Publicación en GitHub Pages** en el README: URL, repositorio, origen
  (`main` / raíz), flujo `npm run build` + push y notas de rutas hash.
- `404.html` autocontenida (marca, `noindex`, enlace absoluto de recuperación y
  `prefers-reduced-motion`) para las rutas escritas sin `#`.
- `robots.txt` y `sitemap.xml` con la URL publicada.
- Metadatos sociales en `index.html` (`canonical`, Open Graph, `twitter:card`) y
  tarjeta `assets/og-cover.png` de 1200×630.

## [1.13.0] — 2026-12-09

### Añadido

- `SECURITY.md`: alcance, reporte privado por Security Advisories, prácticas
  incluidas, riesgos conocidos y versiones soportadas. Con este archivo GitHub
  muestra la pestaña **Security policy**.
- `docs/accessibility.md`: objetivo WCAG 2.2 AA, lo implementado, atajos de
  teclado, contraste medido y limitaciones. Con este archivo GitHub muestra la
  pestaña **Accessibility**.
- La auditoría (`npm run arch`) valida que ambos existan y que el README los
  enlace (`community-docs`), para que no dependan de un ajuste manual en GitHub.
- Enlaces a los dos documentos en el README y en AGENTS.

## [1.12.2] — 2026-12-09

### Corregido

- GitHub Pages ejecutaba Jekyll sobre el repo y fallaba al interpretar los
  ejemplos `{{campo}}` de AGENTS.md como Liquid (`date` sin formato). Se añadió
  `.nojekyll` para servir los archivos tal cual.
- El navegador pedía `/favicon.ico` y dejaba un 404 en consola; ahora hay
  `assets/favicon.svg` enlazado desde `index.html`.

## [1.12.1] — 2026-12-09

### Corregido

- `docs/integration.md` citaba `src/api.ts`, una ruta anterior al movimiento a
  `src/ts/`. Ahora describe el módulo sin apuntar a un archivo inexistente.
  Lo detectó el nuevo check `docs_paths_exist` del plugin.

## [1.12.0] — 2026-12-09

### Añadido

- `scripts/architecture-check.mjs` y `npm run arch`: audita que no haya
  concatenación de HTML con `+`, que toda plantilla citada exista y ninguna
  quede huérfana, que los roles se comparen con `ROLES.*`, que las rutas de la
  documentación existan y que `package.json`, `APP_VERSION` y CHANGELOG
  coincidan. `npm run verify` ya lo ejecuta.
- Comentarios de contexto en los 11 archivos de `src/ts`: contrato de cada
  módulo, invariantes y decisiones no obvias (determinismo del seed, esquema de
  persistencia, pipeline de render, contrato de escape, pureza de las gráficas).

### Corregido

- Cinco comparaciones de rol con string pasan a `ROLES.*` (app y usuarios).
- `APP_VERSION` estaba en 1.0.0 con el paquete en 1.11.0; ahora se valida.
- `AGENTS.md` citaba `src/views/nombre.html`, que no existe.

## [1.11.0] — 2026-12-09

### Cambiado

- `ui.ts` termina la migración: `field`, `formGrid`, `openModal`, `formModal`,
  `confirm`, `openDrawer` y `toast` usan template literals. Ya no queda
  concatenación de HTML en el archivo.
- `app.ts`: header, sidebar, footer de rol, shell, shell público y pantalla de
  error del router pasan a template literals.
- `charts.ts`: barras, línea, dona y barras apiladas se construyen con template
  literals; el SVG es idéntico.
- Cierre del objetivo: **0 concatenaciones de HTML con `+`** en `src/ts`
  (quedan 27 literales sueltos, ninguno concatenado). Se mantienen 39
  plantillas, 43 pruebas y el smoke sin errores.

## [1.10.0] — 2026-12-09

### Añadido

- Plantillas `comunicados`, `comunicados-tabla`, `usuarios`, `usuarios-tabla` y
  `configuracion`. El proyecto queda con 39 plantillas y las 14 vistas migradas.

### Cambiado

- Comunicados, usuarios y configuración usan modelo + plantilla; el detalle del
  comunicado se arma con plantilla literal en lugar de concatenación.
- `ui.ts`: `icon`, `avatar`, `badge`, `kpi`, `meter`, `pageHead`, `empty`,
  `alert`, `table` y `pager` pasan a template literals. Quedan pendientes
  `field`, `formGrid`, los modales/drawers y `toast`.

## [1.9.0] — 2026-12-09

### Añadido

- Plantillas `asistencia`, `asistencia-tabla`, `calificaciones` y
  `calificaciones-tabla`.

### Cambiado

- Pase de lista y captura de calificaciones usan plantillas: los radios de
  asistencia y los inputs de nota viven en HTML; el TS solo calcula KPIs,
  distribución y bindings.
- La asistencia resuelve el estado por alumno con un `Map` en lugar de un
  `filter()` por fila; las calificaciones guardadas se indexan igual.

## [1.8.0] — 2026-12-09

### Añadido

- Plantillas `profesores`, `profesores-tabla`, `materias`, `materias-tabla` y
  `grupos`.

### Cambiado

- Plantilla docente, mapa curricular y grupos siguen el patrón modelo +
  plantilla (`construirFilasProfesores`, `filtrarMaterias`,
  `construirTarjetasGrupo`).
- La tabla de docentes resolvía materias y grupos titulares con `filter()` por
  profesor; ahora son dos índices `Map` construidos una vez.
- El conteo de alumnos por grupo hacía `alumnosDeGrupo()` por tarjeta; ahora es
  una pasada sobre la matrícula.
- `emptyGroups()` usa plantilla literal en lugar de concatenación.

## [1.7.0] — 2026-12-09

### Añadido

- Plantillas `central-nueva`, `alta-publica`, `alta-form` y `alta-exito`.

### Cambiado

- El alta de escuela (interna y pública) usa plantillas: el formulario, la
  pantalla de éxito y la columna de pasos quedan en HTML; el TS solo arma los
  datos y engancha el submit.
- `altaStep()` desaparece: los pasos viven en `PASOS_ALTA` y se renderizan con
  `{{#each pasos}}`.

## [1.6.0] — 2026-12-09

### Añadido

- Plantillas `central-resumen`, `central-escuelas-tabla`, `central-feed`,
  `escuelas`, `escuelas-tabla`, `actividad` y `actividad-tabla`.

### Cambiado

- Centro de control, listado de escuelas y bitácora siguen el patrón modelo +
  plantilla (`construirModeloCentralResumen`, `filtrarEscuelas`,
  `renderTablaActividad`). Las acciones de escuela (editar, activar, eliminar)
  se arman con `accionesEscuela()` y se enganchan por `data-*`.
- `schoolFeed()` y `schoolRow()` desaparecen: el feed es una plantilla y las
  filas son modelos tipados (`FilaEscuelaCentral`, `FilaEscuelaAdmin`,
  `FilaActividad`).

## [1.5.0] — 2026-12-09

### Añadido

- Plantillas `escuela-resumen`, `escuela-alertas` y `escuela-feed`: panel de
  escuela con KPIs, tendencia, barras por grupo, cobranza, alertas y actividad.

### Cambiado

- El panel sigue el patrón modelo + plantilla: `ModeloResumenEscuela` con
  `construirModeloResumenEscuela()` y `renderResumenEscuela()`. La tarjeta de
  cobranza solo se renderiza si `aplicaColegiatura`.
- `views-escuela.ts` queda con 5 literales de HTML y **cero concatenaciones**
  (venía de 205 al inicio del refactor).

### Corregido

- El conteo de alumnos activos por grupo hacía un `alumnosDeGrupo().filter()`
  por grupo; ahora es una sola pasada sobre la matrícula.

## [1.4.0] — 2026-12-09

### Añadido

- Plantillas `alumnos` y `alumnos-tabla`: cabecera, filtros, tabla, estado
  vacío y paginador.

### Cambiado

- El padrón de alumnos sigue el patrón modelo + plantilla: `filtrarAlumnos()`
  ordena y filtra, `construirFilasAlumnos()` calcula métricas solo de la página
  visible y `renderTablaAlumnos()` arma la tabla. `views-escuela.ts` baja de 94
  a 60 concatenaciones de HTML.

### Corregido

- El filtro de búsqueda resolvía el tutor con `Store.tutor()` por cada alumno;
  ahora construye un `Map` una sola vez.
- Las métricas (asistencia, promedio, adeudo) se calculaban para los 234
  alumnos aunque solo se muestran 10; ahora se calculan por página.

## [1.3.0] — 2026-12-09

### Añadido

- Plantillas del expediente 360°: `expediente-resumen`, `expediente-familia`,
  `expediente-finanzas`, `expediente-drawer` y `expediente-drawer-footer`.

### Cambiado

- Los cuatro tabs del expediente y el shell del drawer siguen el patrón
  modelo (`ModeloResumenAlumno`, `ModeloFamiliaAlumno`, `ModeloFinanzasAlumno`,
  `ModeloDrawerExpediente`) + render con `tpl`. `views-escuela.ts` baja de 205 a
  94 concatenaciones de HTML.
- El pie del drawer decide sus botones con `can(PERMISOS.EDITAR_ALUMNO)` y
  `tpl`, sin `+` ni comparaciones de rol.

## [1.2.0] — 2026-12-09

### Añadido

- `src/ts/constants.ts`: RBAC declarativo con `ROLES` y `PERMISOS` (`as const`),
  tipos `UserRole`/`Permission` derivados con `typeof`, mapa `RolePermissions`,
  `PERMISO_VISTA`, `usuarioActual` y el helper `tienePermiso()`.
- 12 pruebas de la matriz de permisos (`tests/rbac.test.mjs`).

### Cambiado

- `canView()` y `can()` viven en el módulo RBAC; desaparecen `VIEWS_POR_ROL` y
  la matriz duplicada de `can()`. Las 10 llamadas usan `can(PERMISOS.X)`.
- El tab Académico del expediente se parte en modelo (`FilaCalificacion`,
  `ConteoAsistencia`), cálculo y render con plantilla; el botón «Capturar»
  exige `EDITAR_CALIFICACIONES`.

### Corregido

- El tab Académico hacía un `filter()` de calificaciones por materia y periodo
  (N+1 sobre ~3,500 registros) y un `find()` de docente por fila; ahora resuelve
  con dos índices `Map` en una sola pasada.

## [1.1.0] — 2026-12-08

### Añadido

- Motor de plantillas propio (`AC.Tpl`) con escape por defecto, `{{#if}}`,
  `{{#each}}`, `{{../campo}}` y `@index`/`@first`/`@last`.
- Filtros de formato en plantillas: `{{monto | money}}`, `{{fecha | date}}`,
  `{{{estatus | badge}}}`, extensibles con `AC.Tpl.filter()`.
- `src/views/*.html`: el markup de las pantallas sale del TypeScript.
  `npm run templates` lo inlinea en `assets/js/templates.js`, sin bundler y sin
  servidor: `index.html` sigue abriendo con doble clic.
- 14 pruebas del motor y de las plantillas de finanzas
  (`tests/templates.test.mjs`).

### Cambiado

- El código fuente se movió a `src/ts/`; `tsconfig.json` apunta ahí.
- Finanzas (pestañas, KPIs, cargos e inscripciones) usa plantillas: unas 130
  líneas de concatenación de HTML pasan a tres archivos `.html`.

### Corregido

- La búsqueda de finanzas perdía el foco en cada tecla porque el panel se
  re-renderizaba completo; ahora restaura el foco y la posición del cursor.
- El diálogo de restablecer decía «95 alumnos»; son 234.

## [1.0.0] — 2026-12-08

### Añadido

- Centro de control multi-escuela con KPIs, ocupación, ingresos estimados e
  indicadores de red.
- Alta pública (`#/alta`) y alta interna de escuelas, con estructura base
  (grupos y materias sugeridas) y usuario Director.
- Activación, suspensión, edición, eliminación en cascada y bitácora global.
- Panel por escuela con asistencia, matrícula por grupo, alertas tempranas,
  cobranza y actividad.
- Padrón de alumnos con búsqueda, filtros, paginación, exportación CSV y
  expediente 360° en offcanvas (resumen, familia y emergencia, académico,
  finanzas).
- CRUD de profesores, materias y grupos.
- Pase de lista por grupo y fecha con estados presente/retardo/ausente/
  justificado y serie semanal.
- Captura de calificaciones por grupo, materia y periodo, con distribución y
  criterio de aprobación.
- Finanzas: colegiaturas, inscripciones, cuentas por cobrar y registro de pagos.
- Comunicados segmentados con historial y tasa de apertura.
- Usuarios y roles con simulador de perfil (Superadministrador, Director,
  Coordinador, Docente).
- Configuración de escuela, plan y licencias, respaldo JSON y suspensión.
- Tema Carbon sobre Bootstrap 5.3.3, con IBM Plex, radios 0, capas grises,
  tablas con cebra y etiquetas monoespaciadas.
- Gráficas SVG propias (líneas, barras, dona y barras apiladas).
- Tipos de dominio y contrato de API (`src/types.ts`,
  `docs/api-contract.md`, `docs/contract.d.ts`).
- 12 pruebas de capa de datos y prueba de navegador con capturas.

### Notas

- Prototipo sin backend: persistencia en `localStorage`
  (`aula-control.v2`).
- Datos ficticios (234 alumnos, 4 escuelas).
- Sin autenticación real; el rol se simula desde la barra lateral.
