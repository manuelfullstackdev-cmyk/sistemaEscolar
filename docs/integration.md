# Integración con un backend

La app funciona hoy con `AC.Store` (localStorage). Para conectar la API de `docs/api-contract.md` sin reescribir las vistas, introduce una capa de servicios y mantén `Store` como caché/estado de sesión.

## Flujo actual

```text
vista → Store.add/update/remove → Store.state → localStorage
                 ↑
          selectores derivados (promedio, asistencia, adeudo)
```

Las vistas son síncronas: llaman a `Store` y vuelven a pintar. Un backend introduce latencia, paginación y errores, así que hay que añadir estados de carga y error a la capa de datos.

## Paso 1 — Cliente HTTP

Crea un módulo `api.ts` dentro de `src/ts/`:

```ts
namespace AC {
  export interface ApiResponse<T> {
    data: T;
    meta: { total: number; page: number; pageSize: number; generatedAt: string };
  }

  export interface ApiError {
    error: { code: string; message: string; details?: Array<{ field: string; message: string }>; requestId?: string };
  }

  export class Api {
    private static base = 'https://api.aulacontrol.mx/v1';

    private static token(): string | null {
      return localStorage.getItem('aula-control.token');
    }

    static async request<T>(path: string, init: RequestInit = {}): Promise<T> {
      const res = await fetch(this.base + path, {
        ...init,
        headers: {
          'Content-Type': 'application/json',
          ...(this.token() ? { Authorization: 'Bearer ' + this.token() } : {}),
          ...(init.headers || {})
        }
      });
      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiError | null;
        throw new Error(body?.error.message || 'Error ' + res.status);
      }
      if (res.status === 204) return undefined as T;
      const body = (await res.json()) as ApiResponse<T>;
      return body.data;
    }

    static get<T>(path: string): Promise<T> { return this.request<T>(path); }
    static post<T>(path: string, body: unknown): Promise<T> {
      return this.request<T>(path, { method: 'POST', body: JSON.stringify(body) });
    }
    static patch<T>(path: string, body: unknown): Promise<T> {
      return this.request<T>(path, { method: 'PATCH', body: JSON.stringify(body) });
    }
  }
}
```

Agrega `<script src="assets/js/api.js"></script>` después de `types.js`.

## Paso 2 — Modo mock / live

```ts
const USE_MOCK = localStorage.getItem('aula-control.mode') !== 'live';
```

- `mock`: `Store.init()` + seed (comportamiento actual).
- `live`: carga inicial desde `GET /escuelas`, `GET /me` y la escuela activa; guarda una copia normalizada en `Store.state` para que los selectores sigan funcionando.

No mezcles ambos en la misma vista: decide el modo en `app.boot()`.

## Paso 3 — Cargar el estado

En `app.ts`:

```ts
async function boot() {
  if (USE_MOCK) {
    Store.init();
  } else {
    const escuelas = await Api.get<Escuela[]>('/escuelas');
    const detalle = await Api.get<Escuela>('/escuelas/' + escuelas[0].id);
    Store.state = normalizarEstado(detalle, escuelas);
  }
  render();
}
```

`normalizarEstado` debe rellenar las colecciones que la API entrega por recurso (alumnos, grupos, materias...) o cargarlas bajo demanda. Para no bloquear el primer render, muestra un skeleton y carga el resto en segundo plano.

## Paso 4 — Mutaciones

Reemplaza las escrituras directas:

| Acción actual | Endpoint |
| --- | --- |
| `Store.add('alumnos', …)` | `POST /escuelas/{id}/alumnos` |
| `Store.update('alumnos', …)` | `PATCH /alumnos/{id}` |
| `Store.update('pagos', …, {estatus:'Pagado'})` | `POST /pagos/{id}/pagar` |
| Pase de lista | `PUT /grupos/{id}/asistencia` |
| Calificaciones | `PUT /grupos/{id}/calificaciones` |
| `Store.add('profesores', …)` | `POST /escuelas/{id}/profesores` |
| Comunicado | `POST /escuelas/{id}/comunicados` |
| Activar/suspender | `POST /escuelas/{id}/activar` · `/suspender` |
| Alta de escuela | `POST /escuelas` |

Patrón recomendado:

```ts
async function guardarAlumno(data: AlumnoCreateInput) {
  try {
    const creado = await Api.post<Alumno>('/escuelas/' + escuela.id + '/alumnos', data);
    Store.state.alumnos.push(creado);
    Store.save();
    UI.toast('Alumno registrado.', 'success');
    app.refresh();
  } catch (err) {
    UI.toast(err instanceof Error ? err.message : 'No se pudo guardar.', 'error');
  }
}
```

Mientras la petición está en vuelo, deshabilita el botón de envío y muestra un estado `aria-busy`. En los formularios, `onSubmit` puede devolver una promesa; hoy `UI.formModal` es síncrono, así que conviene extenderlo a `Promise<void | boolean | string>` y cerrar solo al resolver.

## Paso 5 — Paginación y filtros

Hoy las tablas filtran en cliente sobre la colección completa. Con la API:

- Envía `page`, `pageSize`, `q`, `nivel`, `grupoId`, `estatus`.
- Guarda `meta.total` para el paginador.
- Mantén los filtros en `AC.filters(...)` como ahora.
- No asumas que el total del cliente coincide con el del servidor.

## Paso 6 — Errores y sesión

- `401`: limpia el token y muestra la pantalla de acceso.
- `403`: oculta la acción o muestra “No tienes permiso”.
- `404`: cierra el drawer/expediente y refresca la lista.
- `409`: muestra el mensaje de conflicto (CCT, matrícula, correo duplicado).
- `422`: pinta `details[].field` junto al campo correspondiente.
- `5xx`: toast de error y opción “Reintentar”.

Centraliza el mapeo en `UI.formModal`/`Api` para no repetirlo en cada vista.

## Paso 7 — Autenticación

El prototipo simula el rol con el selector de la barra lateral. En producción:

- `POST /auth/login` → `{ token, user }`.
- Guarda el token en memoria o `sessionStorage` (no en `localStorage` si el riesgo XSS es alto).
- `GET /me` define `rol` y `escuelaId`.
- Reemplaza `AC.ui.role` por el rol del token y elimina el selector “Vista como” (o muéstralo solo a superadministradores para soporte).
- Añade un guard de rutas: si el rol no puede ver la vista, redirige al resumen.

## Paso 8 — Mantener la demo

Conserva el modo mock para ventas, pruebas y documentación:

- `?mode=live` o `localStorage.setItem('aula-control.mode','live')`.
- En mock, los IDs y matrículas se generan en cliente; en live, los genera el servidor. Ajusta `openStudentForm` para no enviar `matricula`.
- Los tests de `tests/store.test.mjs` siguen cubriendo el seed y los selectores; añade pruebas de contrato contra un servidor simulado (MSW o un stub de `fetch`).

## Checklist de integración

- [ ] `api.ts` con token, errores y timeout (`AbortController`).
- [ ] Carga inicial con skeleton y reintento.
- [ ] Mutaciones con `aria-busy` y deshabilitado.
- [ ] Paginación y filtros del servidor.
- [ ] Mapeo de errores 400/401/403/404/409/422/500.
- [ ] `GET /alumnos/{id}/expediente` para el drawer (una sola llamada).
- [ ] `Idempotency-Key` en pagos y pase de lista.
- [ ] Logout y expiración de sesión.
- [ ] Pruebas de contrato y de UI con el modo mock.
