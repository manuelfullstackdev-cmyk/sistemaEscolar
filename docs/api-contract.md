# Contrato de API — Aula Control

Contrato propuesto para conectar el prototipo a un backend real. La interfaz actual consume `AC.Store` (localStorage); `docs/integration.md` explica cómo sustituirlo por estos endpoints sin reescribir las vistas.

## Convenciones

- Base URL: `https://api.aulacontrol.mx/v1`
- Formato: JSON UTF-8.
- Autenticación: `Authorization: Bearer <jwt>`.
- Fechas: `YYYY-MM-DD`; timestamps ISO 8601 con zona (`2026-12-08T08:41:00-06:00`).
- Dinero: enteros en MXN (sin centavos). `monto: 4850`.
- IDs: strings con prefijo (`ESC-01`, `ALU-0001`).
- Paginación: `page` (1-based) y `pageSize` (máx. 100, default 25).
- Filtros de texto: `q` busca en nombre, matrícula, clave o correo según el recurso.
- Orden: `sort=campo` o `sort=-campo` (descendente).

### Envelope de éxito

Toda respuesta con cuerpo usa:

```json
{
  "data": { },
  "meta": {
    "total": 234,
    "page": 1,
    "pageSize": 25,
    "generatedAt": "2026-12-08T16:00:00-06:00"
  }
}
```

Para listas, `data` es un arreglo y `meta.total` es el total filtrado (no el de la página).

### Envelope de error

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "La CCT ya está registrada.",
    "details": [
      { "field": "cct", "message": "Ya existe una escuela con esta clave." }
    ],
    "requestId": "req_01J8Z3K4"
  }
}
```

Códigos estables: `VALIDATION_ERROR`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `UNPROCESSABLE_ENTITY`, `RATE_LIMITED`, `INTERNAL_ERROR`.

### Códigos HTTP

| Código | Uso |
| --- | --- |
| 200 | Lectura o actualización exitosa. |
| 201 | Recurso creado (`Location` con la URL). |
| 204 | Eliminación o acción sin cuerpo. |
| 400 | Petición mal formada (JSON, query o paginación inválidos). |
| 401 | Token ausente, expirado o inválido. |
| 403 | Rol sin permiso sobre la escuela o el recurso. |
| 404 | Recurso inexistente o fuera del tenant. |
| 409 | Conflicto de unicidad (CCT, matrícula, correo, inscripción duplicada). |
| 422 | Entidad válida en forma pero regla de negocio incumplida (p. ej. calificación fuera de 0–10, grupo lleno). |
| 429 | Límite de peticiones. |
| 500 | Error interno. |

## Recursos

### Escuela

```json
{
  "id": "ESC-01",
  "nombre": "Colegio Alfa Centenario",
  "cct": "09PES0123X",
  "modalidad": "Privada",
  "niveles": ["Preescolar", "Primaria", "Secundaria"],
  "turno": "Matutino",
  "direccion": "Av. Universidad 1240, Col. Del Valle",
  "ciudad": "Ciudad de México",
  "estado": "Ciudad de México",
  "cp": "03100",
  "telefono": "55 5524 8810",
  "email": "contacto@alfa.ejemplo.mx",
  "director": "Laura Iturbide",
  "plan": "Red",
  "estatus": "Activa",
  "capacidad": 178,
  "cuota": 4850,
  "ciclo": "2026-2027",
  "creadaEn": "2021-08-16",
  "notas": ""
}
```

`estatus`: `Activa | Pendiente | Suspendida`. `plan`: `Básico | Pro | Red`.

- `GET /escuelas?estatus=&modalidad=&plan=&q=`
- `POST /escuelas` — alta pública o interna; crea la escuela en `Pendiente`, un usuario `Director` y la estructura base (un grupo por nivel + materias sugeridas).
- `GET /escuelas/{id}`
- `PATCH /escuelas/{id}`
- `DELETE /escuelas/{id}` — solo `Superadministrador`; cascada sobre alumnos, tutores, docentes, materias, grupos, inscripciones, pagos, asistencia, calificaciones, comunicados y usuarios.
- `POST /escuelas/{id}/activar`
- `POST /escuelas/{id}/suspender`

### Alumno

```json
{
  "id": "ALU-0001",
  "escuelaId": "ESC-01",
  "matricula": "ALF26-0001",
  "nombres": "María Fernanda",
  "apellidos": "García López",
  "nombreCompleto": "María Fernanda García López",
  "curp": "GALM190102MDFRPR04",
  "fechaNacimiento": "2019-01-02",
  "sexo": "F",
  "nivel": "Preescolar",
  "grado": "3°",
  "grupoId": "GRP-001",
  "tutorId": "TUT-0001",
  "estatus": "Activo",
  "fechaIngreso": "2021-08-16",
  "beca": 0,
  "colegiatura": 4850,
  "tipoSangre": "O+",
  "alergias": "Ninguna",
  "seguroMedico": "IMSS",
  "medico": "Dr. ...",
  "contactoEmergencia": {
    "nombre": "Patricia García López",
    "parentesco": "Abuela",
    "telefono": "55 8479 8924",
    "telefono2": ""
  },
  "autorizaSalida": true,
  "autorizaFotos": true,
  "notasMedicas": "",
  "notas": ""
}
```

`estatus`: `Activo | Baja temporal | Egresado`. `sexo`: `F | M`.

- `GET /escuelas/{id}/alumnos?nivel=&grupoId=&estatus=&q=&page=&pageSize=`
- `POST /escuelas/{id}/alumnos` — crea alumno + tutor principal en una transacción.
- `GET /alumnos/{id}`
- `PATCH /alumnos/{id}`
- `DELETE /alumnos/{id}` — baja lógica; el histórico se conserva.
- `GET /alumnos/{id}/expediente` — devuelve alumno, tutor, contacto de emergencia, promedios por materia, asistencia, inscripción y pagos. Evita N+1 en el drawer.

### Tutor

```json
{
  "id": "TUT-0001",
  "escuelaId": "ESC-01",
  "nombre": "Patricia García López",
  "parentesco": "Madre",
  "telefono": "55 8479 8924",
  "telefono2": "",
  "email": "patricia.garcia@familias.ejemplo.mx",
  "direccion": "Av. Reforma 412, Ciudad de México",
  "ocupacion": "Contadora",
  "esPrincipal": true,
  "alumnoIds": ["ALU-0001"]
}
```

- `GET /escuelas/{id}/tutores?q=`
- `GET /tutores/{id}`
- `PATCH /tutores/{id}`
- `POST /tutores/{id}/alumnos` — vincula hermanos.

### Profesor

```json
{
  "id": "PRO-001",
  "escuelaId": "ESC-01",
  "nombre": "Roberto Salgado",
  "email": "roberto.salgado@alfa.ejemplo.mx",
  "telefono": "55 1288 4410",
  "especialidad": "Matemáticas",
  "contrato": "Tiempo completo",
  "estatus": "Activo",
  "fechaIngreso": "2019-08-19",
  "cedula": "CED-100000"
}
```

`contrato`: `Tiempo completo | Medio tiempo | Por horas`. `estatus`: `Activo | Inactivo`.

- `GET /escuelas/{id}/profesores?estatus=&q=`
- `POST /escuelas/{id}/profesores`
- `PATCH /profesores/{id}`
- `POST /profesores/{id}/baja` · `POST /profesores/{id}/reactivar`

### Materia

```json
{
  "id": "MAT-001",
  "escuelaId": "ESC-01",
  "clave": "PRE-PM",
  "nombre": "Pensamiento matemático",
  "area": "Matemáticas",
  "nivel": "Preescolar",
  "horas": 3,
  "profesorId": "PRO-001"
}
```

`profesorId` puede ser `null` (“sin asignar”).

- `GET /escuelas/{id}/materias?nivel=&area=&q=`
- `POST /escuelas/{id}/materias`
- `PATCH /materias/{id}`
- `DELETE /materias/{id}` — 409 si tiene calificaciones y no se envía `?cascade=true`.

### Grupo

```json
{
  "id": "GRP-001",
  "escuelaId": "ESC-01",
  "nombre": "Preescolar 3° A",
  "nivel": "Preescolar",
  "grado": "3°",
  "ciclo": "2026-2027",
  "turno": "Matutino",
  "aula": "P-01",
  "capacidad": 24,
  "titularId": "PRO-001"
}
```

- `GET /escuelas/{id}/grupos?nivel=&ciclo=`
- `POST /escuelas/{id}/grupos`
- `PATCH /grupos/{id}` — 422 si `capacidad < alumnos inscritos`.
- `DELETE /grupos/{id}` — 409 si tiene alumnos.
- `GET /grupos/{id}/alumnos`

### Asistencia

```json
{
  "id": "ASI-00001",
  "escuelaId": "ESC-01",
  "grupoId": "GRP-001",
  "alumnoId": "ALU-0001",
  "fecha": "2026-12-08",
  "estado": "Presente",
  "registradoPor": "PRO-001"
}
```

`estado`: `Presente | Retardo | Ausente | Justificado`.

- `GET /grupos/{id}/asistencia?fecha=2026-12-08`
- `PUT /grupos/{id}/asistencia` — reemplaza el pase de lista del día:

```json
{
  "fecha": "2026-12-08",
  "registros": [
    { "alumnoId": "ALU-0001", "estado": "Presente" },
    { "alumnoId": "ALU-0002", "estado": "Ausente" }
  ]
}
```

- `GET /escuelas/{id}/asistencia/resumen?desde=&hasta=` — porcentajes por día y grupo.

### Calificación

```json
{
  "id": "CAL-00001",
  "escuelaId": "ESC-01",
  "alumnoId": "ALU-0001",
  "materiaId": "MAT-001",
  "grupoId": "GRP-001",
  "ciclo": "2026-2027",
  "periodo": "2",
  "valor": 8.6,
  "registradoPor": "PRO-001",
  "fecha": "2026-12-04"
}
```

`periodo`: `1 | 2 | 3`. `valor`: número entre 0 y 10 con un decimal.

- `GET /grupos/{id}/calificaciones?materiaId=&periodo=&ciclo=`
- `PUT /grupos/{id}/calificaciones` — reemplaza las calificaciones de la materia y periodo:

```json
{
  "materiaId": "MAT-001",
  "periodo": "2",
  "registros": [ { "alumnoId": "ALU-0001", "valor": 8.6 } ]
}
```

- `GET /alumnos/{id}/calificaciones?ciclo=`

### Colegiatura (pago)

```json
{
  "id": "PAG-0001",
  "escuelaId": "ESC-01",
  "alumnoId": "ALU-0001",
  "ciclo": "2026-2027",
  "concepto": "Colegiatura diciembre 2026",
  "monto": 4850,
  "vencimiento": "2026-12-10",
  "estatus": "Pendiente",
  "metodo": "",
  "fechaPago": "",
  "referencia": ""
}
```

`estatus`: `Pagado | Pendiente | Vencido`. La transición a `Vencido` es automática cuando `vencimiento < hoy` y no está pagado.

- `GET /escuelas/{id}/pagos?ciclo=&estatus=&q=`
- `POST /escuelas/{id}/pagos` — emisión individual o masiva (`alumnoIds`).
- `POST /pagos/{id}/pagar` — body `{ monto, fechaPago, metodo, referencia }`; responde 200 con el pago actualizado.

### Inscripción

```json
{
  "id": "INS-0001",
  "escuelaId": "ESC-01",
  "alumnoId": "ALU-0001",
  "ciclo": "2026-2027",
  "tipo": "Reinscripción",
  "estatus": "Confirmada",
  "fecha": "2026-11-18",
  "monto": 2668,
  "beca": 0,
  "observaciones": ""
}
```

`tipo`: `Nueva | Reinscripción | Inscripción`. `estatus`: `Confirmada | Pendiente | En revisión`.

- `GET /escuelas/{id}/inscripciones?ciclo=&estatus=`
- `POST /inscripciones/{id}/confirmar`
- `PATCH /inscripciones/{id}`

### Comunicado

```json
{
  "id": "COM-0001",
  "escuelaId": "ESC-01",
  "titulo": "Reunión de padres de familia",
  "canal": "WhatsApp institucional",
  "segmento": "Nivel Primaria",
  "cuerpo": "Estimadas familias…",
  "enviados": 120,
  "apertura": 91,
  "estatus": "Enviado",
  "fecha": "2026-12-02",
  "autor": "Laura Iturbide"
}
```

`canal`: `WhatsApp institucional | Correo familiar | Portal de familias | SMS`.

- `GET /escuelas/{id}/comunicados`
- `POST /escuelas/{id}/comunicados`
- `GET /comunicados/{id}`

### Usuario

```json
{
  "id": "USR-002",
  "escuelaId": "ESC-01",
  "nombre": "Laura Iturbide",
  "email": "direccion@alfa.ejemplo.mx",
  "rol": "Director",
  "estatus": "Activo",
  "ultimoAcceso": "2026-12-08T08:41:00-06:00"
}
```

`rol`: `Superadministrador | Director | Coordinador | Docente`.

- `GET /escuelas/{id}/usuarios`
- `POST /escuelas/{id}/usuarios` — invitación.
- `PATCH /usuarios/{id}` — rol, estatus o nombre; no permite eliminar al último `Director` activo.
- `GET /me` — usuario y escuela activa.

### Actividad

```json
{
  "id": "ACT-0001",
  "escuelaId": "ESC-01",
  "tipo": "pago",
  "texto": "Pago registrado: Colegiatura diciembre 2026.",
  "actor": "Administración",
  "fecha": "2026-12-06T13:02:00-06:00"
}
```

`tipo`: `alta | alumno | profesor | asistencia | calificacion | pago | comunicado | plataforma`.

- `GET /actividad?escuelaId=&tipo=&desde=&hasta=&page=`
- `GET /escuelas/{id}/actividad?limit=6`

### Métricas

- `GET /escuelas/{id}/resumen` →

```json
{
  "activos": 97,
  "docentes": 5,
  "grupos": 6,
  "materias": 15,
  "asistencia": 95.3,
  "promedio": 8.1,
  "cobrado": 1386621,
  "pendiente": 398187,
  "vencido": 0,
  "tasaCobranza": 78,
  "alertas": 8,
  "capacidadUso": 54
}
```

- `GET /plataforma/resumen` →

```json
{
  "escuelas": 4,
  "activas": 3,
  "pendientes": 1,
  "suspendidas": 0,
  "alumnos": 223,
  "docentes": 15,
  "ingresos": 618595,
  "alertas": 18
}
```

## Reglas de autorización

| Recurso | Superadministrador | Director | Coordinador | Docente |
| --- | --- | --- | --- | --- |
| Escuelas (alta/edición/borrado) | ✔ | — | — | — |
| Alumnos (lectura) | ✔ | ✔ | ✔ | ✔ |
| Alumnos (alta/edición/baja) | ✔ | ✔ | ✔ | — |
| Profesores / materias / grupos | ✔ | ✔ | ✔ | — |
| Asistencia / calificaciones (captura) | ✔ | ✔ | ✔ | ✔ |
| Finanzas | ✔ | ✔ | — | — |
| Comunicados (envío) | ✔ | ✔ | ✔ | — |
| Usuarios y configuración | ✔ | ✔ | — | — |
| Actividad global | ✔ | — | — | — |

Todo request debe validar que el recurso pertenece a la escuela del token (`escuelaId`). Un `404` es preferible a un `403` cuando el recurso es de otro tenant, para no filtrar existencia.

## Idempotencia y concurrencia

- `POST /pagos/{id}/pagar` y `PUT .../asistencia` aceptan `Idempotency-Key`.
- `PATCH` usa `If-Match` con `ETag` opcional; un conflicto devuelve `409`.
- Las altas de alumno generan matrícula en el servidor; el cliente nunca la envía.
- El alta de escuela genera `ESC-xx` en el servidor.

## Exportaciones

Las vistas exportan CSV en el cliente. Para exportaciones grandes, el backend puede ofrecer:

- `GET /escuelas/{id}/export/alumnos.csv`
- `GET /escuelas/{id}/export/colegiaturas.csv?ciclo=`
- `GET /escuelas/{id}/export/respaldo.json`

## Ejemplo de error 422

```json
{
  "error": {
    "code": "UNPROCESSABLE_ENTITY",
    "message": "La calificación debe estar entre 0 y 10.",
    "details": [
      { "field": "registros[3].valor", "message": "12.5 está fuera del rango permitido." }
    ],
    "requestId": "req_01J8Z4M2"
  }
}
```
