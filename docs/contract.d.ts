/**
 * Contrato tipado de la API de Aula Control (v1).
 * Copiar a un proyecto cliente o importar como referencia.
 * No depende de la implementación local (src/types.ts).
 */

export type ID = string;
export type ISODate = string;
export type ISODateTime = string;
export type MonedaMXN = number;

export type Modalidad = 'Privada' | 'Pública';
export type Nivel = 'Preescolar' | 'Primaria' | 'Secundaria' | 'Bachillerato';
export type Plan = 'Básico' | 'Pro' | 'Red';
export type EstatusEscuela = 'Activa' | 'Pendiente' | 'Suspendida';
export type EstatusAlumno = 'Activo' | 'Baja temporal' | 'Egresado';
export type EstatusPago = 'Pagado' | 'Pendiente' | 'Vencido';
export type EstatusInscripcion = 'Confirmada' | 'Pendiente' | 'En revisión';
export type EstadoAsistencia = 'Presente' | 'Retardo' | 'Ausente' | 'Justificado';
export type Rol = 'Superadministrador' | 'Director' | 'Coordinador' | 'Docente';

export interface Meta {
  total: number;
  page: number;
  pageSize: number;
  generatedAt: ISODateTime;
}

export interface ApiEnvelope<T> {
  data: T;
  meta: Meta;
}

export interface ApiErrorDetail {
  field: string;
  message: string;
}

export interface ApiErrorBody {
  error: {
    code: ApiErrorCode;
    message: string;
    details?: ApiErrorDetail[];
    requestId?: string;
  };
}

export type ApiErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'UNPROCESSABLE_ENTITY'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR';

export interface ContactoEmergencia {
  nombre: string;
  parentesco: string;
  telefono: string;
  telefono2: string;
}

export interface Escuela {
  id: ID;
  nombre: string;
  cct: string;
  modalidad: Modalidad;
  niveles: Nivel[];
  turno: string;
  direccion: string;
  ciudad: string;
  estado: string;
  cp: string;
  telefono: string;
  email: string;
  director: string;
  plan: Plan;
  estatus: EstatusEscuela;
  capacidad: number;
  cuota: MonedaMXN;
  ciclo: string;
  creadaEn: ISODate;
  notas: string;
}

export interface Alumno {
  id: ID;
  escuelaId: ID;
  matricula: string;
  nombres: string;
  apellidos: string;
  nombreCompleto: string;
  curp: string;
  fechaNacimiento: ISODate;
  sexo: 'F' | 'M';
  nivel: Nivel;
  grado: string;
  grupoId: ID;
  tutorId: ID;
  estatus: EstatusAlumno;
  fechaIngreso: ISODate;
  beca: number;
  colegiatura: MonedaMXN;
  tipoSangre: string;
  alergias: string;
  seguroMedico: string;
  medico: string;
  contactoEmergencia: ContactoEmergencia;
  autorizaSalida: boolean;
  autorizaFotos: boolean;
  notasMedicas: string;
  notas: string;
}

export interface Tutor {
  id: ID;
  escuelaId: ID;
  nombre: string;
  parentesco: string;
  telefono: string;
  telefono2: string;
  email: string;
  direccion: string;
  ocupacion: string;
  esPrincipal: boolean;
  alumnoIds: ID[];
}

export interface Profesor {
  id: ID;
  escuelaId: ID;
  nombre: string;
  email: string;
  telefono: string;
  especialidad: string;
  contrato: 'Tiempo completo' | 'Medio tiempo' | 'Por horas';
  estatus: 'Activo' | 'Inactivo';
  fechaIngreso: ISODate;
  cedula: string;
}

export interface Materia {
  id: ID;
  escuelaId: ID;
  clave: string;
  nombre: string;
  area: string;
  nivel: Nivel;
  horas: number;
  profesorId: ID | null;
}

export interface Grupo {
  id: ID;
  escuelaId: ID;
  nombre: string;
  nivel: Nivel;
  grado: string;
  ciclo: string;
  turno: string;
  aula: string;
  capacidad: number;
  titularId: ID | null;
}

export interface Asistencia {
  id: ID;
  escuelaId: ID;
  grupoId: ID;
  alumnoId: ID;
  fecha: ISODate;
  estado: EstadoAsistencia;
  registradoPor: ID | null;
}

export interface Calificacion {
  id: ID;
  escuelaId: ID;
  alumnoId: ID;
  materiaId: ID;
  grupoId: ID;
  ciclo: string;
  periodo: '1' | '2' | '3';
  valor: number;
  registradoPor: ID | null;
  fecha: ISODate;
}

export interface Pago {
  id: ID;
  escuelaId: ID;
  alumnoId: ID;
  ciclo: string;
  concepto: string;
  monto: MonedaMXN;
  vencimiento: ISODate;
  estatus: EstatusPago;
  metodo: string;
  fechaPago: ISODate | '';
  referencia: string;
}

export interface Inscripcion {
  id: ID;
  escuelaId: ID;
  alumnoId: ID;
  ciclo: string;
  tipo: 'Nueva' | 'Reinscripción' | 'Inscripción';
  estatus: EstatusInscripcion;
  fecha: ISODate;
  monto: MonedaMXN;
  beca: number;
  observaciones: string;
}

export interface Comunicado {
  id: ID;
  escuelaId: ID;
  titulo: string;
  canal: 'WhatsApp institucional' | 'Correo familiar' | 'Portal de familias' | 'SMS';
  segmento: string;
  cuerpo: string;
  enviados: number;
  apertura: number;
  estatus: string;
  fecha: ISODate;
  autor: string;
}

export interface Usuario {
  id: ID;
  escuelaId: ID | null;
  nombre: string;
  email: string;
  rol: Rol;
  estatus: 'Activo' | 'Inactivo';
  ultimoAcceso: ISODateTime | '';
}

export interface Actividad {
  id: ID;
  escuelaId: ID | null;
  tipo: 'alta' | 'alumno' | 'profesor' | 'asistencia' | 'calificacion' | 'pago' | 'comunicado' | 'plataforma';
  texto: string;
  actor: string;
  fecha: ISODateTime;
}

export interface SchoolStats {
  activos: number;
  docentes: number;
  grupos: number;
  materias: number;
  asistencia: number;
  promedio: number;
  cobrado: MonedaMXN;
  pendiente: MonedaMXN;
  vencido: MonedaMXN;
  tasaCobranza: number;
  alertas: number;
  capacidadUso: number;
}

export interface GlobalStats {
  escuelas: number;
  activas: number;
  pendientes: number;
  suspendidas: number;
  alumnos: number;
  docentes: number;
  ingresos: MonedaMXN;
  alertas: number;
}

/* --------------------------------------------------------------- requests */

export interface EscuelaCreateInput {
  nombre: string;
  cct: string;
  modalidad: Modalidad;
  niveles: Nivel[];
  turno: string;
  direccion: string;
  ciudad: string;
  estado: string;
  cp: string;
  telefono: string;
  email: string;
  director: string;
  plan: Plan;
  capacidad: number;
  cuota: number;
  ciclo?: string;
  aceptaTerminos: boolean;
}

export interface AlumnoCreateInput {
  nombres: string;
  apellidos: string;
  fechaNacimiento: ISODate;
  sexo: 'F' | 'M';
  curp?: string;
  nivel: Nivel;
  grupoId: ID;
  estatus?: EstatusAlumno;
  fechaIngreso: ISODate;
  beca?: number;
  tipoSangre: string;
  alergias?: string;
  seguroMedico?: string;
  medico?: string;
  notasMedicas?: string;
  autorizaSalida?: boolean;
  autorizaFotos?: boolean;
  contactoEmergencia?: Partial<ContactoEmergencia>;
  tutor: {
    nombre: string;
    parentesco: string;
    telefono: string;
    telefono2?: string;
    email: string;
    direccion?: string;
    ocupacion?: string;
  };
}

export interface AsistenciaBulkInput {
  fecha: ISODate;
  registros: Array<{ alumnoId: ID; estado: EstadoAsistencia }>;
}

export interface CalificacionesBulkInput {
  materiaId: ID;
  periodo: '1' | '2' | '3';
  registros: Array<{ alumnoId: ID; valor: number }>;
}

export interface PagoInput {
  monto: MonedaMXN;
  fechaPago: ISODate;
  metodo: 'Transferencia' | 'Efectivo' | 'Tarjeta' | 'Domiciliación' | 'Depósito';
  referencia?: string;
}

export interface Expediente {
  alumno: Alumno;
  tutor: Tutor | null;
  calificaciones: Calificacion[];
  asistencia: {
    porcentaje: number | null;
    resumen: Record<EstadoAsistencia, number>;
    ultimos: Asistencia[];
  };
  inscripcion: Inscripcion | null;
  pagos: Pago[];
  adeudo: MonedaMXN;
}

/* -------------------------------------------------------------- endpoints */

export interface Endpoints {
  'GET /escuelas': { query: { estatus?: EstatusEscuela; modalidad?: Modalidad; plan?: Plan; q?: string }; response: ApiEnvelope<Escuela[]> };
  'POST /escuelas': { body: EscuelaCreateInput; response: ApiEnvelope<Escuela> };
  'GET /escuelas/:id': { response: ApiEnvelope<Escuela> };
  'PATCH /escuelas/:id': { body: Partial<Escuela>; response: ApiEnvelope<Escuela> };
  'DELETE /escuelas/:id': { response: void };
  'POST /escuelas/:id/activar': { response: ApiEnvelope<Escuela> };
  'POST /escuelas/:id/suspender': { response: ApiEnvelope<Escuela> };

  'GET /escuelas/:id/alumnos': { query: { nivel?: Nivel; grupoId?: ID; estatus?: EstatusAlumno; q?: string; page?: number; pageSize?: number }; response: ApiEnvelope<Alumno[]> };
  'POST /escuelas/:id/alumnos': { body: AlumnoCreateInput; response: ApiEnvelope<Alumno> };
  'GET /alumnos/:id/expediente': { response: ApiEnvelope<Expediente> };
  'PATCH /alumnos/:id': { body: Partial<Alumno>; response: ApiEnvelope<Alumno> };

  'GET /grupos/:id/asistencia': { query: { fecha: ISODate }; response: ApiEnvelope<Asistencia[]> };
  'PUT /grupos/:id/asistencia': { body: AsistenciaBulkInput; response: ApiEnvelope<Asistencia[]> };
  'GET /grupos/:id/calificaciones': { query: { materiaId: ID; periodo: '1' | '2' | '3'; ciclo?: string }; response: ApiEnvelope<Calificacion[]> };
  'PUT /grupos/:id/calificaciones': { body: CalificacionesBulkInput; response: ApiEnvelope<Calificacion[]> };

  'GET /escuelas/:id/pagos': { query: { ciclo?: string; estatus?: EstatusPago; q?: string }; response: ApiEnvelope<Pago[]> };
  'POST /pagos/:id/pagar': { body: PagoInput; response: ApiEnvelope<Pago> };
  'GET /escuelas/:id/inscripciones': { query: { ciclo?: string; estatus?: EstatusInscripcion }; response: ApiEnvelope<Inscripcion[]> };
  'POST /inscripciones/:id/confirmar': { response: ApiEnvelope<Inscripcion> };

  'GET /escuelas/:id/comunicados': { response: ApiEnvelope<Comunicado[]> };
  'POST /escuelas/:id/comunicados': { body: Omit<Comunicado, 'id' | 'enviados' | 'apertura' | 'estatus' | 'fecha' | 'autor'>; response: ApiEnvelope<Comunicado> };

  'GET /escuelas/:id/usuarios': { response: ApiEnvelope<Usuario[]> };
  'POST /escuelas/:id/usuarios': { body: { nombre: string; email: string; rol: Rol }; response: ApiEnvelope<Usuario> };
  'PATCH /usuarios/:id': { body: Partial<Pick<Usuario, 'nombre' | 'email' | 'rol' | 'estatus'>>; response: ApiEnvelope<Usuario> };

  'GET /actividad': { query: { escuelaId?: ID; tipo?: Actividad['tipo']; desde?: ISODate; hasta?: ISODate; page?: number; pageSize?: number }; response: ApiEnvelope<Actividad[]> };
  'GET /escuelas/:id/resumen': { response: ApiEnvelope<SchoolStats> };
  'GET /plataforma/resumen': { response: ApiEnvelope<GlobalStats> };
}
