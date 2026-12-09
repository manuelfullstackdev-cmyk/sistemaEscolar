# Avisos de terceros

Aula Control usa los siguientes componentes de terceros.

## Bootstrap 5.3.3

- Sitio: https://getbootstrap.com/
- Código: `assets/vendor/bootstrap/bootstrap.min.css`,
  `assets/vendor/bootstrap/bootstrap.bundle.min.js`.
- Licencia: MIT. El texto íntegro está en
  `assets/vendor/bootstrap/LICENSE`.
- Uso: grid, componentes (cards, tablas, formularios, modales, offcanvas,
  toasts, paginación, badges y utilidades). El tema Carbon de
  `assets/css/theme.css` se aplica encima.

## IBM Plex Sans e IBM Plex Mono

- Sitio: https://www.ibm.com/plex/
- Licencia: SIL Open Font License 1.1.
- Uso: tipografía de la interfaz, cargada desde Google Fonts en `index.html`.
  No se redistribuyen archivos de fuente.

## Iconografía

Los iconos son SVG propios, dibujados sobre una retícula de 24 px e incluidos
como sprite en `index.html`. Están inspirados en la geometría de iconos de
trazo habitual (Lucide/Feather, licencia ISC/MIT), sin copiar sus archivos.

## Datos de demostración

Nombres, CURP, teléfonos, correos y direcciones son ficticios y se generan de
forma determinista en `src/ts/seed.ts`. Cualquier parecido con personas reales es
coincidencia. Los CURP de ejemplo no son válidos ante autoridades fiscales.
