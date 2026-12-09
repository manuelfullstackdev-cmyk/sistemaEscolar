"use strict";
/* Aula Control — datos demo deterministas (K-12 México, todo ficticio).
 *
 * Contrato:
 *   - createSeedData() devuelve siempre el mismo AppState: el LCG usa semillas
 *     fijas, así que los tests pueden afirmar conteos exactos y las capturas
 *     son reproducibles. No uses Math.random() aquí.
 *   - 4 escuelas (3 activas + 1 pendiente), 234 alumnos, 15 docentes, 15 grupos,
 *     41 materias, ~3,500 calificaciones, ~1,460 colegiaturas y 4 semanas de
 *     asistencia. Si cambias un conteo, actualiza tests, README y AGENTS.
 *   - Nombres, CURP, teléfonos y correos son inventados: no introduzcas PII real.
 */
var AC;
(function (AC) {
    const HOY = '2026-12-08';
    const CICLO_ACTUAL = '2026-2027';
    const CICLO_ANTERIOR = '2025-2026';
    const CICLOS = [CICLO_ACTUAL, CICLO_ANTERIOR];
    /* Vocabulario ficticio para generar personas y direcciones. */
    const NOMBRES = [
        'María Fernanda', 'Santiago', 'Ximena', 'Mateo', 'Valentina', 'Emiliano', 'Regina', 'Leonardo',
        'Camila', 'Sebastián', 'Renata', 'Diego', 'Daniela', 'Alejandro', 'Sofía', 'Joaquín',
        'Mariana', 'Rodrigo', 'Paula', 'Iker', 'Victoria', 'Adrián', 'Natalia', 'Héctor',
        'Jimena', 'Luis Ángel', 'Fátima', 'Bruno', 'Abril', 'Maximiliano', 'Elena', 'Tomás',
        'Ana Lucía', 'Emilio', 'Isabella', 'Gael', 'Miranda', 'Axel', 'Dulce María', 'Eduardo'
    ];
    const APELLIDOS = [
        'García', 'Hernández', 'Martínez', 'López', 'González', 'Pérez', 'Rodríguez', 'Sánchez',
        'Ramírez', 'Cruz', 'Flores', 'Gómez', 'Morales', 'Vázquez', 'Reyes', 'Jiménez',
        'Torres', 'Díaz', 'Gutiérrez', 'Mendoza', 'Ruiz', 'Aguilar', 'Ortiz', 'Castillo',
        'Romero', 'Salazar', 'Chávez', 'Domínguez', 'Guerrero', 'Rojas'
    ];
    const ADULTOS = [
        'Patricia', 'Carlos', 'Elena', 'Roberto', 'Silvia', 'Fernando', 'Claudia', 'Esteban',
        'Sandra', 'Nicolás', 'Verónica', 'Gustavo', 'Mónica', 'Raúl', 'Adriana', 'Jorge',
        'Leticia', 'Óscar', 'Gabriela', 'Héctor', 'Rocío', 'Arturo', 'Beatriz', 'Manuel'
    ];
    const OCUPACIONES = [
        'Comerciante', 'Docente', 'Ingeniera', 'Contador', 'Enfermera', 'Arquitecto',
        'Empleada bancaria', 'Consultor', 'Diseñadora', 'Chofer', 'Abogada', 'Técnico'
    ];
    const SANGRE = ['O+', 'O+', 'A+', 'B+', 'AB+', 'O-', 'A-'];
    const ALERGIAS = ['Ninguna', 'Ninguna', 'Ninguna', 'Penicilina', 'Cacahuates', 'Polen', 'Lácteos', 'Mariscos'];
    const SEGUROS = ['IMSS', 'ISSSTE', 'GNP', 'AXA', 'Sin seguro', 'Seguro escolar'];
    const CALLES = ['Av. Reforma', 'Calle 5 de Mayo', 'Av. Juárez', 'Priv. Allende', 'Calle Morelos', 'Av. Hidalgo', 'Calle Zaragoza', 'And. Insurgentes'];
    AC.MATERIAS_POR_NIVEL = {
        Preescolar: [
            { clave: 'PRE-PM', nombre: 'Pensamiento matemático', area: 'Matemáticas', horas: 3 },
            { clave: 'PRE-LC', nombre: 'Lenguaje y comunicación', area: 'Lenguaje', horas: 4 },
            { clave: 'PRE-EX', nombre: 'Exploración del entorno', area: 'Ciencias', horas: 3 },
            { clave: 'PRE-AM', nombre: 'Arte y movimiento', area: 'Arte', horas: 2 }
        ],
        Primaria: [
            { clave: 'PRI-MAT', nombre: 'Matemáticas', area: 'Matemáticas', horas: 5 },
            { clave: 'PRI-ESP', nombre: 'Español', area: 'Lenguaje', horas: 5 },
            { clave: 'PRI-CIE', nombre: 'Ciencias naturales', area: 'Ciencias', horas: 4 },
            { clave: 'PRI-HIS', nombre: 'Historia', area: 'Humanidades', horas: 3 },
            { clave: 'PRI-ING', nombre: 'Inglés', area: 'Idiomas', horas: 3 }
        ],
        Secundaria: [
            { clave: 'SEC-MAT', nombre: 'Matemáticas', area: 'Matemáticas', horas: 5 },
            { clave: 'SEC-ESP', nombre: 'Español', area: 'Lenguaje', horas: 5 },
            { clave: 'SEC-CIE', nombre: 'Ciencias y tecnología', area: 'Ciencias', horas: 4 },
            { clave: 'SEC-HIS', nombre: 'Historia', area: 'Humanidades', horas: 3 },
            { clave: 'SEC-ING', nombre: 'Inglés', area: 'Idiomas', horas: 3 },
            { clave: 'SEC-FCE', nombre: 'Formación cívica y ética', area: 'Humanidades', horas: 2 }
        ],
        Bachillerato: [
            { clave: 'BACH-MAT', nombre: 'Matemáticas', area: 'Matemáticas', horas: 5 },
            { clave: 'BACH-LIT', nombre: 'Lengua y literatura', area: 'Lenguaje', horas: 4 },
            { clave: 'BACH-CIE', nombre: 'Ciencias experimentales', area: 'Ciencias', horas: 4 },
            { clave: 'BACH-HIS', nombre: 'Historia y sociedad', area: 'Humanidades', horas: 3 },
            { clave: 'BACH-ING', nombre: 'Inglés', area: 'Idiomas', horas: 3 },
            { clave: 'BACH-FIL', nombre: 'Filosofía', area: 'Humanidades', horas: 2 }
        ]
    };
    /* Las cuatro escuelas del demo: perfiles distintos a propósito (privada grande,
       pública, bilingüe y una pendiente de validación) para cubrir todos los
       estados sin datos especiales en las vistas. */
    const ESCUELAS_DEF = [
        {
            id: 'ESC-01', nombre: 'Colegio Alfa Centenario', cct: '09PES0123X', modalidad: 'Privada',
            niveles: ['Preescolar', 'Primaria', 'Secundaria'], turno: 'Matutino',
            direccion: 'Av. Universidad 1240, Col. Del Valle', ciudad: 'Ciudad de México',
            estado: 'Ciudad de México', cp: '03100', telefono: '55 5524 8810',
            email: 'contacto@alfa.ejemplo.mx', director: 'Laura Iturbide', plan: 'Red',
            estatus: 'Activa', capacidad: 178, cuota: 4850, creadaEn: '2021-08-16',
            asistenciaSerie: [96.2, 95.4, 96.8, 94.1, 95.9, 96.5, 93.8, 95.1], prefijo: 'ALF',
            grupos: [
                { nombre: 'Preescolar 3° A', nivel: 'Preescolar', grado: '3°', aula: 'P-01', capacidad: 24, alumnos: 18 },
                { nombre: '1° Primaria A', nivel: 'Primaria', grado: '1°', aula: 'PR-02', capacidad: 30, alumnos: 18 },
                { nombre: '4° Primaria B', nivel: 'Primaria', grado: '4°', aula: 'PR-08', capacidad: 30, alumnos: 18 },
                { nombre: '6° Primaria A', nivel: 'Primaria', grado: '6°', aula: 'PR-12', capacidad: 30, alumnos: 16 },
                { nombre: '2° Secundaria A', nivel: 'Secundaria', grado: '2°', aula: 'S-04', capacidad: 32, alumnos: 16 },
                { nombre: '3° Secundaria B', nivel: 'Secundaria', grado: '3°', aula: 'S-09', capacidad: 32, alumnos: 16 }
            ],
            profesores: [
                { nombre: 'Roberto Salgado', especialidad: 'Matemáticas', contrato: 'Tiempo completo', ingreso: '2019-08-19', telefono: '55 1288 4410' },
                { nombre: 'Cecilia Montaño', especialidad: 'Lenguaje y comunicación', contrato: 'Tiempo completo', ingreso: '2020-01-13', telefono: '55 3390 2277' },
                { nombre: 'Andrés Villalobos', especialidad: 'Ciencias naturales', contrato: 'Medio tiempo', ingreso: '2022-08-22', telefono: '55 7741 6690' },
                { nombre: 'Norma Esparza', especialidad: 'Inglés', contrato: 'Tiempo completo', ingreso: '2018-08-20', telefono: '55 2016 8834' },
                { nombre: 'Javier Robles', especialidad: 'Educación física y arte', contrato: 'Por horas', ingreso: '2023-02-06', telefono: '55 6620 1158' }
            ],
            comunicados: [
                'Apertura de reinscripciones al ciclo 2027-2028',
                'Recordatorio: entrega de documentación médica',
                'Cronograma de exámenes del segundo trimestre',
                'Invitación a la feria de ciencias y arte'
            ]
        },
        {
            id: 'ESC-02', nombre: 'Instituto Bilingüe Kaanú', cct: '31PES0456M', modalidad: 'Privada',
            niveles: ['Primaria', 'Secundaria'], turno: 'Matutino',
            direccion: 'Calle 21 #204, Col. México Norte', ciudad: 'Mérida', estado: 'Yucatán',
            cp: '97125', telefono: '99 9920 4471', email: 'direccion@kaanuu.ejemplo.mx',
            director: 'Rodrigo Escalante', plan: 'Pro', estatus: 'Activa', capacidad: 116,
            cuota: 3900, creadaEn: '2022-07-04',
            asistenciaSerie: [94.8, 95.6, 93.9, 94.7, 95.2, 92.8, 94.4, 94.9], prefijo: 'KAN',
            grupos: [
                { nombre: '3° Primaria A', nivel: 'Primaria', grado: '3°', aula: 'A-03', capacidad: 28, alumnos: 16 },
                { nombre: '5° Primaria A', nivel: 'Primaria', grado: '5°', aula: 'A-07', capacidad: 28, alumnos: 15 },
                { nombre: '1° Secundaria A', nivel: 'Secundaria', grado: '1°', aula: 'B-01', capacidad: 30, alumnos: 16 },
                { nombre: '2° Secundaria A', nivel: 'Secundaria', grado: '2°', aula: 'B-05', capacidad: 30, alumnos: 14 }
            ],
            profesores: [
                { nombre: 'Beatriz Cauich', especialidad: 'Matemáticas', contrato: 'Tiempo completo', ingreso: '2021-08-16', telefono: '99 9134 5580' },
                { nombre: 'Manuel Pech', especialidad: 'Ciencias', contrato: 'Tiempo completo', ingreso: '2020-08-17', telefono: '99 9855 2231' },
                { nombre: 'Ileana Aguilar', especialidad: 'Lenguaje', contrato: 'Medio tiempo', ingreso: '2023-01-09', telefono: '99 9011 7742' },
                { nombre: 'Diego Cetina', especialidad: 'Inglés', contrato: 'Tiempo completo', ingreso: '2019-08-19', telefono: '99 9267 3018' }
            ],
            comunicados: [
                'Calendario de actividades del mes de diciembre',
                'Resultados del concurso de ortografía',
                'Reunión de padres de familia por grupo',
                'Protocolo de salida segura y autorizaciones'
            ]
        },
        {
            id: 'ESC-03', nombre: 'Escuela Secundaria Técnica 48', cct: '14DST0048J', modalidad: 'Pública',
            niveles: ['Secundaria'], turno: 'Vespertino', direccion: 'Av. Lázaro Cárdenas 880, Col. Del Sur',
            ciudad: 'Guadalajara', estado: 'Jalisco', cp: '44920', telefono: '33 3612 7788',
            email: 'est48@edu.ejemplo.mx', director: 'Verónica Aceves', plan: 'Básico',
            estatus: 'Activa', capacidad: 105, cuota: 0, creadaEn: '2016-08-22',
            asistenciaSerie: [91.4, 90.2, 92.1, 89.8, 90.9, 91.7, 88.6, 90.4], prefijo: 'EST',
            grupos: [
                { nombre: '1° Secundaria A', nivel: 'Secundaria', grado: '1°', aula: 'T-01', capacidad: 35, alumnos: 18 },
                { nombre: '2° Secundaria B', nivel: 'Secundaria', grado: '2°', aula: 'T-06', capacidad: 35, alumnos: 17 },
                { nombre: '3° Secundaria A', nivel: 'Secundaria', grado: '3°', aula: 'T-11', capacidad: 35, alumnos: 16 }
            ],
            profesores: [
                { nombre: 'Hugo Barajas', especialidad: 'Ciencias', contrato: 'Tiempo completo', ingreso: '2017-08-21', telefono: '33 3810 9942' },
                { nombre: 'Rosa Elena Partida', especialidad: 'Lenguaje', contrato: 'Tiempo completo', ingreso: '2015-08-17', telefono: '33 3355 1210' },
                { nombre: 'Sergio Lomelí', especialidad: 'Historia y formación cívica', contrato: 'Medio tiempo', ingreso: '2019-01-14', telefono: '33 3927 6641' },
                { nombre: 'Diana Zúñiga', especialidad: 'Matemáticas', contrato: 'Tiempo completo', ingreso: '2020-08-24', telefono: '33 3618 4472' }
            ],
            comunicados: [
                'Citatorio: tutores de alumnos con inasistencias',
                'Entrega de boletas del segundo trimestre',
                'Jornada de limpieza y reforestación',
                'Convocatoria a la olimpiada de matemáticas'
            ]
        },
        {
            id: 'ESC-04', nombre: 'Centro Educativo Xochitl', cct: '21PPR0789Q', modalidad: 'Privada',
            niveles: ['Preescolar', 'Primaria'], turno: 'Matutino',
            direccion: 'Calle 3 Sur 415, Col. La Paz', ciudad: 'Puebla', estado: 'Puebla',
            cp: '72160', telefono: '22 2245 6610', email: 'admisiones@xochitl.ejemplo.mx',
            director: 'Fabián Tapia', plan: 'Básico', estatus: 'Pendiente', capacidad: 48,
            cuota: 2400, creadaEn: '2026-11-27',
            asistenciaSerie: [0, 0, 0, 0, 0, 0, 0, 0], prefijo: 'XOC',
            grupos: [
                { nombre: 'Preescolar 2° A', nivel: 'Preescolar', grado: '2°', aula: 'P-02', capacidad: 22, alumnos: 10 },
                { nombre: '1° Primaria A', nivel: 'Primaria', grado: '1°', aula: 'PR-01', capacidad: 26, alumnos: 10 }
            ],
            profesores: [
                { nombre: 'Karla Meza', especialidad: 'Preescolar', contrato: 'Tiempo completo', ingreso: '2026-08-24', telefono: '22 2190 3376' },
                { nombre: 'Fabián Tapia', especialidad: 'Primaria', contrato: 'Tiempo completo', ingreso: '2026-08-24', telefono: '22 2277 9081' }
            ],
            comunicados: ['Bienvenida al ciclo escolar 2026-2027']
        }
    ];
    /* LCG determinista: misma semilla → misma secuencia. Cambiar una semilla
       cambia el dataset completo, así que solo se hace junto con los conteos. */
    function makeRng(seed) {
        let s = seed >>> 0;
        return function () {
            s = (s * 1664525 + 1013904223) >>> 0;
            return s / 4294967296;
        };
    }
    function int(rng, min, max) { return Math.floor(rng() * (max - min + 1)) + min; }
    function pick(rng, list) { return list[Math.floor(rng() * list.length)]; }
    function pad(n, width = 2) {
        let s = String(n);
        while (s.length < width)
            s = '0' + s;
        return s;
    }
    function round1(n) { return Math.round(n * 10) / 10; }
    function clamp(n, min, max) { return Math.min(max, Math.max(min, n)); }
    function norm(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase(); }
    function slug(s) {
        return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
            .replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    }
    function fechaISO(d) {
        return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
    }
    function lastWeekdays(count, endISO) {
        const out = [];
        const d = new Date(endISO + 'T12:00:00');
        while (out.length < count) {
            const dow = d.getDay();
            if (dow !== 0 && dow !== 6)
                out.unshift(fechaISO(d));
            d.setDate(d.getDate() - 1);
        }
        return out;
    }
    function curp(nombre, ap1, ap2, fecha, sexo) {
        const n = norm(nombre).split(' ')[0];
        const a1 = norm(ap1).split(' ')[0];
        const a2 = norm(ap2).split(' ')[0];
        const vowel = (a1.slice(1).match(/[AEIOU]/) || ['X'])[0];
        const cons = (s) => (s.slice(1).match(/[BCDFGHJKLMNPQRSTVWXYZ]/) || ['X'])[0];
        const p = fecha.split('-');
        const base = a1.charAt(0) + vowel + a2.charAt(0) + n.charAt(0) +
            p[0].slice(2) + p[1] + p[2] + (sexo === 'F' ? 'M' : 'H') + 'DF' +
            cons(a1) + cons(a2) + cons(n);
        return base + int(makeRng(fecha.length + nombre.length), 0, 9) + int(makeRng(ap1.length + 7), 0, 9);
    }
    function telefono(rng, prefix) {
        return prefix + ' ' + pad(int(rng, 1000, 9999), 4) + ' ' + pad(int(rng, 1000, 9999), 4);
    }
    /** Genera el AppState demo completo y determinista. */
    function createSeedData() {
        const data = {
            version: 2,
            meta: {
                producto: AC.APP_NAME,
                version: AC.APP_VERSION,
                hoy: HOY,
                creadoEn: HOY,
                demo: true,
                nota: 'Datos ficticios con fines de demostración. CURP, teléfonos y correos son inventados.'
            },
            config: { ciclo: CICLO_ACTUAL, ciclos: CICLOS, moneda: 'MXN', zonaHoraria: 'America/Mexico_City' },
            escuelas: [], alumnos: [], tutores: [], profesores: [], materias: [], grupos: [],
            inscripciones: [], pagos: [], asistencia: [], calificaciones: [], comunicados: [],
            usuarios: [], actividad: []
        };
        const counters = {
            alumno: 0, tutor: 0, profesor: 0, materia: 0, grupo: 0,
            inscripcion: 0, pago: 0, asistencia: 0, calificacion: 0,
            comunicado: 0, usuario: 0, actividad: 0
        };
        const next = (key) => { counters[key] += 1; return counters[key]; };
        data.usuarios.push({
            id: 'USR-' + pad(next('usuario'), 3), escuelaId: null, nombre: 'Manuel Ortega',
            email: 'manuel.ortega@aulacontrol.ejemplo.mx', rol: 'Superadministrador', estatus: 'Activo',
            ultimoAcceso: '2026-12-08T08:41:00', creadoEn: '2024-02-11'
        });
        ESCUELAS_DEF.forEach((def, schoolIndex) => {
            const rng = makeRng(9173 + schoolIndex * 7919);
            const school = {
                id: def.id, nombre: def.nombre, cct: def.cct, modalidad: def.modalidad,
                niveles: def.niveles.slice(), turno: def.turno, direccion: def.direccion,
                ciudad: def.ciudad, estado: def.estado, cp: def.cp, telefono: def.telefono,
                email: def.email, director: def.director, plan: def.plan, estatus: def.estatus,
                capacidad: def.capacidad, cuota: def.cuota, ciclo: CICLO_ACTUAL,
                creadaEn: def.creadaEn, asistenciaSerie: def.asistenciaSerie.slice(),
                notas: def.estatus === 'Pendiente'
                    ? 'Solicitud de alta recibida. Pendiente de validación de documentos y pago de activación.'
                    : '',
                prefijo: def.prefijo
            };
            data.escuelas.push(school);
            const teachers = def.profesores.map((t, ti) => {
                const teacher = {
                    id: 'PRO-' + pad(next('profesor'), 3), escuelaId: school.id, nombre: t.nombre,
                    email: slug(t.nombre) + '@' + slug(def.nombre).split('.')[0] + '.ejemplo.mx',
                    telefono: t.telefono, especialidad: t.especialidad, contrato: t.contrato,
                    estatus: 'Activo', fechaIngreso: t.ingreso,
                    cedula: 'CED-' + pad(100000 + ti * 137 + schoolIndex * 11, 6), createdAt: t.ingreso
                };
                data.profesores.push(teacher);
                return teacher;
            });
            const groups = def.grupos.map((g, gi) => {
                const group = {
                    id: 'GRP-' + pad(next('grupo'), 3), escuelaId: school.id, nombre: g.nombre,
                    nivel: g.nivel, grado: g.grado, ciclo: CICLO_ACTUAL, turno: def.turno,
                    aula: g.aula, capacidad: g.capacidad, titularId: teachers[gi % teachers.length].id,
                    createdAt: def.creadaEn
                };
                data.grupos.push(group);
                return { group, def: g };
            });
            const subjectsByLevel = {};
            def.niveles.forEach((nivel, ni) => {
                const templates = AC.MATERIAS_POR_NIVEL[nivel] || [];
                subjectsByLevel[nivel] = templates.map((tpl, mi) => {
                    const subject = {
                        id: 'MAT-' + pad(next('materia'), 3), escuelaId: school.id, clave: tpl.clave,
                        nombre: tpl.nombre, area: tpl.area, nivel, horas: tpl.horas,
                        profesorId: teachers[(ni + mi) % teachers.length].id, createdAt: def.creadaEn
                    };
                    data.materias.push(subject);
                    return subject;
                });
            });
            groups.forEach((entry, groupIndex) => {
                const group = entry.group;
                const count = entry.def.alumnos;
                for (let i = 0; i < count; i++) {
                    const nombre = NOMBRES[(groupIndex * 7 + i * 3 + schoolIndex) % NOMBRES.length];
                    const ap1 = APELLIDOS[(groupIndex * 5 + i * 7 + schoolIndex) % APELLIDOS.length];
                    let ap2 = APELLIDOS[(groupIndex * 11 + i * 5 + 3) % APELLIDOS.length];
                    if (ap1 === ap2)
                        ap2 = APELLIDOS[(APELLIDOS.indexOf(ap2) + 1) % APELLIDOS.length];
                    const edadBase = group.nivel === 'Preescolar' ? 4 : (group.nivel === 'Primaria' ? 6 : (group.nivel === 'Secundaria' ? 12 : 15));
                    const gradoNum = parseInt(group.grado, 10) || 1;
                    const edad = edadBase + gradoNum;
                    const birthYear = 2026 - edad;
                    const fechaNacimiento = birthYear + '-' + pad(int(rng, 1, 12)) + '-' + pad(int(rng, 1, 28));
                    const sexo = rng() < 0.5 ? 'F' : 'M';
                    const aidNum = next('alumno');
                    const aid = 'ALU-' + pad(aidNum, 4);
                    const tid = 'TUT-' + pad(next('tutor'), 4);
                    const parentesco = rng() < 0.68 ? 'Madre' : (rng() < 0.85 ? 'Padre' : 'Tutor');
                    const adultName = pick(rng, ADULTOS);
                    const tutorPhone = telefono(rng, def.telefono.slice(0, 2));
                    const tutor = {
                        id: tid, escuelaId: school.id, nombre: adultName + ' ' + ap1 + ' ' + ap2,
                        parentesco, telefono: tutorPhone, telefono2: telefono(rng, def.telefono.slice(0, 2)),
                        email: slug(adultName + '.' + ap1) + '@familias.ejemplo.mx',
                        direccion: pick(rng, CALLES) + ' ' + int(rng, 12, 980) + ', ' + def.ciudad,
                        ocupacion: pick(rng, OCUPACIONES), esPrincipal: true, alumnoIds: [aid],
                        createdAt: def.creadaEn
                    };
                    data.tutores.push(tutor);
                    let beca = 0;
                    if (school.modalidad === 'Privada') {
                        const b = rng();
                        if (b < 0.08)
                            beca = 50;
                        else if (b < 0.16)
                            beca = 30;
                        else if (b < 0.28)
                            beca = 20;
                        else if (b < 0.36)
                            beca = 15;
                    }
                    let estatusAlumno = 'Activo';
                    const e = rng();
                    if (e > 0.975)
                        estatusAlumno = 'Baja temporal';
                    else if (e > 0.965)
                        estatusAlumno = 'Egresado';
                    const alergia = pick(rng, ALERGIAS);
                    const alumno = {
                        id: aid, escuelaId: school.id,
                        matricula: def.prefijo + '26-' + pad(aidNum, 4),
                        nombres: nombre, apellidos: ap1 + ' ' + ap2,
                        nombreCompleto: nombre + ' ' + ap1 + ' ' + ap2,
                        curp: curp(nombre, ap1, ap2, fechaNacimiento, sexo),
                        fechaNacimiento, sexo, nivel: group.nivel, grado: group.grado,
                        grupoId: group.id, tutorId: tid, estatus: estatusAlumno,
                        fechaIngreso: def.creadaEn, beca, colegiatura: school.cuota,
                        tipoSangre: pick(rng, SANGRE), alergias: alergia,
                        seguroMedico: pick(rng, SEGUROS),
                        medico: 'Dr. ' + pick(rng, ADULTOS) + ' ' + pick(rng, APELLIDOS) + ' · ' +
                            (rng() < 0.5 ? 'Clínica 12' : 'Consultorio privado'),
                        contactoEmergencia: {
                            nombre: pick(rng, ADULTOS) + ' ' + pick(rng, APELLIDOS),
                            parentesco: pick(rng, ['Abuela', 'Abuelo', 'Tía', 'Tío', 'Hermana mayor']),
                            telefono: telefono(rng, def.telefono.slice(0, 2)), telefono2: ''
                        },
                        autorizaSalida: rng() > 0.08, autorizaFotos: rng() > 0.2,
                        notasMedicas: alergia !== 'Ninguna' ? 'Porta medicamento en enfermería. Evitar exposición.' : '',
                        notas: '', createdAt: def.creadaEn
                    };
                    data.alumnos.push(alumno);
                    CICLOS.forEach((ciclo, ci) => {
                        const esActual = ciclo === CICLO_ACTUAL;
                        const est = rng();
                        let estatus = 'Confirmada';
                        if (esActual && est > 0.9)
                            estatus = 'Pendiente';
                        else if (esActual && est > 0.84)
                            estatus = 'En revisión';
                        else if (!esActual && est > 0.97)
                            estatus = 'Pendiente';
                        data.inscripciones.push({
                            id: 'INS-' + pad(next('inscripcion'), 4), escuelaId: school.id, alumnoId: aid,
                            ciclo, tipo: ci === 0 ? (rng() < 0.82 ? 'Reinscripción' : 'Nueva') : 'Inscripción',
                            estatus,
                            fecha: esActual ? (rng() < 0.5 ? '2026-11-1' + int(rng, 0, 9) : '2026-12-0' + int(rng, 1, 7)) : '2025-11-2' + int(rng, 0, 9),
                            monto: school.cuota > 0 ? Math.round(school.cuota * 0.55) : 0,
                            beca, observaciones: ''
                        });
                    });
                    if (school.cuota > 0) {
                        CICLOS.forEach((ciclo) => {
                            const year = ciclo === CICLO_ACTUAL ? 2026 : 2025;
                            ['09', '10', '11', '12'].forEach((mes) => {
                                const key = year + '-' + mes;
                                const dueDate = key + '-10';
                                const monto = Math.round(school.cuota * (1 - beca / 100));
                                const rand = rng();
                                let estatus;
                                if (ciclo === CICLO_ANTERIOR)
                                    estatus = rand < 0.97 ? 'Pagado' : 'Vencido';
                                else if (mes === '12')
                                    estatus = rand < 0.55 ? 'Pagado' : 'Pendiente';
                                else if (mes === '11')
                                    estatus = rand < 0.78 ? 'Pagado' : 'Vencido';
                                else
                                    estatus = rand < 0.9 ? 'Pagado' : 'Pendiente';
                                if (dueDate < HOY && estatus === 'Pendiente')
                                    estatus = 'Vencido';
                                data.pagos.push({
                                    id: 'PAG-' + pad(next('pago'), 4), escuelaId: school.id, alumnoId: aid,
                                    ciclo, concepto: 'Colegiatura ' + mesNombre(mes) + ' ' + year, monto,
                                    vencimiento: dueDate, estatus,
                                    metodo: estatus === 'Pagado' ? pick(rng, ['Transferencia', 'Efectivo', 'Tarjeta', 'Domiciliación']) : '',
                                    fechaPago: estatus === 'Pagado' ? key + '-' + pad(int(rng, 1, 9)) : '',
                                    referencia: estatus === 'Pagado' ? 'REF-' + pad(int(rng, 100000, 999999), 6) : ''
                                });
                            });
                        });
                    }
                    const subjects = subjectsByLevel[group.nivel] || [];
                    let ability = 7.2 + rng() * 2.2;
                    if (rng() < 0.08)
                        ability -= 2.1;
                    subjects.forEach((subject) => {
                        const current = round1(clamp(ability + (rng() - 0.5) * 1.8, 5, 10));
                        const previous = round1(clamp(ability + (rng() - 0.5) * 1.8 - 0.2, 5, 10));
                        data.calificaciones.push({
                            id: 'CAL-' + pad(next('calificacion'), 5), escuelaId: school.id, alumnoId: aid,
                            materiaId: subject.id, grupoId: group.id, ciclo: CICLO_ACTUAL, periodo: '1',
                            valor: current, registradoPor: subject.profesorId, fecha: '2026-11-14'
                        });
                        data.calificaciones.push({
                            id: 'CAL-' + pad(next('calificacion'), 5), escuelaId: school.id, alumnoId: aid,
                            materiaId: subject.id, grupoId: group.id, ciclo: CICLO_ACTUAL, periodo: '2',
                            valor: round1(clamp(current + (rng() - 0.5) * 1.2, 5, 10)),
                            registradoPor: subject.profesorId, fecha: '2026-12-04'
                        });
                        data.calificaciones.push({
                            id: 'CAL-' + pad(next('calificacion'), 5), escuelaId: school.id, alumnoId: aid,
                            materiaId: subject.id, grupoId: group.id, ciclo: CICLO_ANTERIOR, periodo: '3',
                            valor: previous, registradoPor: subject.profesorId, fecha: '2025-12-05'
                        });
                    });
                    const baseFloor = school.modalidad === 'Pública' ? 0.86 : 0.9;
                    const lowProfile = rng() < 0.05;
                    const baseAttendance = lowProfile
                        ? baseFloor - 0.1 + rng() * 0.08
                        : baseFloor + rng() * (0.99 - baseFloor);
                    lastWeekdays(20, HOY).forEach((fecha) => {
                        const r = rng();
                        let estado = 'Presente';
                        if (r > baseAttendance) {
                            const miss = rng();
                            if (miss < 0.45)
                                estado = 'Ausente';
                            else if (miss < 0.8)
                                estado = 'Justificado';
                            else
                                estado = 'Retardo';
                        }
                        data.asistencia.push({
                            id: 'ASI-' + pad(next('asistencia'), 5), escuelaId: school.id, grupoId: group.id,
                            alumnoId: aid, fecha, estado, registradoPor: group.titularId
                        });
                    });
                }
            });
            def.comunicados.forEach((titulo, ci) => {
                const canal = pick(rng, ['WhatsApp institucional', 'Correo familiar', 'Portal de familias', 'SMS']);
                const segmentos = ['Todas las familias'].concat(def.niveles.map((n) => 'Nivel ' + n));
                const enviados = int(rng, 30, Math.max(40, def.grupos.reduce((a, g) => a + g.alumnos, 0) * 2));
                data.comunicados.push({
                    id: 'COM-' + pad(next('comunicado'), 4), escuelaId: school.id, titulo, canal,
                    segmento: segmentos[ci % segmentos.length],
                    cuerpo: 'Estimadas familias: ' + titulo.toLowerCase() + '. Consulten el detalle en el portal de la escuela y confirmen recepción con su tutor de grupo.',
                    enviados, apertura: int(rng, 68, 98), estatus: 'Enviado',
                    fecha: '2026-1' + (ci % 2 === 0 ? '1' : '2') + '-' + pad(int(rng, 1, 28)),
                    autorId: teachers[ci % teachers.length].id
                });
            });
            const rolesEscuela = ['Director', 'Coordinador', 'Docente'];
            rolesEscuela.forEach((rol, ri) => {
                const nombreUsuario = ri === 0 ? def.director : (ri === 1 ? 'Coordinación Académica' : teachers[0].nombre);
                data.usuarios.push({
                    id: 'USR-' + pad(next('usuario'), 3), escuelaId: school.id, nombre: nombreUsuario,
                    email: slug(ri === 1 ? 'coordinacion.' + def.prefijo : nombreUsuario) + '@' + slug(def.nombre).split('.')[0] + '.ejemplo.mx',
                    rol, estatus: 'Activo', ultimoAcceso: '2026-12-0' + (ri + 4) + 'T0' + (8 + ri) + ':12:00',
                    creadoEn: def.creadaEn
                });
            });
            const acts = [
                { tipo: 'alta', texto: 'Se registró la escuela ' + def.nombre + ' en la plataforma.', actor: 'Manuel Ortega', fecha: def.creadaEn + 'T10:24:00' },
                { tipo: 'alumno', texto: 'Alta de ' + def.grupos[0].alumnos + ' alumnos en ' + def.grupos[0].nombre + '.', actor: def.director, fecha: '2026-08-26T09:10:00' },
                { tipo: 'asistencia', texto: 'Pase de lista guardado para ' + def.grupos[0].nombre + '.', actor: teachers[0].nombre, fecha: '2026-12-08T08:35:00' },
                { tipo: 'pago', texto: 'Se registraron pagos de colegiatura de diciembre.', actor: 'Administración', fecha: '2026-12-06T13:02:00' },
                { tipo: 'comunicado', texto: 'Comunicado enviado: "' + def.comunicados[0] + '".', actor: def.director, fecha: '2026-12-02T17:40:00' }
            ];
            acts.forEach((a) => {
                data.actividad.push({
                    id: 'ACT-' + pad(next('actividad'), 4), escuelaId: school.id, tipo: a.tipo,
                    texto: a.texto, actor: a.actor, fecha: a.fecha
                });
            });
        });
        data.actividad.push({
            id: 'ACT-' + pad(next('actividad'), 4), escuelaId: null, tipo: 'plataforma',
            texto: 'Solicitud de alta recibida de Centro Educativo Xochitl. Pendiente de validación.',
            actor: 'Sistema', fecha: '2026-11-27T18:12:00'
        });
        return data;
    }
    AC.createSeedData = createSeedData;
    function mesNombre(mes) {
        const map = { '09': 'septiembre', '10': 'octubre', '11': 'noviembre', '12': 'diciembre' };
        return map[mes] || mes;
    }
    AC.SEED_META = { hoy: HOY, ciclo: CICLO_ACTUAL, ciclos: CICLOS };
})(AC || (AC = {}));
