"use strict";
/* Aula Control — panel de escuela, padrón de alumnos y expediente 360°.
 *
 * Patrón: cada pantalla se parte en construirModeloX() (datos y cálculos, cero
 * HTML) y renderX() (tpl + iconos). El markup vive en src/views/*.html.
 * El expediente es un drawer de Bootstrap con cuatro tabs; el panel de finanzas
 * conserva foco y cursor al re-renderizarse.
 */
var AC;
(function (AC) {
    function pad(n, w = 3) {
        let s = String(n);
        while (s.length < w)
            s = '0' + s;
        return s;
    }
    function schoolHead(school, opts) {
        return AC.UI.pageHead({
            eyebrow: school.nombre + ' · ' + school.cct + ' · Ciclo ' + AC.Store.cycle(),
            title: opts.title,
            helper: opts.helper,
            actions: opts.actions
        });
    }
    function statusAlert(school) {
        if (school.estatus === 'Pendiente')
            return AC.UI.alert('<strong>Escuela pendiente de validación.</strong> El panel está en modo demostración; el operador de la plataforma debe activar la cuenta para operar en producción.', 'warn');
        if (school.estatus === 'Suspendida')
            return AC.UI.alert('<strong>Escuela suspendida.</strong> La operación está bloqueada. Contacta al operador de la plataforma para reactivarla.', 'error');
        return '';
    }
    let EscuelaViews;
    (function (EscuelaViews) {
        const ICONOS_ACTIVIDAD = {
            alta: 'school', alumno: 'user-plus', profesor: 'cap', asistencia: 'calendar-check',
            calificacion: 'clipboard', pago: 'wallet', comunicado: 'megaphone', plataforma: 'activity'
        };
        /** Fase 1: datos del panel. Sin HTML. */
        function construirModeloResumenEscuela(school) {
            const stats = AC.Store.statsEscuela(school.id);
            const groups = AC.Store.gruposDe(school.id);
            const alertas = AC.Store.alertasEscuela(school.id);
            const serie = school.asistenciaSerie || [];
            // Activos por grupo en una sola pasada.
            const activosPorGrupo = new Map();
            const alumnos = AC.Store.alumnosDe(school.id);
            for (let i = 0; i < alumnos.length; i++) {
                const a = alumnos[i];
                if (a.estatus !== 'Activo')
                    continue;
                activosPorGrupo.set(a.grupoId, (activosPorGrupo.get(a.grupoId) || 0) + 1);
            }
            const filas = alertas.slice(0, 5).map((row) => {
                const motivos = [];
                if (row.asistencia !== null && row.asistencia < 86)
                    motivos.push(`Asistencia ${row.asistencia.toFixed(1)}%`);
                if (row.promedio !== null && row.promedio < 7)
                    motivos.push(`Promedio ${row.promedio.toFixed(1)}`);
                return {
                    id: row.alumno.id,
                    nombre: row.alumno.nombreCompleto,
                    grupo: AC.Store.grupoNombre(row.alumno.grupoId),
                    asistencia: row.asistencia,
                    promedio: row.promedio,
                    motivo: motivos.join(' · '),
                    tono: row.asistencia !== null && row.asistencia < 80 ? 'red' : 'amber'
                };
            });
            return {
                kpis: [
                    { clave: true, etiqueta: 'Alumnos activos', valor: AC.UI.fmtNum(stats.activos), sub: `de ${AC.UI.fmtNum(school.capacidad)} de capacidad`, delta: `${stats.capacidadUso}% ocupado`, clase: '' },
                    { clave: false, etiqueta: 'Docentes', valor: AC.UI.fmtNum(stats.docentes), sub: 'plantilla activa', delta: `${stats.materias} materias`, clase: '' },
                    { clave: false, etiqueta: 'Grupos', valor: AC.UI.fmtNum(stats.grupos), sub: `ciclo ${AC.Store.cycle()}`, delta: school.turno, clase: '' },
                    { clave: false, etiqueta: 'Asistencia media', valor: `${stats.asistencia}%`, sub: 'últimas 4 semanas', delta: stats.asistencia >= 90 ? 'En rango' : 'Revisar', clase: stats.asistencia >= 90 ? 'delta-pos' : 'delta-warn' },
                    { clave: false, etiqueta: 'Promedio general', valor: stats.promedio.toFixed(1), sub: 'escala 0–10', delta: stats.promedio >= 8 ? 'Buen nivel' : 'Seguimiento', clase: stats.promedio >= 8 ? 'delta-pos' : 'delta-warn' }
                ],
                haySerie: serie.some((v) => Number(v) > 0),
                serie,
                grupos: groups.map((g) => ({ label: g.nombre, value: activosPorGrupo.get(g.id) || 0 })).sort((a, b) => b.value - a.value),
                alertas: filas,
                alertasRestantes: Math.max(0, alertas.length - filas.length),
                actividad: AC.Store.actividadDe(school.id, 6),
                aplicaColegiatura: Number(school.cuota) > 0,
                cobrado: AC.UI.fmtMoney(stats.cobrado),
                porCobrar: AC.UI.fmtMoney(stats.pendiente + stats.vencido),
                tasaCobranza: stats.tasaCobranza,
                urlAlumnos: `#/escuela/${school.id}/alumnos`,
                urlFinanzas: `#/escuela/${school.id}/finanzas`,
                urlAsistencia: `#/escuela/${school.id}/asistencia`,
                urlGrupos: `#/escuela/${school.id}/grupos`
            };
        }
        /** Fase 2: render del panel. */
        function renderResumenEscuela(m, school) {
            const puedeCrear = AC.can(AC.PERMISOS.CREAR_ALUMNO);
            const acciones = `${puedeCrear ? `<button type="button" class="btn btn-outline-primary" id="res-new-alumno">${AC.UI.icon('user-plus', 16)}<span>Nuevo alumno</span></button>` : ''}<a class="btn btn-primary" href="${m.urlAsistencia}">${AC.UI.icon('calendar-check', 16)}<span>Pase de lista</span></a>`;
            const cabecera = schoolHead(school, {
                title: `${AC.UI.esc(school.nombre)}<br><span class="ac-helper d-inline-block" style="font-size:0.8rem">Panel operativo · ${AC.UI.esc(school.modalidad)} · Turno ${AC.UI.esc(school.turno)}</span>`,
                helper: 'Resumen del ciclo, alertas tempranas y actividad reciente de la comunidad escolar.',
                actions: acciones
            });
            const grafica = m.haySerie
                ? AC.Charts.line({
                    labels: ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7', 'S8'],
                    series: [{ name: 'Asistencia', color: '#0f62fe', values: m.serie }],
                    min: 80, max: 100, threshold: { value: 85, label: 'Umbral 85%' },
                    ariaLabel: 'Asistencia semanal de la escuela'
                })
                : AC.UI.empty({ icon: 'calendar-check', title: 'Aún no hay historial de asistencia', message: 'Registra el primer pase de lista para comenzar la serie semanal.' });
            const barras = m.grupos.length
                ? AC.Charts.bars(m.grupos, { format: (v) => AC.UI.fmtNum(v) })
                : AC.UI.empty({
                    icon: 'layers', title: 'Sin grupos creados',
                    message: 'Crea el primer grupo para organizar a los alumnos.',
                    action: `<a class="btn btn-outline-primary btn-sm" href="${m.urlGrupos}">Crear grupo</a>`
                });
            const alertas = m.alertas.length
                ? AC.tpl('escuela-alertas', {
                    filas: m.alertas.map((f) => ({
                        ...f,
                        asistencia: AC.UI.meter(f.asistencia),
                        promedio: f.promedio === null ? '—' : f.promedio.toFixed(1),
                        motivoBadge: AC.UI.badge(f.motivo, f.tono),
                        urlAlumnos: m.urlAlumnos
                    })),
                    hayMas: m.alertasRestantes > 0,
                    restantes: m.alertasRestantes,
                    urlAlumnos: m.urlAlumnos
                })
                : AC.UI.alert('Sin alertas tempranas: todos los alumnos activos tienen asistencia ≥ 86% y promedio ≥ 7.0.', 'success');
            const actividad = AC.tpl('escuela-feed', {
                hayItems: m.actividad.length > 0,
                items: m.actividad.map((a) => ({
                    icono: AC.UI.icon(ICONOS_ACTIVIDAD[a.tipo] || 'activity', 14),
                    texto: a.texto,
                    meta: `${a.actor} · ${AC.UI.fmtDateTime(a.fecha)}`
                })),
                vacio: AC.UI.empty({ icon: 'activity', title: 'Sin actividad reciente', message: 'Las acciones de la escuela aparecerán aquí.' })
            });
            return AC.tpl('escuela-resumen', {
                cabecera,
                alertaEstado: statusAlert(school),
                kpis: m.kpis.map((k) => AC.UI.kpi({
                    key: k.clave, label: k.etiqueta, value: k.valor, sub: k.sub, delta: k.delta, deltaClass: k.clase
                })),
                haySerie: m.haySerie,
                badgeMeta: m.haySerie ? AC.UI.badge('Meta 95%', 'blue') : '',
                grafica,
                barras,
                aplicaColegiatura: m.aplicaColegiatura,
                kpiCobrado: AC.UI.kpi({ label: 'Cobrado', value: m.cobrado, sub: 'pagos confirmados' }),
                kpiPorCobrar: AC.UI.kpi({ label: 'Por cobrar', value: m.porCobrar, sub: 'pendiente + vencido' }),
                tasaCobranza: m.tasaCobranza,
                urlFinanzas: m.urlFinanzas,
                urlAlumnos: m.urlAlumnos,
                iconoFlecha: AC.UI.icon('arrow-right', 13),
                alertas,
                actividad
            });
        }
        /** Panel de escuela: KPIs, tendencia, grupos, alertas y actividad. Plantillas: escuela-resumen.html, escuela-alertas.html, escuela-feed.html */
        function resumen(view, ctx) {
            const school = ctx.school;
            view.innerHTML = renderResumenEscuela(construirModeloResumenEscuela(school), school);
            const newBtn = view.querySelector('#res-new-alumno');
            if (newBtn)
                newBtn.addEventListener('click', () => openStudentForm(null, school.id));
            view.querySelectorAll('tr[data-alumno]').forEach((tr) => {
                tr.addEventListener('click', (e) => {
                    if (e.target.closest('a'))
                        return;
                    openAlumnoDrawer(tr.dataset.alumno);
                });
            });
        }
        EscuelaViews.resumen = resumen;
        /** Fase 1: filtra el padrón. Sin métricas ni HTML. */
        function filtrarAlumnos(school, f) {
            const q = String(f.q).trim().toLowerCase();
            const lista = AC.Store.alumnosDe(school.id).slice().sort((a, b) => a.apellidos.localeCompare(b.apellidos));
            /* Tutores indexados una sola vez para la búsqueda del padrón. */
            const tutores = new Map();
            for (let i = 0; i < lista.length; i++) {
                const id = lista[i].tutorId;
                if (tutores.has(id))
                    continue;
                const tutor = AC.Store.tutor(id);
                if (tutor)
                    tutores.set(id, tutor);
            }
            return lista.filter((a) => {
                if (f.nivel !== 'Todos' && a.nivel !== f.nivel)
                    return false;
                if (f.grupo !== 'Todos' && a.grupoId !== f.grupo)
                    return false;
                if (f.estatus !== 'Todos' && a.estatus !== f.estatus)
                    return false;
                if (!q)
                    return true;
                const tutor = tutores.get(a.tutorId);
                return `${a.nombreCompleto} ${a.matricula} ${tutor ? tutor.nombre : ''}`.toLowerCase().indexOf(q) !== -1;
            });
        }
        /** Fase 2: métricas de la página visible (máximo 10 filas). Sin HTML. */
        function construirFilasAlumnos(pagina, aplicaColegiatura) {
            return pagina.map((a) => {
                const tutor = AC.Store.tutor(a.tutorId);
                return {
                    id: a.id,
                    nombre: a.nombreCompleto,
                    matricula: a.matricula,
                    nivel: a.nivel,
                    grupo: AC.Store.grupoNombre(a.grupoId),
                    beca: a.beca,
                    tutorNombre: tutor ? tutor.nombre : '',
                    tutorDetalle: tutor ? `${tutor.parentesco} · ${tutor.telefono}` : '',
                    asistencia: AC.Store.asistenciaAlumno(a.id),
                    promedio: AC.Store.promedioAlumno(a.id),
                    aplicaColegiatura,
                    adeudo: AC.Store.adeudoAlumno(a.id),
                    estatus: a.estatus
                };
            });
        }
        function paginaColegiatura(f) {
            if (!f.aplicaColegiatura)
                return '<span class="text-secondary small">No aplica</span>';
            return f.adeudo > 0 ? AC.UI.badge(AC.UI.fmtMoney(f.adeudo), 'red') : AC.UI.badge('Al día', 'green');
        }
        function renderTablaAlumnos(m, puedeRegistrar) {
            return AC.tpl('alumnos-tabla', {
                ...m,
                filas: m.filas.map((f) => ({
                    ...f,
                    asistencia: AC.UI.meter(f.asistencia),
                    promedio: f.promedio === null ? '—' : f.promedio.toFixed(1),
                    colegiatura: paginaColegiatura(f),
                    estatusBadge: AC.UI.estatusBadge(f.estatus),
                    iconoFlecha: AC.UI.icon('chevron-right', 15)
                })),
                vacio: AC.UI.empty({
                    icon: 'users',
                    title: 'Ningún alumno coincide con los filtros',
                    message: 'Ajusta la búsqueda o el grupo, o registra un nuevo alumno.',
                    action: `<div class="d-flex gap-2 flex-wrap"><button type="button" class="btn btn-outline-secondary btn-sm" id="al-clear">Limpiar filtros</button>${puedeRegistrar ? '<button type="button" class="btn btn-primary btn-sm" id="al-empty-new">Registrar alumno</button>' : ''}</div>`
                }),
                paginador: AC.UI.pager(m.page, m.pages, m.total)
            });
        }
        /** Padrón con filtros, paginación y acceso al expediente. Plantillas: alumnos.html, alumnos-tabla.html */
        function alumnos(view, ctx) {
            const school = ctx.school;
            const f = AC.filters('alumnos', { q: '', nivel: 'Todos', grupo: 'Todos', estatus: 'Todos', page: 1 });
            const PAGE_SIZE = 10;
            const groups = AC.Store.gruposDe(school.id);
            const canEdit = AC.can(AC.PERMISOS.CREAR_ALUMNO);
            const acciones = `<button type="button" class="btn btn-outline-primary" id="al-export">${AC.UI.icon('download', 16)}<span>Exportar CSV</span></button>${canEdit ? `<button type="button" class="btn btn-primary" id="al-new">${AC.UI.icon('user-plus', 16)}<span>Nuevo alumno</span></button>` : ''}`;
            view.innerHTML = AC.tpl('alumnos', {
                cabecera: schoolHead(school, {
                    title: 'Padrón de <strong>alumnos</strong>',
                    helper: 'Consulta el expediente 360° de cada alumno: tutores, emergencias, desempeño y situación financiera.',
                    actions: acciones
                }),
                iconoBuscar: AC.UI.icon('search', 16),
                q: f.q,
                niveles: school.niveles.map((n) => ({ valor: n, seleccionado: f.nivel === n })),
                nivelTodos: f.nivel === 'Todos',
                grupos: groups.map((g) => ({ valor: g.id, etiqueta: g.nombre, seleccionado: f.grupo === g.id })),
                grupoTodos: f.grupo === 'Todos',
                estatuses: ['Todos', 'Activo', 'Baja temporal', 'Egresado'].map((x) => ({ valor: x, seleccionado: f.estatus === x }))
            });
            function renderTable() {
                const all = filtrarAlumnos(school, f);
                const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
                if (f.page > pages)
                    f.page = pages;
                const pagina = all.slice((f.page - 1) * PAGE_SIZE, (f.page - 1) * PAGE_SIZE + PAGE_SIZE);
                const target = view.querySelector('#al-table');
                target.innerHTML = renderTablaAlumnos({
                    filas: construirFilasAlumnos(pagina, Number(school.cuota) > 0),
                    hayFilas: pagina.length > 0,
                    page: f.page,
                    pages,
                    total: all.length
                }, canEdit);
                target.querySelectorAll('[data-page]').forEach((btn) => btn.addEventListener('click', () => {
                    const p = Number(btn.dataset.page);
                    if (p >= 1 && p <= pages) {
                        f.page = p;
                        renderTable();
                    }
                }));
                target.querySelectorAll('tr[data-alumno]').forEach((tr) => tr.addEventListener('click', () => openAlumnoDrawer(tr.dataset.alumno)));
                target.querySelectorAll('[data-open]').forEach((btn) => btn.addEventListener('click', (e) => {
                    e.stopPropagation();
                    openAlumnoDrawer(btn.dataset.open);
                }));
                const clear = target.querySelector('#al-clear');
                if (clear)
                    clear.addEventListener('click', () => {
                        f.q = '';
                        f.nivel = 'Todos';
                        f.grupo = 'Todos';
                        f.estatus = 'Todos';
                        f.page = 1;
                        view.querySelector('#al-q').value = '';
                        view.querySelector('#al-nivel').value = 'Todos';
                        view.querySelector('#al-grupo').value = 'Todos';
                        view.querySelector('#al-estatus').value = 'Todos';
                        renderTable();
                    });
                const emptyNew = target.querySelector('#al-empty-new');
                if (emptyNew)
                    emptyNew.addEventListener('click', () => openStudentForm(null, school.id));
            }
            view.querySelector('#al-q').addEventListener('input', (e) => { f.q = e.target.value; f.page = 1; renderTable(); });
            view.querySelector('#al-nivel').addEventListener('change', (e) => { f.nivel = e.target.value; f.page = 1; renderTable(); });
            view.querySelector('#al-grupo').addEventListener('change', (e) => { f.grupo = e.target.value; f.page = 1; renderTable(); });
            view.querySelector('#al-estatus').addEventListener('change', (e) => { f.estatus = e.target.value; f.page = 1; renderTable(); });
            view.querySelector('#al-export').addEventListener('click', () => {
                const rows = filtrarAlumnos(school, f);
                AC.UI.downloadCSV(`alumnos-${school.cct}.csv`, [
                    { label: 'Matrícula', key: 'matricula' }, { label: 'Nombre', key: 'nombreCompleto' },
                    { label: 'CURP', key: 'curp' }, { label: 'Nivel', key: 'nivel' },
                    { label: 'Grupo', value: (a) => AC.Store.grupoNombre(a.grupoId) },
                    { label: 'Estatus', key: 'estatus' },
                    { label: 'Tutor', value: (a) => { const t = AC.Store.tutor(a.tutorId); return t ? t.nombre : ''; } },
                    { label: 'Teléfono tutor', value: (a) => { const t = AC.Store.tutor(a.tutorId); return t ? t.telefono : ''; } },
                    { label: 'Asistencia %', value: (a) => AC.Store.asistenciaAlumno(a.id) },
                    { label: 'Promedio', value: (a) => AC.Store.promedioAlumno(a.id) },
                    { label: 'Beca %', key: 'beca' }, { label: 'Adeudo', value: (a) => AC.Store.adeudoAlumno(a.id) }
                ], rows);
                AC.UI.toast(`Padrón exportado (${rows.length} alumnos).`, 'success');
            });
            const newBtn = view.querySelector('#al-new');
            if (newBtn)
                newBtn.addEventListener('click', () => openStudentForm(null, school.id));
            renderTable();
        }
        EscuelaViews.alumnos = alumnos;
    })(EscuelaViews = AC.EscuelaViews || (AC.EscuelaViews = {}));
    /* --------------------------------------------------------------- drawer */
    let lastDrawerStudent = null;
    /** Fase 1: datos del tab Resumen. Sin HTML. */
    function construirModeloResumenAlumno(a) {
        const pct = AC.Store.asistenciaAlumno(a.id);
        const prom = AC.Store.promedioAlumno(a.id);
        const adeudo = AC.Store.adeudoAlumno(a.id);
        const tutor = AC.Store.tutor(a.tutorId);
        const alertas = [];
        if (pct !== null && pct < 86)
            alertas.push(`Asistencia por debajo del 86% (${pct.toFixed(1)}%).`);
        if (prom !== null && prom < 7)
            alertas.push(`Promedio por debajo de 7.0 (${prom.toFixed(1)}).`);
        if (adeudo > 0)
            alertas.push(`Adeudo de colegiaturas por ${AC.UI.fmtMoney(adeudo)}.`);
        return {
            asistencia: {
                valor: pct === null ? '—' : `${pct.toFixed(1)}%`,
                delta: pct === null ? 'Sin registro' : pct >= 90 ? 'En rango' : 'Revisar',
                clase: pct !== null && pct < 86 ? 'delta-err' : 'delta-pos'
            },
            promedio: {
                valor: prom === null ? '—' : prom.toFixed(1),
                delta: prom !== null && prom < 7 ? 'Bajo meta' : 'Escala 0–10',
                clase: prom !== null && prom < 7 ? 'delta-err' : 'delta-pos'
            },
            adeudo: {
                valor: AC.UI.fmtMoney(adeudo),
                delta: adeudo > 0 ? 'Por cobrar' : 'Al día',
                clase: adeudo > 0 ? 'delta-warn' : 'delta-pos'
            },
            beca: { valor: `${a.beca}%`, delta: a.beca ? 'Aplicada' : 'Sin beca', clase: '' },
            alertas,
            ficha: {
                nombre: a.nombreCompleto,
                matricula: a.matricula,
                curp: a.curp,
                nacimiento: AC.UI.fmtDate(a.fechaNacimiento),
                sexo: a.sexo === 'F' ? 'Femenino' : 'Masculino',
                grupo: AC.Store.grupoNombre(a.grupoId),
                ingreso: AC.UI.fmtDate(a.fechaIngreso),
                tutor: tutor ? `${tutor.nombre} · ${tutor.parentesco}` : 'Sin tutor',
                telefono: tutor ? tutor.telefono : '—'
            }
        };
    }
    /** Fase 2: render del tab Resumen. */
    function renderResumenAlumno(m) {
        return AC.tpl('expediente-resumen', {
            kpiAsistencia: AC.UI.kpi({ label: 'Asistencia', value: m.asistencia.valor, sub: 'últimas 4 semanas', delta: m.asistencia.delta, deltaClass: m.asistencia.clase }),
            kpiPromedio: AC.UI.kpi({ label: 'Promedio', value: m.promedio.valor, sub: `ciclo ${AC.Store.cycle()}`, delta: m.promedio.delta, deltaClass: m.promedio.clase }),
            kpiAdeudo: AC.UI.kpi({ label: 'Adeudo', value: m.adeudo.valor, sub: 'colegiaturas del ciclo', delta: m.adeudo.delta, deltaClass: m.adeudo.clase }),
            kpiBeca: AC.UI.kpi({ label: 'Beca', value: m.beca.valor, sub: 'sobre colegiatura', delta: m.beca.delta }),
            alerta: m.alertas.length
                ? AC.UI.alert(`<strong>Requiere seguimiento:</strong> ${AC.UI.esc(m.alertas.join(' '))}`, 'warn')
                : AC.UI.alert('Sin alertas: asistencia, promedio y finanzas en orden.', 'success'),
            ficha: m.ficha
        });
    }
    function tabResumen(a) {
        return renderResumenAlumno(construirModeloResumenAlumno(a));
    }
    /** Fase 1: datos del tab Familia. Sin HTML. */
    function construirModeloFamiliaAlumno(a) {
        const tutor = AC.Store.tutor(a.tutorId);
        const em = a.contactoEmergencia;
        return {
            tutor: tutor ? {
                nombre: tutor.nombre,
                parentesco: tutor.parentesco,
                telefono: tutor.telefono,
                telefono2: tutor.telefono2 || '',
                email: tutor.email,
                ocupacion: tutor.ocupacion,
                direccion: tutor.direccion,
                telHref: tutor.telefono.replace(/\s/g, '')
            } : null,
            emergencia: em && em.nombre ? {
                nombre: em.nombre,
                parentesco: em.parentesco,
                telefono: em.telefono,
                alterno: em.telefono2 || '—'
            } : null,
            medica: {
                tipoSangre: a.tipoSangre,
                alergias: a.alergias,
                seguroMedico: a.seguroMedico,
                medico: a.medico,
                notas: a.notasMedicas
            },
            autorizaSalida: a.autorizaSalida,
            autorizaFotos: a.autorizaFotos
        };
    }
    /** Fase 2: render del tab Familia. */
    function renderFamiliaAlumno(m) {
        return AC.tpl('expediente-familia', {
            ...m,
            iconoTutor: AC.UI.icon('users', 14),
            iconoEmergencia: AC.UI.icon('phone', 14),
            iconoMedica: AC.UI.icon('heart', 14),
            iconoAutoriza: AC.UI.icon('shield', 14),
            iconoLlamar: AC.UI.icon('phone', 14),
            iconoCorreo: AC.UI.icon('mail', 14),
            badgeSangre: AC.UI.badge(m.medica.tipoSangre, 'red'),
            badgeSalida: AC.UI.badge(m.autorizaSalida ? 'Salida autorizada' : 'Salida restringida', m.autorizaSalida ? 'green' : 'red'),
            badgeFotos: AC.UI.badge(m.autorizaFotos ? 'Uso de imagen autorizado' : 'Uso de imagen restringido', m.autorizaFotos ? 'green' : 'amber')
        });
    }
    function tabFamilia(a) {
        return renderFamiliaAlumno(construirModeloFamiliaAlumno(a));
    }
    /** Fase 1: obtiene y calcula. No genera HTML. */
    function construirModeloAcademico(a) {
        const ciclo = AC.Store.cycle();
        const subjects = AC.Store.materiaDeGrupo(a.grupoId);
        // Índice materia|periodo en una sola pasada: evita filter() dentro de map().
        const notas = new Map();
        const calificaciones = AC.Store.state.calificaciones.filter((c) => c.alumnoId === a.id && c.ciclo === ciclo);
        for (let i = 0; i < calificaciones.length; i++) {
            const c = calificaciones[i];
            notas.set(`${c.materiaId}|${c.periodo}`, Number(c.valor));
        }
        // Índice de docentes: evita find() por cada materia.
        const docentes = new Map();
        for (let i = 0; i < AC.Store.state.profesores.length; i++) {
            const p = AC.Store.state.profesores[i];
            docentes.set(p.id, p.nombre);
        }
        const filas = subjects.map((s) => {
            const v1 = notas.get(`${s.id}|1`);
            const v2 = notas.get(`${s.id}|2`);
            const p1 = v1 === undefined ? null : v1;
            const p2 = v2 === undefined ? null : v2;
            const medias = [];
            if (p1 !== null)
                medias.push(p1);
            if (p2 !== null)
                medias.push(p2);
            const media = medias.length ? medias.reduce((x, y) => x + y, 0) / medias.length : null;
            return {
                materia: { nombre: s.nombre, clave: s.clave },
                docente: docentes.get(s.profesorId || '') || '—',
                p1,
                p2,
                media
            };
        });
        const asistencia = AC.Store.state.asistencia
            .filter((x) => x.alumnoId === a.id)
            .sort((x, y) => (x.fecha < y.fecha ? 1 : -1));
        const conteo = { Presente: 0, Retardo: 0, Ausente: 0, Justificado: 0 };
        for (let i = 0; i < asistencia.length; i++) {
            const estado = asistencia[i].estado;
            if (conteo[estado] !== undefined)
                conteo[estado] += 1;
        }
        return {
            ciclo,
            filas,
            hayMaterias: filas.length > 0,
            conteo,
            ultimos: asistencia.slice(0, 5).map((r) => ({ fecha: r.fecha, estado: r.estado })),
            hayAsistencia: asistencia.length > 0,
            puedeCapturar: AC.tienePermiso(AC.usuarioActual.rol, AC.PERMISOS.EDITAR_CALIFICACIONES),
            urlCapturar: `#/escuela/${a.escuelaId}/calificaciones`
        };
    }
    /** Fase 2: renderiza. Único lugar con HTML y con iconos. */
    function renderAcademico(modelo) {
        return AC.tpl('expediente-academico', {
            ...modelo,
            iconoFlecha: AC.UI.icon('arrow-right', 13),
            iconoAsistencia: AC.UI.icon('calendar-check', 14),
            iconoReloj: AC.UI.icon('clock', 14),
            iconoCalendario: AC.UI.icon('calendar-check', 13),
            vacio: AC.UI.empty({
                icon: 'book',
                title: 'Sin materias asignadas',
                message: 'El grupo de este alumno aún no tiene materias.'
            })
        });
    }
    function tabAcademico(a) {
        return renderAcademico(construirModeloAcademico(a));
    }
    /** Fase 1: datos del tab Finanzas. Sin HTML. */
    function construirModeloFinanzasAlumno(a) {
        const school = AC.Store.escuela(a.escuelaId);
        const ciclo = AC.Store.cycle();
        const inscripcion = AC.Store.state.inscripciones.filter((i) => i.alumnoId === a.id && i.ciclo === ciclo)[0];
        const pagos = AC.Store.pagosAlumno(a.id);
        return {
            esPublica: !school || Number(school.cuota) === 0,
            ciclo,
            hayInscripcion: !!inscripcion,
            inscripcion: inscripcion
                ? { tipo: inscripcion.tipo, estatus: inscripcion.estatus, fecha: inscripcion.fecha, monto: inscripcion.monto }
                : null,
            adeudo: AC.Store.adeudoAlumno(a.id),
            pagos: pagos.map((p) => ({
                id: p.id,
                concepto: p.concepto,
                vencimiento: p.vencimiento,
                monto: p.monto,
                estatus: p.estatus,
                pagado: p.estatus === 'Pagado',
                fechaPago: p.fechaPago
            })),
            hayPagos: pagos.length > 0
        };
    }
    /** Fase 2: render del tab Finanzas. */
    function renderFinanzasAlumno(m) {
        return AC.tpl('expediente-finanzas', {
            ...m,
            iconoFile: AC.UI.icon('file', 14),
            inscripcionBadge: m.inscripcion ? AC.UI.estatusBadge(m.inscripcion.estatus) : '',
            vacio: AC.UI.empty({ icon: 'wallet', title: 'Sin colegiaturas emitidas', message: 'No hay cargos para el ciclo seleccionado.' }),
            vacioPublica: AC.UI.empty({ icon: 'wallet', title: 'Escuela pública sin colegiaturas', message: 'No se generan cargos de colegiatura.' })
        });
    }
    function tabFinanzas(a) {
        return renderFinanzasAlumno(construirModeloFinanzasAlumno(a));
    }
    function tabContent(a, tab) {
        if (tab === 'familia')
            return tabFamilia(a);
        if (tab === 'academico')
            return tabAcademico(a);
        if (tab === 'finanzas')
            return tabFinanzas(a);
        return tabResumen(a);
    }
    function renderDrawerExpediente(m) {
        return AC.tpl('expediente-drawer', m);
    }
    function renderDrawerPie(m) {
        return AC.tpl('expediente-drawer-footer', m);
    }
    /** Abre el expediente 360° en un drawer. */
    function openAlumnoDrawer(id, reopening = false) {
        const a = AC.Store.alumno(id);
        if (!a)
            return;
        const school = AC.Store.escuela(a.escuelaId);
        if (!school)
            return;
        let tab = 'resumen';
        if (AC.ui.drawer && AC.ui.drawer.id === id && AC.ui.drawerTab)
            tab = AC.ui.drawerTab;
        if (lastDrawerStudent !== id)
            tab = 'resumen';
        lastDrawerStudent = id;
        AC.ui.drawerTab = tab;
        const canEdit = AC.can(AC.PERMISOS.EDITAR_ALUMNO);
        const tabs = [
            { id: 'resumen', label: 'Resumen' }, { id: 'familia', label: 'Familia y emergencia' },
            { id: 'academico', label: 'Académico' }, { id: 'finanzas', label: 'Finanzas' }
        ];
        const cuerpo = renderDrawerExpediente({
            iniciales: AC.UI.initials(a.nombreCompleto),
            nombre: a.nombreCompleto,
            matricula: a.matricula,
            grupo: AC.Store.grupoNombre(a.grupoId),
            tabs: tabs.map((t) => ({ id: t.id, label: t.label, activo: t.id === tab })),
            contenido: tabContent(a, tab),
            badgeEstatus: AC.UI.estatusBadge(a.estatus),
            badgeNivel: AC.UI.badge(a.nivel, 'blue'),
            badgeBeca: a.beca > 0 ? AC.UI.badge(`Beca ${a.beca}%`, 'green') : '',
            badgeAlergia: a.alergias !== 'Ninguna' ? AC.UI.badge(`Alergia: ${a.alergias}`, 'amber') : ''
        });
        const drawer = AC.UI.openDrawer({
            title: 'Expediente del alumno',
            subtitle: `${a.matricula} · ${school.nombre}`,
            wide: true,
            onClose: () => { AC.ui.drawer = null; },
            body: cuerpo,
            footer: renderDrawerPie({
                puedeEditar: canEdit,
                puedeBaja: canEdit && a.estatus === 'Activo',
                puedeReactivar: canEdit && a.estatus !== 'Activo',
                iconoEditar: AC.UI.icon('edit', 14)
            })
        });
        AC.ui.drawer = { type: 'alumno', id };
        AC.ui.drawer = { type: 'alumno', id };
        drawer.querySelectorAll('[data-tab]').forEach((btn) => {
            btn.addEventListener('click', () => {
                AC.ui.drawerTab = btn.dataset.tab;
                drawer.querySelectorAll('[data-tab]').forEach((b) => {
                    const active = b.dataset.tab === AC.ui.drawerTab;
                    b.classList.toggle('active', active);
                    b.setAttribute('aria-selected', active ? 'true' : 'false');
                });
                const pane = drawer.querySelector('#alumno-tab');
                if (pane)
                    pane.innerHTML = tabContent(AC.Store.alumno(id), AC.ui.drawerTab);
            });
        });
        drawer.querySelector('#alumno-tab').addEventListener('click', (e) => {
            const pay = e.target.closest('[data-pay]');
            if (pay)
                registrarPago(pay.dataset.pay);
        });
        const editBtn = drawer.querySelector('[data-edit-student]');
        if (editBtn)
            editBtn.addEventListener('click', () => openStudentForm(id));
        const baja = drawer.querySelector('[data-baja-student]');
        if (baja)
            baja.addEventListener('click', () => {
                AC.UI.confirm({
                    title: 'Dar de baja al alumno',
                    message: 'Se marcará a ' + a.nombreCompleto + ' con estatus Baja temporal. El expediente y sus calificaciones se conservan.',
                    confirmLabel: 'Dar de baja', tone: 'danger'
                }).then((ok) => {
                    if (!ok)
                        return;
                    AC.Store.update('alumnos', id, { estatus: 'Baja temporal' });
                    AC.Store.log(a.escuelaId, 'alumno', 'Baja temporal de ' + a.nombreCompleto + '.', 'Dirección');
                    AC.UI.toast('Alumno marcado con baja temporal.', 'warning');
                    AC.app.refresh();
                });
            });
        const reactivar = drawer.querySelector('[data-reactivar-student]');
        if (reactivar)
            reactivar.addEventListener('click', () => {
                AC.Store.update('alumnos', id, { estatus: 'Activo' });
                AC.Store.log(a.escuelaId, 'alumno', 'Reactivación de ' + a.nombreCompleto + '.', 'Dirección');
                AC.UI.toast('Alumno reactivado.', 'success');
                AC.app.refresh();
            });
    }
    AC.openAlumnoDrawer = openAlumnoDrawer;
    /* ----------------------------------------------------------- student form */
    function openStudentForm(alumnoId, schoolId) {
        const alumno = alumnoId ? AC.Store.alumno(alumnoId) : null;
        if (!alumno && schoolId)
            AC.ui.lastSchoolId = schoolId;
        const effectiveSchoolId = alumno ? alumno.escuelaId : (schoolId || AC.ui.lastSchoolId);
        if (!effectiveSchoolId)
            return;
        const school = AC.Store.escuela(effectiveSchoolId);
        if (!school)
            return;
        const groups = AC.Store.gruposDe(school.id);
        const tutor = alumno ? AC.Store.tutor(alumno.tutorId) : null;
        const em = alumno ? (alumno.contactoEmergencia || {}) : {};
        const values = alumno ? {
            nombres: alumno.nombres, apellidos: alumno.apellidos, fechaNacimiento: alumno.fechaNacimiento,
            sexo: alumno.sexo, curp: alumno.curp, nivel: alumno.nivel, grupoId: alumno.grupoId,
            estatus: alumno.estatus, beca: alumno.beca, fechaIngreso: alumno.fechaIngreso,
            tutorNombre: tutor ? tutor.nombre : '', tutorParentesco: tutor ? tutor.parentesco : 'Madre',
            tutorTelefono: tutor ? tutor.telefono : '', tutorEmail: tutor ? tutor.email : '',
            tutorDireccion: tutor ? tutor.direccion : '', tutorOcupacion: tutor ? tutor.ocupacion : '',
            tipoSangre: alumno.tipoSangre, alergias: alumno.alergias, seguroMedico: alumno.seguroMedico,
            medico: alumno.medico, emergenciaNombre: em.nombre || '', emergenciaParentesco: em.parentesco || '',
            emergenciaTelefono: em.telefono || '', notasMedicas: alumno.notasMedicas,
            autorizaSalida: alumno.autorizaSalida, autorizaFotos: alumno.autorizaFotos
        } : {
            nivel: school.niveles[0],
            grupoId: groups.filter((g) => g.nivel === school.niveles[0])[0] ? groups.filter((g) => g.nivel === school.niveles[0])[0].id : '',
            estatus: 'Activo', beca: 0, fechaIngreso: AC.UI.hoyISO(), sexo: 'F', tutorParentesco: 'Madre',
            tipoSangre: 'O+', alergias: 'Ninguna', seguroMedico: 'IMSS', autorizaSalida: true, autorizaFotos: true
        };
        const fields = [
            { type: 'section', name: 's1', label: 'Datos del alumno' },
            { name: 'nombres', label: 'Nombre(s)', span: 3, required: true, autocomplete: 'given-name' },
            { name: 'apellidos', label: 'Apellidos', span: 3, required: true, autocomplete: 'family-name' },
            { name: 'fechaNacimiento', label: 'Fecha de nacimiento', span: 2, type: 'date', required: true, max: AC.UI.hoyISO() },
            { name: 'sexo', label: 'Sexo', span: 2, type: 'select', options: [{ value: 'F', label: 'Femenino' }, { value: 'M', label: 'Masculino' }], required: true },
            { name: 'curp', label: 'CURP', span: 2, pattern: '[A-Za-z0-9]{18}', maxlength: 18, help: '18 caracteres. Datos ficticios en esta demo.' },
            { name: 'nivel', label: 'Nivel', span: 2, type: 'select', options: school.niveles, required: true },
            { name: 'grupoId', label: 'Grupo', span: 2, type: 'select', options: groups.map((g) => ({ value: g.id, label: g.nombre })), required: true },
            { name: 'estatus', label: 'Estatus', span: 2, type: 'select', options: ['Activo', 'Baja temporal', 'Egresado'], required: true },
            { name: 'fechaIngreso', label: 'Fecha de ingreso', span: 2, type: 'date', required: true, max: AC.UI.hoyISO() },
            { name: 'beca', label: 'Beca (%)', span: 2, type: 'number', min: 0, max: 100, step: 5, help: '0 si no tiene beca.' },
            { type: 'section', name: 's2', label: 'Tutor y familia' },
            { name: 'tutorNombre', label: 'Nombre del tutor', span: 3, required: true },
            { name: 'tutorParentesco', label: 'Parentesco', span: 2, type: 'select', options: ['Madre', 'Padre', 'Tutor', 'Abuelo(a)', 'Tío(a)', 'Hermano(a)'], required: true },
            { name: 'tutorTelefono', label: 'Teléfono', span: 2, type: 'tel', required: true, pattern: '[0-9+\\s\\-]{8,20}' },
            { name: 'tutorEmail', label: 'Correo', span: 3, type: 'email', required: true },
            { name: 'tutorDireccion', label: 'Dirección', span: 4 },
            { name: 'tutorOcupacion', label: 'Ocupación', span: 2 },
            { type: 'section', name: 's3', label: 'Información de emergencia y salud' },
            { name: 'tipoSangre', label: 'Tipo de sangre', span: 2, type: 'select', options: ['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'], required: true },
            { name: 'alergias', label: 'Alergias', span: 2, placeholder: 'Ninguna, penicilina…' },
            { name: 'seguroMedico', label: 'Seguro médico', span: 2, placeholder: 'IMSS, GNP, sin seguro…' },
            { name: 'medico', label: 'Médico tratante', span: 3, placeholder: 'Dr. Nombre · clínica' },
            { name: 'emergenciaNombre', label: 'Contacto de emergencia', span: 3, placeholder: 'Nombre completo' },
            { name: 'emergenciaParentesco', label: 'Parentesco', span: 2, placeholder: 'Abuela, tío…' },
            { name: 'emergenciaTelefono', label: 'Teléfono de emergencia', span: 2, type: 'tel', pattern: '[0-9+\\s\\-]{8,20}' },
            { name: 'notasMedicas', label: 'Notas médicas', span: 6, type: 'textarea', rows: 2 },
            { name: 'autorizaSalida', label: 'Autoriza salida con el tutor registrado', span: 3, type: 'checkbox' },
            { name: 'autorizaFotos', label: 'Autoriza uso de imagen institucional', span: 3, type: 'checkbox' }
        ];
        AC.UI.formModal({
            title: alumno ? 'Editar alumno' : 'Registrar nuevo alumno',
            subtitle: school.nombre + ' · ' + AC.Store.cycle(),
            fields, values,
            submitLabel: alumno ? 'Guardar cambios' : 'Registrar alumno',
            note: alumno ? '' : 'Al guardar se crea el expediente y el tutor principal en un solo paso. La matrícula se genera automáticamente.',
            onMount: (modal, form) => {
                const nivelSel = form.querySelector('[name="nivel"]');
                const grupoSel = form.querySelector('[name="grupoId"]');
                nivelSel.addEventListener('change', () => {
                    const filtered = groups.filter((g) => g.nivel === nivelSel.value);
                    grupoSel.innerHTML = filtered
                        .map((g) => `<option value="${AC.UI.esc(g.id)}">${AC.UI.esc(g.nombre)}</option>`)
                        .join('') || '<option value="">Sin grupos en este nivel</option>';
                });
            },
            onSubmit: (data) => {
                const group = AC.Store.grupo(data.grupoId);
                if (!group || group.nivel !== data.nivel)
                    return 'El grupo seleccionado no pertenece al nivel indicado. Elige un grupo compatible.';
                const tutorData = {
                    nombre: data.tutorNombre, parentesco: data.tutorParentesco, telefono: data.tutorTelefono,
                    email: data.tutorEmail, direccion: data.tutorDireccion, ocupacion: data.tutorOcupacion
                };
                const payload = {
                    nombres: data.nombres, apellidos: data.apellidos, nombreCompleto: data.nombres + ' ' + data.apellidos,
                    fechaNacimiento: data.fechaNacimiento, sexo: data.sexo, curp: String(data.curp || '').toUpperCase(),
                    nivel: data.nivel, grado: group.grado, grupoId: data.grupoId, estatus: data.estatus,
                    fechaIngreso: data.fechaIngreso, beca: Number(data.beca) || 0, colegiatura: school.cuota,
                    tipoSangre: data.tipoSangre, alergias: data.alergias || 'Ninguna',
                    seguroMedico: data.seguroMedico || '', medico: data.medico || '',
                    autorizaSalida: !!data.autorizaSalida, autorizaFotos: !!data.autorizaFotos,
                    notasMedicas: data.notasMedicas || '',
                    contactoEmergencia: {
                        nombre: data.emergenciaNombre || data.tutorNombre,
                        parentesco: data.emergenciaParentesco || data.tutorParentesco,
                        telefono: data.emergenciaTelefono || data.tutorTelefono,
                        telefono2: ''
                    }
                };
                if (alumno) {
                    AC.Store.update('alumnos', alumno.id, payload);
                    if (tutor)
                        AC.Store.update('tutores', tutor.id, tutorData);
                    AC.Store.log(school.id, 'alumno', 'Se actualizó el expediente de ' + payload.nombreCompleto + '.', 'Dirección');
                    AC.UI.toast('Expediente actualizado.', 'success');
                    AC.ui.drawer = { type: 'alumno', id: alumno.id };
                }
                else {
                    const num = AC.Store.nextNum('alumnos');
                    const alumnoId = 'ALU-' + pad(num, 4);
                    const tutorId = 'TUT-' + pad(AC.Store.nextNum('tutores'), 4);
                    const cycleShort = AC.Store.cycle().slice(2, 4);
                    const matricula = (school.prefijo || 'ALU') + cycleShort + '-' + pad(num, 4);
                    AC.Store.state.tutores.push({
                        id: tutorId, escuelaId: school.id, esPrincipal: true, alumnoIds: [alumnoId],
                        createdAt: AC.UI.hoyISO(), telefono2: '', ...tutorData
                    });
                    AC.Store.state.alumnos.push({
                        id: alumnoId, escuelaId: school.id, matricula, tutorId, createdAt: AC.UI.hoyISO(),
                        ...payload
                    });
                    AC.Store.save();
                    AC.Store.log(school.id, 'alumno', 'Alta de ' + payload.nombreCompleto + ' en ' + group.nombre + '.', 'Dirección');
                    AC.UI.toast('Alumno registrado con matrícula ' + matricula + '.', 'success');
                    AC.ui.drawer = { type: 'alumno', id: alumnoId };
                }
                AC.app.refresh();
            }
        });
    }
    AC.openStudentForm = openStudentForm;
    /** Registra el pago de una colegiatura. */
    function registrarPago(pagoId) {
        const pago = AC.Store.pago(pagoId);
        if (!pago)
            return;
        const alumno = AC.Store.alumno(pago.alumnoId);
        AC.UI.formModal({
            title: 'Registrar pago',
            subtitle: (alumno ? alumno.nombreCompleto + ' · ' : '') + pago.concepto,
            size: 'sm',
            fields: [
                { name: 'monto', label: 'Monto (MXN)', span: 6, type: 'number', required: true, min: 0, step: 10 },
                { name: 'fechaPago', label: 'Fecha de pago', span: 6, type: 'date', required: true, max: AC.UI.hoyISO() },
                { name: 'metodo', label: 'Método', span: 6, type: 'select', options: ['Transferencia', 'Efectivo', 'Tarjeta', 'Domiciliación', 'Depósito'], required: true },
                { name: 'referencia', label: 'Referencia', span: 6, placeholder: 'REF-000000' }
            ],
            values: { monto: pago.monto, fechaPago: AC.UI.hoyISO(), metodo: 'Transferencia', referencia: pago.referencia || '' },
            submitLabel: 'Confirmar pago',
            submitIcon: 'wallet',
            onSubmit: (data) => {
                AC.Store.update('pagos', pagoId, {
                    estatus: 'Pagado', monto: Number(data.monto), fechaPago: data.fechaPago,
                    metodo: data.metodo, referencia: data.referencia || ('REF-' + String(Date.now()).slice(-6))
                });
                AC.Store.log(pago.escuelaId, 'pago', 'Pago registrado: ' + pago.concepto + ' por ' + AC.UI.fmtMoney(data.monto) + '.', 'Administración');
                AC.UI.toast('Pago registrado correctamente.', 'success');
                AC.app.refresh();
            }
        });
    }
    AC.registrarPago = registrarPago;
})(AC || (AC = {}));
