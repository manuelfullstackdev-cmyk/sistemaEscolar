# Personalización

## Dónde se cambia el diseño

Todo el tema está en `assets/css/theme.css`. No edites `assets/vendor/bootstrap/bootstrap.min.css`; se sobrescribe con variables y reglas propias.

### Tokens base

| Variable | Valor | Uso |
| --- | --- | --- |
| `--ac-blue` | `#0f62fe` | acciones y acentos |
| `--ac-blue-dark` | `#0043ce` | hover |
| `--ac-blue-soft` | `#edf4ff` | selección y fondos suaves |
| `--ac-ink` | `#161616` | texto |
| `--ac-muted` | `#525252` | texto secundario |
| `--ac-rule` | `#e0e0e0` | bordes |
| `--ac-rule-strong` | `#8d8d8d` | bordes de campos |
| `--ac-surface` | `#f4f4f4` | capas, inputs, KPI |
| `--ac-green` / `--ac-green-soft` | `#198038` / `#defbe6` | positivo |
| `--ac-amber` / `--ac-amber-soft` | `#8a5a00` / `#fcf4d6` | advertencia |
| `--ac-red` / `--ac-red-soft` | `#da1e28` / `#fff1f1` | error |
| `--ac-purple` / `--ac-purple-soft` | `#6929c4` / `#f6f2ff` | plan Red, gráficas |
| `--ac-mono` | IBM Plex Mono | etiquetas y cifras |
| `--ac-sans` | IBM Plex Sans | texto y títulos |

### Cambiar la marca

1. Color primario: edita `--ac-blue` y `--bs-primary` / `--bs-primary-rgb`. Bootstrap 5.3 no deriva `.btn-primary` de `--bs-primary`, por eso el tema redefine `--bs-btn-*` en `.btn-primary`; ajusta ambos si cambias el color.
2. Nombre del producto: `APP_NAME` en `src/ts/types.ts` (se usa en títulos, cabecera y `document.title`).
3. Marca de la cabecera: `.ac-brand-mark` y el texto en `brandHtml()` (`src/ts/app.ts`).
4. Favicon: agrega `assets/img/favicon.svg` y un `<link rel="icon">` en `index.html`.

### Tipografía

Las fuentes se cargan de Google Fonts en `index.html`. Para uso sin internet, descarga los `.woff2` a `assets/fonts/`, declara `@font-face` en `theme.css` y elimina el `<link>` de Google Fonts. Ajusta `--ac-sans` y `--ac-mono`.

### Densidad y radios

- Los radios están a `0` en `:root` (`--bs-border-radius*`) para el look Carbon. Si quieres bordes suaves, cambia esas variables y las reglas `.btn`, `.card`, `.form-control` y `.ac-badge` (el badge usa píldora a propósito).
- La altura de controles se controla con `min-height` en `.btn` (40 px) y `.form-control`/`.form-select` (42 px).
- La escala tipográfica está en `.ac-page-title`, `.ac-section-title`, `.ac-panel-title` y `.ac-eyebrow`.

## Datos de demostración

`src/ts/seed.ts` genera un `AppState` determinista. Cambia:

- Escuelas: arreglo `ESCUELAS_DEF` (nombre, CCT, niveles, grupos, docentes, comunicados, capacidades).
- Alumnos por grupo: campo `alumnos` de cada grupo.
- Cuotas y becas: `cuota` de la escuela; los porcentajes de beca se sortean en el generador.
- Calificaciones y asistencia: constantes del generador (`ability`, `baseFloor`, `lowProfile`).
- Ciclos: `CICLO_ACTUAL`, `CICLO_ANTERIOR` y `CICLOS`.
- Catálogo curricular: `MATERIAS_POR_NIVEL`.

Después de cambiar el seed:

```bash
npm run build
npm test
```

El test verifica integridad referencial y determinismo. Ajusta los conteos esperados en `tests/store.test.mjs` si cambias el número de alumnos o grupos.

### Reiniciar la demo

En la interfaz, “Restablecer demo” borra el estado persistido y vuelve a `createSeedData()`. También puedes ejecutar en la consola:

```js
localStorage.removeItem('aula-control.v2');
location.reload();
```

### Nueva versión del esquema

Si cambias campos obligatorios:

1. Incrementa `SCHEMA` en `src/ts/store.ts` y `version` en el seed.
2. La carga descarta estados con versión distinta (vuelve al seed). Para conservar datos, agrega una migración en `Store.init()` antes de asignar `this.state`.
3. Documenta el cambio en `CHANGELOG.md`.

## Planes y límites

`docs` y la configuración usan estos límites de licencia:

| Plan | Alumnos |
| --- | --- |
| Básico | 250 |
| Pro | 600 |
| Red | 1,500 |

Están en `src/ts/views-escuela-admin.ts` (`configuracion`) y en la narrativa del alta. Cámbialos en ambos sitios o extráelos a una constante compartida en `types.ts` si necesitas una sola fuente.

## Roles

La matriz está en `src/ts/app.ts` (`VIEWS_POR_ROL`, `can()`):

- `Superadministrador`: todo.
- `Director`: toda la escuela.
- `Coordinador`: académico y alumnos, sin finanzas/usuarios/configuración.
- `Docente`: lectura de alumnos + captura de asistencia/calificaciones.

Para agregar un rol: amplía `Rol` en `src/ts/types.ts`, `VIEWS_POR_ROL`, la matriz de `can()`, las opciones del selector de rol y, si aplica, los usuarios del seed.

## Ciclo escolar

`Store.cycle()` alimenta las vistas. El selector de la cabecera cambia `state.config.ciclo` y se persiste. Finanzas e inscripciones se filtran por ciclo; la matrícula de alumnos es la actual. Para filtros históricos completos habría que versionar la pertenencia de grupo por ciclo (hoy no se modela).
