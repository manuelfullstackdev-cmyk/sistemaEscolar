# Política de seguridad

## Alcance

Aula Control es un prototipo **estático** de control escolar K-12. No procesa pagos
ni autentica usuarios: el rol se simula desde el selector «Vista como». Los datos
son ficticios y viven en `localStorage` (`aula-control.v2`). La superficie de
riesgo es el frontend, los activos vendorizados y el host estático.

**En alcance:** XSS en la capa de render, manejo inseguro de entrada, activos de
terceros vulnerables y secretos commiteados.

**Fuera de alcance:** exactitud de los datos demo, funcionalidad de backend
ausente y la plataforma de GitHub Pages.

## Cómo reportar

No abras un issue público con el detalle. Usa **Security → Report a vulnerability**
del repositorio (reporte privado habilitado) e incluye:

- Versión (`package.json` / `CHANGELOG.md`).
- Navegador y sistema operativo.
- Pasos para reproducir.
- Impacto esperado.
- Evidencia sin datos personales.

## Qué está implementado

- TypeScript estricto y `npm run verify` como puerta: typecheck, build, 43 pruebas
  y auditoría de arquitectura.
- Plantillas con escape por defecto (`{{campo}}`); `{{{campo}}}` solo para HTML de
  confianza generado por helpers propios.
- Sin `eval`, sin scripts inline y sin secretos en el repositorio.
- Bootstrap 5.3.3 vendorizado con su licencia; dependencias fijadas por
  `package-lock.json`.
- Validación nativa de formularios y `localStorage` limitado a datos demo.
- Sin backend: no hay superficie de API ni credenciales que proteger.

## Riesgos conocidos

- `localStorage` es editable por el usuario: es estado demo, no una frontera de
  confianza. No uses este prototipo con datos de personas reales.
- Las fuentes se cargan desde Google Fonts: es una petición a un tercero.
- GitHub Pages sirve archivos estáticos sin cabeceras de seguridad propias
  (CSP, HSTS, `X-Frame-Options`).
- Sin autenticación real: los permisos son una simulación de producto.

## Versiones soportadas

La rama `1.x` recibe correcciones hasta la siguiente versión mayor.
