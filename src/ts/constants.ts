/* Aula Control — RBAC: roles, permisos y mapa de autorización.
 *
 * Fuente única de verdad para "quién puede ver qué" y "quién puede hacer qué".
 * `VIEWS_POR_ROL` y `can()` ya no duplican matrices: ambos derivan de aquí.
 */

namespace AC {
  export const ROLES = {
    SUPERADMIN: 'Superadministrador',
    DIRECTOR: 'Director',
    COORDINADOR: 'Coordinador',
    DOCENTE: 'Docente'
  } as const;

  export type UserRole = (typeof ROLES)[keyof typeof ROLES];

  export const PERMISOS = {
    /* Acceso a módulos */
    VER_RESUMEN: 'ver:resumen',
    VER_ALUMNOS: 'ver:alumnos',
    VER_PROFESORES: 'ver:profesores',
    VER_MATERIAS: 'ver:materias',
    VER_GRUPOS: 'ver:grupos',
    VER_ASISTENCIA: 'ver:asistencia',
    VER_CALIFICACIONES: 'ver:calificaciones',
    VER_FINANZAS: 'ver:finanzas',
    VER_COMUNICADOS: 'ver:comunicados',
    VER_USUARIOS: 'ver:usuarios',
    VER_CONFIGURACION: 'ver:configuracion',

    /* Acciones de escritura */
    CREAR_ALUMNO: 'alumnos:crear',
    EDITAR_ALUMNO: 'alumnos:editar',
    EDITAR_PROFESOR: 'profesores:editar',
    EDITAR_MATERIA: 'materias:editar',
    EDITAR_GRUPO: 'grupos:editar',
    GUARDAR_ASISTENCIA: 'asistencia:guardar',
    EDITAR_CALIFICACIONES: 'calificaciones:editar',
    ENVIAR_COMUNICADO: 'comunicados:enviar',
    EDITAR_USUARIOS: 'usuarios:editar',
    EDITAR_CONFIGURACION: 'configuracion:editar'
  } as const;

  export type Permission = (typeof PERMISOS)[keyof typeof PERMISOS];

  const TODOS_LOS_PERMISOS: readonly Permission[] = Object.keys(PERMISOS).map(
    (clave) => PERMISOS[clave as keyof typeof PERMISOS]
  );

  /** Mapa rol → permisos. Si un permiso no está en la lista, se niega. */
  export const RolePermissions: Record<UserRole, readonly Permission[]> = {
    [ROLES.SUPERADMIN]: TODOS_LOS_PERMISOS,
    [ROLES.DIRECTOR]: TODOS_LOS_PERMISOS,

    [ROLES.COORDINADOR]: [
      PERMISOS.VER_RESUMEN, PERMISOS.VER_ALUMNOS, PERMISOS.VER_PROFESORES, PERMISOS.VER_MATERIAS,
      PERMISOS.VER_GRUPOS, PERMISOS.VER_ASISTENCIA, PERMISOS.VER_CALIFICACIONES, PERMISOS.VER_COMUNICADOS,
      PERMISOS.CREAR_ALUMNO, PERMISOS.EDITAR_ALUMNO, PERMISOS.EDITAR_PROFESOR, PERMISOS.EDITAR_MATERIA,
      PERMISOS.EDITAR_GRUPO, PERMISOS.GUARDAR_ASISTENCIA, PERMISOS.EDITAR_CALIFICACIONES, PERMISOS.ENVIAR_COMUNICADO
    ],

    [ROLES.DOCENTE]: [
      PERMISOS.VER_RESUMEN, PERMISOS.VER_ALUMNOS, PERMISOS.VER_ASISTENCIA, PERMISOS.VER_CALIFICACIONES,
      PERMISOS.GUARDAR_ASISTENCIA, PERMISOS.EDITAR_CALIFICACIONES
    ]
  };

  /** Único punto de decisión de autorización. */
  export function tienePermiso(rol: UserRole, permiso: Permission): boolean {
    const permisos = RolePermissions[rol];
    return !!permisos && permisos.indexOf(permiso) !== -1;
  }

  /** Permiso que exige cada vista; una vista sin permiso no se muestra. */
  export const PERMISO_VISTA: Record<string, Permission> = {
    resumen: PERMISOS.VER_RESUMEN,
    alumnos: PERMISOS.VER_ALUMNOS,
    profesores: PERMISOS.VER_PROFESORES,
    materias: PERMISOS.VER_MATERIAS,
    grupos: PERMISOS.VER_GRUPOS,
    asistencia: PERMISOS.VER_ASISTENCIA,
    calificaciones: PERMISOS.VER_CALIFICACIONES,
    finanzas: PERMISOS.VER_FINANZAS,
    comunicados: PERMISOS.VER_COMUNICADOS,
    usuarios: PERMISOS.VER_USUARIOS,
    configuracion: PERMISOS.VER_CONFIGURACION
  };

  /** Rol de la sesión simulada. Lee `ui.role` para reflejar el selector "Vista como". */
  export const usuarioActual: { readonly rol: UserRole } = {
    get rol(): UserRole {
      return ui.role as UserRole;
    }
  };

  /** ¿Este rol puede abrir la vista? */
  export function canView(view: string): boolean {
    const permiso = PERMISO_VISTA[view];
    return !!permiso && tienePermiso(usuarioActual.rol, permiso);
  }

  /** ¿Este rol puede ejecutar la acción? Atajo de `tienePermiso` sobre la sesión. */
  export function can(permiso: Permission): boolean {
    return tienePermiso(usuarioActual.rol, permiso);
  }
}
