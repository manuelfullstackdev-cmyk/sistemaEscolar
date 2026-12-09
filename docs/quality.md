# Evidencia de calidad

Fecha de la verificación: 2026-12-08.

## TypeScript

```bash
npm run typecheck
```

- `tsconfig.json`: `strict: true`, `noImplicitAny: false` (los datos de
  formulario se leen como `Record<string, any>`), `skipLibCheck: true`.
- 0 errores de compilación.
- Salida en `assets/js/` (scripts clásicos, sin bundler).

## Pruebas de datos

```bash
npm test
```

`tests/store.test.mjs` carga `assets/js/types.js`, `seed.js` y `store.js` en un
`vm` con `localStorage` falso y comprueba:

1. Determinismo del seed.
2. 4 escuelas, 234 alumnos y colecciones de apoyo.
3. IDs únicos por colección.
4. Integridad referencial alumno → escuela, grupo, tutor.
5. Integridad de materias, grupos y docentes.
6. Un usuario Director por escuela.
7. Colegiaturas solo para escuelas con cuota y monto con beca.
8. Calificaciones y asistencia con referencias válidas.
9. Persistencia y recarga desde `localStorage`.
10. Métricas derivadas coherentes.
11. Criterio de alertas tempranas.
12. `reset()` restaura el seed exacto.

Resultado: **12/12 pruebas aprobadas**.

## Prueba de navegador

```bash
node scripts/smoke.mjs
```

Chrome headless 131 (Windows), viewport 1440×1000, 768×1024 y 390×844.

Resultados:

- 0 `pageerror`.
- 0 errores de consola.
- 15 vistas recorridas (más alta pública y actividad).
- Sin desbordamiento horizontal (`scrollWidth === innerWidth`) en 1440, 768 y
  390.
- Drawer del expediente a 760 px, 4 pestañas, backdrop activo.
- Capturas en `shots/`:

| Archivo | Contenido |
| --- | --- |
| `01-central-1440.png` | Centro de control |
| `02-escuela-resumen-1440.png` | Panel de escuela |
| `03-alumnos-1440.png` | Padrón |
| `04-expediente-1440.png` | Drawer 360° |
| `03-asistencia-1440.png` | Pase de lista |
| `03-calificaciones-1440.png` | Captura de calificaciones |
| `03-finanzas-1440.png` | Colegiaturas |
| `05-escuelas-1440.png` | Gestión de escuelas |
| `06-alta-1440.png` | Alta de escuela |
| `07-central-390.png` | Centro de control móvil |
| `08-alumnos-390.png` | Alumnos móvil |
| `09-resumen-768.png` | Panel en tablet |

## Flujos E2E

```bash
node scripts/e2e.mjs
```

Recorre los flujos que el smoke de navegación no ejercita:

- Alta de alumno desde el modal: 234 → 235, expediente abierto con el nombre correcto.
- Pase de lista: 19/19 registros para el grupo y fecha seleccionados.
- Registro de pago desde la pestaña Finanzas del expediente.
- Alta de escuela desde el centro de control: 4 → 5, estatus `Pendiente`.
- 0 `pageerror` y 0 errores de consola.

Esta prueba detectó que el `pattern` de teléfono
`[0-9+()\\s-]{8,20}` era inválido para el motor de expresiones de Chrome
(`v` flag) y generaba errores al llamar `checkValidity()`. Se corrigió a
`[0-9+\\s\\-]{8,20}`.

![Alta de escuela E2E](../shots/12-e2e-alta-escuela.png)

## Datos y volumen

- 4 escuelas (3 activas, 1 pendiente).
- 234 alumnos, 15 docentes, 15 grupos, 41 materias.
- ~3,500 calificaciones, ~1,460 colegiaturas, 4,680 registros de asistencia
  (20 días hábiles).
- Estado serializado en `localStorage` por debajo del límite típico de 5 MB.

## Revisión manual

- Contraste de texto principal `#161616` sobre `#ffffff` y `#f4f4f4` ≥ 7:1.
- Estados de foco visibles en botones, enlaces, inputs y segmentos de
  asistencia.
- Enlace de salto al contenido y un `h1` por vista.
- Iconos decorativos con `aria-hidden`; botones de icono con `aria-label`.
- Modales/offcanvas con `aria-modal`, cierre con `Escape` y foco inicial.
- Toasts con `aria-live="polite"`.
- `prefers-reduced-motion` desactiva animaciones.
- Tablas anchas con scroll horizontal en móvil; sin overflow de página.

## Limitaciones conocidas

- Sin autenticación real ni backend; el rol es una simulación.
- Datos ficticios y CURP no válidos.
- El ciclo histórico filtra finanzas e inscripciones, no la matrícula.
- Los pagos no se procesan contra una pasarela.
- La concurrencia multiusuario no está resuelta (localStorage por navegador).
