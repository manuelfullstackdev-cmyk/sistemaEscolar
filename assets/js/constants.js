"use strict";
/* Aula Control — RBAC: roles, permisos y mapa de autorización.
 *
 * Fuente única de verdad para "quién puede ver qué" y "quién puede hacer qué".
 * `VIEWS_POR_ROL` y `can()` ya no duplican matrices: ambos derivan de aquí.
 */
var AC;
(function (AC) {
    AC.ROLES = {
        SUPERADMIN: 'Superadministrador',
        DIRECTOR: 'Director',
        COORDINADOR: 'Coordinador',
        DOCENTE: 'Docente'
    };
    AC.PERMISOS = {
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
    };
    const TODOS_LOS_PERMISOS = Object.keys(AC.PERMISOS).map((clave) => AC.PERMISOS[clave]);
    /** Mapa rol → permisos. Si un permiso no está en la lista, se niega. */
    AC.RolePermissions = {
        [AC.ROLES.SUPERADMIN]: TODOS_LOS_PERMISOS,
        [AC.ROLES.DIRECTOR]: TODOS_LOS_PERMISOS,
        [AC.ROLES.COORDINADOR]: [
            AC.PERMISOS.VER_RESUMEN, AC.PERMISOS.VER_ALUMNOS, AC.PERMISOS.VER_PROFESORES, AC.PERMISOS.VER_MATERIAS,
            AC.PERMISOS.VER_GRUPOS, AC.PERMISOS.VER_ASISTENCIA, AC.PERMISOS.VER_CALIFICACIONES, AC.PERMISOS.VER_COMUNICADOS,
            AC.PERMISOS.CREAR_ALUMNO, AC.PERMISOS.EDITAR_ALUMNO, AC.PERMISOS.EDITAR_PROFESOR, AC.PERMISOS.EDITAR_MATERIA,
            AC.PERMISOS.EDITAR_GRUPO, AC.PERMISOS.GUARDAR_ASISTENCIA, AC.PERMISOS.EDITAR_CALIFICACIONES, AC.PERMISOS.ENVIAR_COMUNICADO
        ],
        [AC.ROLES.DOCENTE]: [
            AC.PERMISOS.VER_RESUMEN, AC.PERMISOS.VER_ALUMNOS, AC.PERMISOS.VER_ASISTENCIA, AC.PERMISOS.VER_CALIFICACIONES,
            AC.PERMISOS.GUARDAR_ASISTENCIA, AC.PERMISOS.EDITAR_CALIFICACIONES
        ]
    };
    /** Único punto de decisión de autorización. */
    function tienePermiso(rol, permiso) {
        const permisos = AC.RolePermissions[rol];
        return !!permisos && permisos.indexOf(permiso) !== -1;
    }
    AC.tienePermiso = tienePermiso;
    /** Permiso que exige cada vista; una vista sin permiso no se muestra. */
    AC.PERMISO_VISTA = {
        resumen: AC.PERMISOS.VER_RESUMEN,
        alumnos: AC.PERMISOS.VER_ALUMNOS,
        profesores: AC.PERMISOS.VER_PROFESORES,
        materias: AC.PERMISOS.VER_MATERIAS,
        grupos: AC.PERMISOS.VER_GRUPOS,
        asistencia: AC.PERMISOS.VER_ASISTENCIA,
        calificaciones: AC.PERMISOS.VER_CALIFICACIONES,
        finanzas: AC.PERMISOS.VER_FINANZAS,
        comunicados: AC.PERMISOS.VER_COMUNICADOS,
        usuarios: AC.PERMISOS.VER_USUARIOS,
        configuracion: AC.PERMISOS.VER_CONFIGURACION
    };
    /** Rol de la sesión simulada. Lee `ui.role` para reflejar el selector "Vista como". */
    AC.usuarioActual = {
        get rol() {
            return AC.ui.role;
        }
    };
    /** ¿Este rol puede abrir la vista? */
    function canView(view) {
        const permiso = AC.PERMISO_VISTA[view];
        return !!permiso && tienePermiso(AC.usuarioActual.rol, permiso);
    }
    AC.canView = canView;
    /** ¿Este rol puede ejecutar la acción? Atajo de `tienePermiso` sobre la sesión. */
    function can(permiso) {
        return tienePermiso(AC.usuarioActual.rol, permiso);
    }
    AC.can = can;
})(AC || (AC = {}));
