# Accesibilidad

Objetivo: **WCAG 2.2 AA** razonable para una interfaz administrativa. No hay
auditoría con lectores de pantalla reales; este documento describe lo que está
implementado y cómo comprobarlo.

## Lo que está implementado

- `lang="es-MX"`, viewport y un solo `h1` por vista (`UI.pageHead`).
- Enlace «Saltar al contenido» hacia `#main` que mueve el foco a la región
  principal (`app.ts`, `boot()`).
- Landmarks (`header`, `nav` con `aria-label`, `main`), `aria-current="page"` en
  la navegación activa.
- Formularios con `<label for>`, `required`, `pattern`, `type` y validación
  nativa; los errores se marcan con `.is-invalid` y se anuncian en `#ac-form-error`
  (`role="alert"`).
- Foco visible global con `:focus-visible` (outline de 2 px) y refuerzo en botones.
- Modales y offcanvas de Bootstrap con foco atrapado, cierre con `Esc` y botón
  «Cerrar» etiquetado.
- Toasts dentro de `#toast-root` con `aria-live="polite"`.
- La búsqueda de finanzas conserva foco y posición del cursor al re-renderizar.
- Tablas con `th scope="col"` y estados escritos, no solo por color.
- Iconos decorativos con `aria-hidden="true"` y sprite SVG inline.
- `prefers-reduced-motion: reduce` desactiva animaciones y transiciones.
- Medidores con `role="progressbar"` y `aria-valuenow` cuando aplica.

## Teclado

| Tecla | Acción |
| --- | --- |
| `Tab` / `Shift+Tab` | Recorrer controles |
| `Enter` / `Espacio` | Activar botón, enlace o pestaña |
| `Esc` | Cerrar modal, drawer o menú lateral |
| `Tab` con el skip link enfocado | Saltar al contenido |
| `←` / `→` | Cambiar de pestaña en tabs de Bootstrap |
| `↑` / `↓` | Recorrer selects nativos |

## Contraste medido

Ratios calculados con la luminancia relativa WCAG sobre los tokens del tema:

| Texto | Fondo | Ratio |
| --- | --- | --- |
| `#161616` | `#ffffff` | 18.10:1 |
| `#525252` | `#ffffff` | 7.81:1 |
| `#0f62fe` | `#ffffff` | 5.00:1 |
| `#ffffff` | `#0f62fe` | 5.00:1 |
| `#da1e28` | `#ffffff` | 5.00:1 |
| `#198038` | `#ffffff` | 5.02:1 |
| `#8a5a00` | `#ffffff` | 5.93:1 |

Todos ≥ 4.5:1 para texto normal. Los badges combinan fondo suave con texto
oscuro; si se cambia la paleta, hay que recalcular el par concreto.

## Limitaciones conocidas

- Sin auditoría con NVDA/JAWS/VoiceOver: pendiente una pasada manual.
- Las tablas anchas hacen scroll horizontal en móvil: no rompen el layout, pero
  exigen gesto.
- Al cambiar de ruta por hash no se anuncia la nueva vista a lectores de pantalla.
- Las ayudas de formulario (`help`) son texto adyacente, sin `aria-describedby`.
- Los gráficos SVG exponen un `aria-label` global, pero no una tabla de datos
  alternativa.

## Cómo verificarlo

1. `npm run verify` y `node scripts/smoke.mjs`: 0 errores de consola y 0 overflow
   en 1440, 768 y 390 px.
2. Recorrido manual: `Tab` desde la URL debe enfocar el skip link; `Enter` deja el
   foco en `main`.
3. Abrir el expediente y cerrar con `Esc`; el foco debe volver al control de origen.
4. Escribir en la búsqueda de finanzas y confirmar que el foco permanece.
5. Zoom al 200 %: sin pérdida de contenido ni scroll horizontal.
