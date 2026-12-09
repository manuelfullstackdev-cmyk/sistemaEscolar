/* Aula Control — modelo de dominio y contratos compartidos.
 *
 * Solo tipos e interfaces (se borran al compilar) más las constantes de
 * identidad. Los tipos de UI (FieldOpt, ModalOptions, BarItem…) viven aquí para
 * que ui.ts, charts.ts y las vistas compartan contrato sin imports.
 */

namespace AC {
  export const APP_NAME = 'Aula Control';
  export const APP_VERSION = '1.14.0'; // Debe coincidir con package.json (lo valida npm run arch).

  export type Rol = UserRole;
  export type Nivel = 'Preescolar' | 'Primaria' | 'Secundaria' | 'Bachillerato';
  export type Plan = 'Básico' | 'Pro' | 'Red';
  export type EstatusEscuela = 'Activa' | 'Pendiente' | 'Suspendida';
  export type EstatusAlumno = 'Activo' | 'Baja temporal' | 'Egresado';
  export type EstatusPago = 'Pagado' | 'Pendiente' | 'Vencido';
  export type EstatusInscripcion = 'Confirmada' | 'Pendiente' | 'En revisión';
  export type EstadoAsistencia = 'Presente' | 'Retardo' | 'Ausente' | 'Justificado';

  export interface ContactoEmergencia {
    nombre: string;
    parentesco: string;
    telefono: string;
    telefono2: string;
  }

  export interface Escuela {
    id: string;
    nombre: string;
    cct: string;
    modalidad: 'Privada' | 'Pública';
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
    cuota: number;
    ciclo: string;
    creadaEn: string;
    asistenciaSerie: number[];
    notas: string;
    prefijo?: string;
  }

  export interface Alumno {
    id: string;
    escuelaId: string;
    matricula: string;
    nombres: string;
    apellidos: string;
    nombreCompleto: string;
    curp: string;
    fechaNacimiento: string;
    sexo: 'F' | 'M';
    nivel: Nivel;
    grado: string;
    grupoId: string;
    tutorId: string;
    estatus: EstatusAlumno;
    fechaIngreso: string;
    beca: number;
    colegiatura: number;
    tipoSangre: string;
    alergias: string;
    seguroMedico: string;
    medico: string;
    contactoEmergencia: ContactoEmergencia;
    autorizaSalida: boolean;
    autorizaFotos: boolean;
    notasMedicas: string;
    notas: string;
    createdAt: string;
  }

  export interface Tutor {
    id: string;
    escuelaId: string;
    nombre: string;
    parentesco: string;
    telefono: string;
    telefono2: string;
    email: string;
    direccion: string;
    ocupacion: string;
    esPrincipal: boolean;
    alumnoIds: string[];
    createdAt: string;
  }

  export interface Profesor {
    id: string;
    escuelaId: string;
    nombre: string;
    email: string;
    telefono: string;
    especialidad: string;
    contrato: string;
    estatus: 'Activo' | 'Inactivo';
    fechaIngreso: string;
    cedula: string;
    createdAt: string;
  }

  export interface Materia {
    id: string;
    escuelaId: string;
    clave: string;
    nombre: string;
    area: string;
    nivel: Nivel;
    horas: number;
    profesorId: string | null;
    createdAt: string;
  }

  export interface Grupo {
    id: string;
    escuelaId: string;
    nombre: string;
    nivel: Nivel;
    grado: string;
    ciclo: string;
    turno: string;
    aula: string;
    capacidad: number;
    titularId: string | null;
    createdAt: string;
  }

  export interface Inscripcion {
    id: string;
    escuelaId: string;
    alumnoId: string;
    ciclo: string;
    tipo: string;
    estatus: EstatusInscripcion;
    fecha: string;
    monto: number;
    beca: number;
    observaciones: string;
  }

  export interface Pago {
    id: string;
    escuelaId: string;
    alumnoId: string;
    ciclo: string;
    concepto: string;
    monto: number;
    vencimiento: string;
    estatus: EstatusPago;
    metodo: string;
    fechaPago: string;
    referencia: string;
  }

  export interface Asistencia {
    id: string;
    escuelaId: string;
    grupoId: string;
    alumnoId: string;
    fecha: string;
    estado: EstadoAsistencia;
    registradoPor: string | null;
    registradoEn?: string;
  }

  export interface Calificacion {
    id: string;
    escuelaId: string;
    alumnoId: string;
    materiaId: string;
    grupoId: string;
    ciclo: string;
    periodo: string;
    valor: number;
    registradoPor: string | null;
    fecha: string;
  }

  export interface Comunicado {
    id: string;
    escuelaId: string;
    titulo: string;
    canal: string;
    segmento: string;
    cuerpo: string;
    enviados: number;
    apertura: number;
    estatus: string;
    fecha: string;
    autorId: string | null;
    autor?: string;
  }

  export interface Usuario {
    id: string;
    escuelaId: string | null;
    nombre: string;
    email: string;
    rol: Rol;
    estatus: 'Activo' | 'Inactivo';
    ultimoAcceso: string;
    creadoEn: string;
  }

  export interface Actividad {
    id: string;
    escuelaId: string | null;
    tipo: string;
    texto: string;
    actor: string;
    fecha: string;
  }

  export interface AppConfig {
    ciclo: string;
    ciclos: string[];
    moneda: string;
    zonaHoraria: string;
  }

  export interface AppMeta {
    producto: string;
    version: string;
    hoy: string;
    creadoEn: string;
    demo: boolean;
    nota: string;
    actualizadoEn?: string;
  }

  export interface AppState {
    version: number;
    meta: AppMeta;
    config: AppConfig;
    escuelas: Escuela[];
    alumnos: Alumno[];
    tutores: Tutor[];
    profesores: Profesor[];
    materias: Materia[];
    grupos: Grupo[];
    inscripciones: Inscripcion[];
    pagos: Pago[];
    asistencia: Asistencia[];
    calificaciones: Calificacion[];
    comunicados: Comunicado[];
    usuarios: Usuario[];
    actividad: Actividad[];
  }

  export type CollectionName =
    | 'escuelas' | 'alumnos' | 'tutores' | 'profesores' | 'materias' | 'grupos'
    | 'inscripciones' | 'pagos' | 'asistencia' | 'calificaciones'
    | 'comunicados' | 'usuarios' | 'actividad';

  export type CollectionItem<K extends CollectionName> = AppState[K][number];

  export interface SchoolStats {
    alumnos: number;
    activos: number;
    docentes: number;
    grupos: number;
    materias: number;
    promedio: number;
    asistencia: number;
    cobrado: number;
    pendiente: number;
    vencido: number;
    totalCobranza: number;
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
    ingresos: number;
    alertas: number;
  }

  export interface AlertaFila {
    alumno: Alumno;
    promedio: number | null;
    asistencia: number | null;
    adeudo: number;
  }

  export interface DrawerState {
    type: 'alumno';
    id: string;
  }

  export interface UiState {
    role: Rol;
    drawer: DrawerState | null;
    drawerTab: string;
    filters: Record<string, any>;
    lastSchoolId?: string;
  }

  export type Option = string | { value: string; label: string };

  export interface FieldOpt {
    type?: 'text' | 'email' | 'tel' | 'number' | 'date' | 'select' | 'textarea' | 'checkbox' | 'checks' | 'section';
    name: string;
    label: string;
    span?: number;
    required?: boolean;
    options?: Option[];
    placeholder?: string;
    help?: string;
    min?: number | string;
    max?: number | string;
    step?: number;
    pattern?: string;
    maxlength?: number;
    minlength?: number;
    rows?: number;
    disabled?: boolean;
    autocomplete?: string;
    inputmode?: string;
    value?: any;
  }

  export interface RouteState {
    scope: 'central' | 'escuela' | 'public';
    view?: string;
    escuelaId?: string;
  }

  export interface ChartSeries {
    name: string;
    color: string;
    values: (number | null)[];
  }

  export interface LineChartOpts {
    labels: string[];
    series: ChartSeries[];
    min?: number;
    max?: number;
    threshold?: { value: number; label: string };
    ariaLabel?: string;
    area?: boolean;
  }

  export interface BarItem {
    label: string;
    value: number;
    tone?: 'warn' | 'error' | 'alt';
  }
}
