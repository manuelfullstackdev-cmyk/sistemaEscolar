# Aula Control

Sistema de **control escolar K-12 multi-escuela** construido con **Bootstrap 5.3** y **TypeScript**. Una escuela puede darse de alta, la plataforma la valida y activa, y cada institución opera su propio panel de alumnos, docentes, materias, grupos, asistencia, calificaciones, colegiaturas y comunicación con familias.

Prototipo funcional **sin servidor**: el estado vive en `localStorage`, los datos son ficticios y el contrato de API está documentado para conectar un backend real.

**Demo en vivo:** [manuelfullstackdev-cmyk.github.io/sistemaEscolar](https://manuelfullstackdev-cmyk.github.io/sistemaEscolar/) · **Repositorio:** [manuelfullstackdev-cmyk/sistemaEscolar](https://github.com/manuelfullstackdev-cmyk/sistemaEscolar)

![Centro de control](shots/01-central-1440.png)

## Qué incluye

| Área | Funcionalidad |
| --- | --- |
| Plataforma | Alta pública y alta interna de escuelas, validación, activación, suspensión, edición, eliminación en cascada y bitácora global. |
| Escuela | Panel operativo con KPIs, tendencia de asistencia, matrícula por grupo, alertas tempranas, cobranza y actividad. |
| Alumnos | Padrón con búsqueda y filtros, expediente 360° (resumen, familia y emergencia, académico, finanzas), alta/edición/baja y exportación CSV. |
| Profesores | Plantilla, especialidad, contrato, materias asignadas, grupos titulares, alta/edición/baja. |
| Materias | Mapa curricular por nivel, horas, docente responsable, carga por área y CRUD. |
| Grupos | Tarjetas de grupo con ocupación, titular, aula y turno; alta/edición y vínculo con alumnos y calificaciones. |
| Asistencia | Pase de lista por grupo y fecha con presente/retardo/ausente/justificado, resumen diario y serie semanal. |
| Calificaciones | Captura por grupo, materia y periodo (0–10), distribución, aprobados/reprobados y persistencia en el expediente. |
| Finanzas | Colegiaturas e inscripciones, cobrado/pendiente/vencido, tasa de cobranza y registro de pagos. |
| Comunicados | Composer segmentado por nivel o grupo, historial, tasa de apertura y detalle. |
| Usuarios y roles | Invitación, edición, suspensión y simulador de perfil (Director, Coordinador, Docente, Superadministrador). |
| Configuración | Datos institucionales, plan y licencias, ciclo operativo, respaldo JSON y suspensión/reactivación. |

## Capturas

| Vista | Pantalla |
| --- | --- |
| Panel de escuela | ![Panel de escuela](shots/02-escuela-resumen-1440.png) |
| Alumnos | ![Alumnos](shots/03-alumnos-1440.png) |
| Expediente 360° | ![Expediente](shots/04-expediente-1440.png) |
| Asistencia | ![Asistencia](shots/03-asistencia-1440.png) |
| Calificaciones | ![Calificaciones](shots/03-calificaciones-1440.png) |
| Finanzas | ![Finanzas](shots/03-finanzas-1440.png) |
| Alta pública | ![Alta](shots/10-alta-publica-1440.png) |
| Móvil 390 px | ![Móvil](shots/08-alumnos-390.png) |

Las capturas se regeneran con `node scripts/smoke.mjs` (requiere Chrome y `puppeteer-core`; ver “Verificación”).

## Stack

- **Bootstrap 5.3.3** vendorizado en `assets/vendor/bootstrap/` (sin CDN, funciona sin internet).
- **RBAC declarativo** en `src/ts/constants.ts`: roles y permisos `as const`, tipos derivados con `typeof` y un único `tienePermiso()` que gobierna navegación y botones.
- **TypeScript 5.9** con `strict: true`, compilado con `tsc` a JavaScript clásico. Sin bundler: `index.html` abre directo.
- **Plantillas HTML** en `src/views/*.html`, inlineadas a `assets/js/templates.js` por `npm run templates`. El markup de cada pantalla ya no se concatena dentro del `.ts`.
- **CSS propio** (`assets/css/theme.css`) que convierte Bootstrap en un tema tipo Carbon: IBM Plex, azul `#0f62fe`, esquinas rectas, capas grises, tablas con cebra y etiquetas monoespaciadas.
- **SVG propios** para iconos y gráficas (líneas, barras, dona y barras apiladas), sin librerías de charts.
- **localStorage** como persistencia (`aula-control.v2`), con fallback en memoria si el navegador bloquea el almacenamiento.

## Ejecutar

La versión publicada vive en **[manuelfullstackdev-cmyk.github.io/sistemaEscolar](https://manuelfullstackdev-cmyk.github.io/sistemaEscolar/)** (GitHub Pages, sin Jekyll). Para correrlo en local:

```bash
# 1. Abrir directamente
#    index.html en Chrome, Edge o Firefox. No requiere servidor.
```

Para compilar TypeScript:

```bash
npm install
npm run templates    # src/views/*.html → assets/js/templates.js
npm run build        # templates + tsc -p tsconfig.json → assets/js/
npm run dist         # build + dist/ listo para entregar (abre sin servidor)
npm run typecheck    # comprobación sin emitir
npm test             # datos (12) + rbac (12) + plantillas (19)
npm run e2e          # flujos CRUD en Chrome (requiere puppeteer-core)
npm run verify       # typecheck + build + test
```

El JavaScript compilado ya está incluido en `assets/js/`, por lo que la app funciona sin `npm install`.

## Publicación en GitHub Pages

El sitio es estático y no necesita backend: GitHub Pages sirve la **raíz de `main`** tal cual, con `assets/js/` ya compilado en el repositorio.

| Dato | Valor |
| --- | --- |
| URL | <https://manuelfullstackdev-cmyk.github.io/sistemaEscolar/> |
| Repositorio | `manuelfullstackdev-cmyk/sistemaEscolar` |
| Origen en Pages | rama `main`, carpeta `/` (raíz) |
| Build en Pages | ninguno: `assets/js/` se commitea |

Para publicar un cambio:

```bash
npm run build     # plantillas + tsc → assets/js/
git add -A && git commit -m "..." && git push origin main
```

- Las rutas son hash (`#/central`, `#/escuela/:id/alumnos`), así que **no hacen falta reescrituras ni SPA fallback**.
- `.nojekyll` desactiva Jekyll (sin él, GitHub intentaba interpretar los ejemplos `{{campo}}` de AGENTS.md).
- `404.html` cubre las rutas escritas sin `#`; es autocontenida y enlaza de vuelta al centro de control.
- `robots.txt` y `sitemap.xml` declaran la única URL indexable.
- La tarjeta social `assets/og-cover.png` (1200×630, ~49 KB) se declara en `og:image` junto con `canonical`, `og:url`, `og:image:alt` y `twitter:card`.
- Si prefieres que Pages compile en cada push, cambia el origen a **GitHub Actions** y añade un workflow `deploy-pages`; hoy no es necesario porque el JS compilado se commitea.

## Rutas

| Hash | Pantalla |
| --- | --- |
| `#/central` | Centro de control de la red |
| `#/central/escuelas` | Gestión de escuelas |
| `#/central/nueva` | Alta interna de escuela |
| `#/central/actividad` | Bitácora global |
| `#/alta` | Formulario público de alta |
| `#/escuela/:id/resumen` | Panel de la escuela |
| `#/escuela/:id/alumnos` | Padrón y expedientes |
| `#/escuela/:id/profesores` | Plantilla docente |
| `#/escuela/:id/materias` | Mapa curricular |
| `#/escuela/:id/grupos` | Grupos |
| `#/escuela/:id/asistencia` | Pase de lista |
| `#/escuela/:id/calificaciones` | Captura de calificaciones |
| `#/escuela/:id/finanzas` | Colegiaturas e inscripciones |
| `#/escuela/:id/comunicados` | Comunicación con familias |
| `#/escuela/:id/usuarios` | Usuarios y roles |
| `#/escuela/:id/configuracion` | Configuración y respaldo |

## Estructura

```text
index.html                      shell, sprite de iconos y carga de scripts
assets/
  css/theme.css                 tema Carbon sobre Bootstrap 5
  vendor/bootstrap/             Bootstrap 5.3.3 + licencia
  js/                           JavaScript compilado + plantillas inlineadas
src/
  ts/                           código TypeScript (namespace AC)
    constants.ts                RBAC: ROLES, PERMISOS, RolePermissions
    types.ts                    entidades, estados y contratos de UI
    seed.ts                     datos demo deterministas (4 escuelas, 234 alumnos)
    store.ts                    persistencia, CRUD, selectores y métricas
    charts.ts                   gráficas SVG sin dependencias
    ui.ts                       formularios, tablas, modales, offcanvas, toasts
    template.ts                 motor de plantillas ({{campo}}, #each, #if)
    app.ts                      shell, router por hash y permisos por rol
    views-central.ts            vistas del operador de la plataforma
    views-escuela.ts            panel, alumnos y expediente 360°
    views-escuela-admin.ts      académico, finanzas, comunicación y configuración
    globals.d.ts                tipos de Bootstrap y de AC.Templates
  views/                        markup de las vistas (.html, una por fragmento)
    finanzas*.html              finanzas, cargos e inscripciones
    alumnos*.html               padrón y tabla
    expediente-*.html           tabs del expediente 360° y shell del drawer
    escuela-*.html              panel, alertas y actividad
    central-*.html              centro de control, feed de la red y alta interna
    alta-*.html                 alta pública, formulario y éxito
    escuelas*.html              listado de escuelas
    actividad*.html             bitácora global
    profesores*.html            plantilla docente
    materias*.html              mapa curricular
    grupos.html                 tarjetas de grupo
    asistencia*.html            pase de lista
    calificaciones*.html        captura de calificaciones
    comunicados*.html           historial de comunicados
    usuarios*.html              equipo y roles
    configuracion.html          datos institucionales y plan
build/templates.mjs             inlinea src/views → assets/js/templates.js
build/dist.mjs                  empaqueta dist/ (HTML + assets + licencias)
dist/                           paquete generado; se abre con doble clic
docs/
  api-contract.md               contrato REST propuesto
  contract.d.ts                 tipos del contrato
  components.md                 componentes y convenciones de UI
  customization.md              temas, tokens y datos
  integration.md                cómo conectar un backend
  recipes.md                    recetas de extensión
tests/store.test.mjs            pruebas de integridad y métricas
tests/rbac.test.mjs             matriz de roles y permisos
tests/templates.test.mjs        pruebas del motor y de las plantillas
scripts/smoke.mjs               prueba de navegador y capturas
design/reference.html           HTML de referencia recibido
shots/                          evidencia visual (1440, 768 y 390 px)
```

## Diseño

Los tokens viven en `:root` dentro de `assets/css/theme.css` y se mapean a variables de Bootstrap (`--bs-primary`, `--bs-body-font-family`, `--bs-border-radius: 0`, etc.). Los valores clave:

| Token | Valor | Uso |
| --- | --- | --- |
| `--ac-blue` | `#0f62fe` | acciones, enlaces, indicadores |
| `--ac-ink` | `#161616` | texto principal |
| `--ac-muted` | `#525252` | texto secundario |
| `--ac-rule` | `#e0e0e0` | bordes y separadores |
| `--ac-surface` | `#f4f4f4` | capas, KPI, inputs |
| `--ac-green` | `#198038` | estados positivos |
| `--ac-amber` | `#8a5a00` | advertencias |
| `--ac-red` | `#da1e28` | errores y vencidos |
| `--ac-mono` | IBM Plex Mono | etiquetas, cifras, metadatos |

Las etiquetas son monoespaciadas en mayúsculas con tracking amplio; los títulos usan IBM Plex Sans en peso 300 con palabras clave en 600; las tarjetas y botones no tienen radio. Se respeta `prefers-reduced-motion` y se ofrecen estados de foco visibles.

## Roles y permisos

El selector **Vista como** de la barra lateral simula el perfil:

| Rol | Alcance |
| --- | --- |
| Superadministrador | Todo, incluido el centro de control y la eliminación de escuelas. |
| Director | Toda la escuela: alumnos, personal, finanzas, comunicación, usuarios y configuración. |
| Coordinador | Operación académica y de alumnos; sin finanzas, usuarios ni configuración. |
| Docente | Consulta de alumnos y captura de asistencia/calificaciones. |

No hay autenticación real: el cambio de rol es una simulación de producto para revisar navegación y permisos.

## Verificación

- `npm run typecheck`: 0 errores con `strict: true`.
- `npm run arch`: auditoría de arquitectura: cero concatenación de HTML, plantillas citadas y sin huérfanas, roles por constante, rutas de la documentación existentes y versión sincronizada.
- `npm test`: 12 pruebas de integridad referencial, determinismo del seed, persistencia y métricas, más 12 de RBAC y 19 del motor, los filtros y las plantillas.
- Prueba de navegador (`scripts/smoke.mjs`) sobre Chrome headless:
  - 0 errores de página y 0 errores de consola.
  - 11 vistas de escuela + 4 vistas centrales renderizadas.
  - Sin desbordamiento horizontal a 1440, 768 y 390 px.
  - Drawer de expediente a 760 px con backdrop y cuatro pestañas.
  - Capturas en `shots/`.
- Flujos E2E (`scripts/e2e.mjs`): alta de alumno (234 → 235), pase de lista (19/19 registros), registro de pago y alta de escuela (4 → 5), con 0 errores de consola.
- Datos: 4 escuelas, 234 alumnos, 15 docentes, 41 materias, 15 grupos, ~3,500 calificaciones, ~1,460 colegiaturas y 4,680 registros de asistencia (4 semanas).
- El detalle de la verificación está en [`docs/quality.md`](docs/quality.md).

## Alcance y limitaciones

- Datos **ficticios**; los CURP, teléfonos y correos son inventados y no válidos.
- Sin backend, sin autenticación real y sin multiusuario concurrente: la persistencia es del navegador.
- La bitácora y las métricas se recalculan en el cliente.
- El ciclo histórico solo filtra finanzas e inscripciones; la matrícula mostrada es la actual.
- Los pagos no se procesan: “Registrar pago” actualiza el estado local.
- Diseñado como prototipo de producto y base para conectar la API descrita en `docs/api-contract.md`.

## Accesibilidad

Enlace “Saltar al contenido”, un solo `h1` por vista, landmarks, etiquetas asociadas, validación nativa (`required`, `pattern`, `type=email`), `aria-live` en toasts, foco visible, cierre con `Escape`, trampa de foco básica en modales de Bootstrap y textos alternativos en iconos decorativos (`aria-hidden`).

Detalle, contraste medido, atajos de teclado y limitaciones en [`docs/accessibility.md`](docs/accessibility.md).

## Seguridad

Prototipo estático sin backend ni autenticación real: los datos demo viven en `localStorage` y los permisos son una simulación. El reporte de vulnerabilidades va por **Security → Report a vulnerability** del repositorio; alcance, riesgos conocidos y prácticas incluidas en [`SECURITY.md`](SECURITY.md).

## Licencia

Código MIT (ver `LICENSE`). Bootstrap 5.3.3 es MIT y las tipografías IBM Plex son SIL OFL 1.1; ver `THIRD-PARTY-NOTICES.md`.
