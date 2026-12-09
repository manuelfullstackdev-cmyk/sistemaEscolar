# Recetas de extensión

## 1. Agregar un campo al alumno

1. `src/ts/types.ts` → agrega la propiedad a `Alumno` (y a `AlumnoCreateInput` si aplica).
2. `src/ts/seed.ts` → inclúyela en el objeto `alumno` para que los datos demo la tengan.
3. `src/ts/views-escuela.ts` → añade el `FieldOpt` en `openStudentForm` y el valor en `values`.
4. Inclúyela en `payload` dentro de `onSubmit`.
5. Si debe verse en el expediente, agrégala a `tabResumen` o `tabFamilia`.
6. `npm run build && npm test`.

Ejemplo: “Número de seguro social”.

```ts
// types.ts
nss?: string;

// seed.ts (objeto alumno)
nss: '',

// openStudentForm
{ name: 'nss', label: 'NSS', span: 2, maxlength: 11 },

// payload
nss: data.nss || ''
```

## 2. Agregar una vista nueva

1. Crea la función en `src/ts/views-escuela-admin.ts` (o en un archivo nuevo cargado en `index.html`):

```ts
export function horarios(view: HTMLElement, ctx: { school: Escuela }): void {
  const school = ctx.school;
  view.innerHTML = '<div class="ac-stack">' +
    head(school, { title: 'Horarios', helper: 'Distribución semanal por grupo.' }) +
    UI.empty({ icon: 'clock', title: 'Sin horarios', message: 'Aún no hay horarios capturados.' }) +
    '</div>';
}
```

2. Añádela a `schoolNav()` y a `VIEWS_POR_ROL` en `src/ts/app.ts`.
3. Agrega el icono al sprite de `index.html` si es nuevo.
4. Prueba `#/escuela/ESC-01/horarios`.
5. Si tiene datos, agrega la colección a `AppState`, al seed y a los tests.

## 3. Agregar un KPI

```ts
UI.kpi({
  label: 'Índice de retención',
  value: '94.2%',
  sub: 'ciclo 2026-2027',
  delta: '+1.8 pts',
  deltaClass: 'delta-pos'
})
```

Colócalo en un `div.col-12.col-sm-6.col-xl-3` dentro de `.row.g-3`. Calcula el valor en `Store` si es una métrica de dominio (no en la vista).

## 4. Exportar otra tabla a CSV

```ts
UI.downloadCSV('horarios-' + school.cct + '.csv', [
  { label: 'Grupo', value: (r: Horario) => r.grupoId },
  { label: 'Materia', value: (r: Horario) => Store.materia(r.materiaId)?.nombre ?? '' },
  { label: 'Día', key: 'dia' },
  { label: 'Inicio', key: 'inicio' }
], filas);
```

`UI.downloadCSV` agrega BOM UTF-8 (Excel abre bien los acentos) y escapa comillas.

## 5. Agregar un rol

1. `Rol` en `types.ts`.
2. `VIEWS_POR_ROL` y `can()` en `app.ts`.
3. Opciones del selector `roleFooter()`.
4. Usuarios demo en `seed.ts` si quieres probarlo.
5. Texto en `roleCopy` de la vista de usuarios.

## 6. Cambiar el ciclo activo y los datos históricos

`Store.setCycle('2025-2026')` cambia la vista de finanzas e inscripciones. Para que la matrícula también sea histórica hay que modelar la pertenencia a grupo por ciclo:

```ts
interface MatriculaCiclo {
  alumnoId: string;
  grupoId: string;
  ciclo: string;
  estatus: EstatusAlumno;
}
```

Luego `Store.alumnosDeGrupo(grupoId, ciclo)` filtra por esa tabla. Es un cambio de esquema: sube `SCHEMA`, migra el seed y actualiza los tests.

## 7. Importar alumnos desde CSV (cliente)

1. Agrega un botón “Importar CSV” en `alumnos`.
2. Lee el archivo con `FileReader` y separa por líneas.
3. Mapea encabezados (`nombre, apellidos, nivel, grupo, tutor, telefono`).
4. Valida cada fila contra grupos existentes y tutores.
5. Muestra un resumen de errores antes de confirmar.
6. Inserta con `Store.state.alumnos.push(...)` y un solo `Store.save()` al final.

Para producción, haz la importación en el servidor con un endpoint `POST /escuelas/{id}/alumnos/import` y validación transaccional.

## 8. Respaldo y restauración

La escuela ya descarga un JSON en **Configuración**. Para restaurar en el prototipo:

```ts
const data = JSON.parse(texto);
Store.state.alumnos.push(...data.alumnos);
Store.state.tutores.push(...data.tutores);
Store.save();
```

En producción, la restauración debe ser un endpoint con validación de tenant y versionado de esquema.

## 9. Conectar una pasarela de pagos

1. Sustituye `registrarPago()` por una llamada a `POST /pagos/{id}/intent` que devuelva la sesión del proveedor (Stripe, Conekta, Mercado Pago).
2. Redirige o monta el widget.
3. En el webhook del backend, marca el pago como `Pagado`.
4. En el cliente, consulta `GET /pagos/{id}` al volver y refresca.
5. Nunca marques un pago como pagado solo con la respuesta del navegador.

## 10. Agregar una gráfica

```ts
Charts.line({
  labels: ['Ene', 'Feb', 'Mar'],
  series: [{ name: 'Ingresos', color: '#0f62fe', values: [120, 150, 170] }],
  min: 0, max: 200,
  ariaLabel: 'Ingresos mensuales'
});
```

Envuelve el resultado en `<div class="ac-chart">`. Para una dona: `Charts.ring({ value, label, sub })`.

## 11. Cambiar el formulario público de alta

`src/ts/views-central.ts` → `schoolFields()` y `crearEscuela()`. Si agregas un campo:

- Añádelo a `Escuela`.
- Guárdalo en `crearEscuela`.
- Muéstralo en el éxito (`showAltaSuccess`) o en configuración.
- Si es obligatorio, agrégalo también al `PATCH` de edición.

## 12. Probar una vista rápido

```js
// Consola del navegador
location.hash = '#/escuela/ESC-01/calificaciones';
AC.Store.reset();          // vuelve al seed
AC.ui.role = 'Docente';    // simula permisos
AC.app.refresh();
```

## 13. Depurar datos

```js
// Estado completo
JSON.parse(localStorage.getItem('aula-control.v2'));
// Métricas de una escuela
AC.Store.statsEscuela('ESC-01');
// Alertas
AC.Store.alertasEscuela('ESC-01');
```

Evita mutar `AC.Store.state` sin llamar a `AC.Store.save()`: la vista se refresca pero el cambio no persiste.
