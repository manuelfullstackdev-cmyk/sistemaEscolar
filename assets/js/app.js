"use strict";
/* Aula Control — shell, router por hash, permisos y arranque.
 *
 * El render es un pipeline:
 *   parseHash() → validación de acceso/estado → shellHtml() (header + sidebar)
 *   → renderView() (vista) → bindShell() (selectores de ciclo, escuela y rol).
 *
 * Cualquier excepción de una vista cae en el catch de renderView(), que pinta
 * una pantalla de recuperación en vez de dejar medio layout.
 * Este archivo no compara roles: delega en canView()/can() de constants.ts.
 */
var AC;
(function (AC) {
    AC.ui = { role: 'Director', drawer: null, drawerTab: 'resumen', filters: {} };
    AC.APP_TITLE = AC.APP_NAME;
    /** Filtros de una vista, persistidos en memoria entre renders. */
    function filters(key, defaults) {
        if (!AC.ui.filters[key]) {
            AC.ui.filters[key] = {};
            Object.keys(defaults || {}).forEach((k) => { AC.ui.filters[key][k] = defaults[k]; });
        }
        return AC.ui.filters[key];
    }
    AC.filters = filters;
    const CENTRAL_NAV = [
        { group: 'Plataforma', items: [
                { view: 'resumen', label: 'Resumen', icon: 'grid', href: '#/central' },
                { view: 'escuelas', label: 'Escuelas', icon: 'school', href: '#/central/escuelas' },
                { view: 'actividad', label: 'Actividad', icon: 'activity', href: '#/central/actividad' }
            ] },
        { group: 'Altas y control', items: [
                { view: 'nueva', label: 'Nueva escuela', icon: 'plus', href: '#/central/nueva' },
                { view: 'publica', label: 'Formulario público', icon: 'external', href: '#/alta' }
            ] }
    ];
    function schoolNav(school, activeView) {
        const stats = AC.Store.statsEscuela(school.id);
        const groups = [
            { group: 'Gestión escolar', items: [
                    { view: 'resumen', label: 'Resumen', icon: 'grid', href: '#/escuela/' + school.id + '/resumen' },
                    { view: 'alumnos', label: 'Alumnos', icon: 'users', href: '#/escuela/' + school.id + '/alumnos', badge: stats.activos },
                    { view: 'profesores', label: 'Profesores', icon: 'cap', href: '#/escuela/' + school.id + '/profesores', badge: stats.docentes },
                    { view: 'materias', label: 'Materias', icon: 'book', href: '#/escuela/' + school.id + '/materias', badge: stats.materias },
                    { view: 'grupos', label: 'Grupos', icon: 'layers', href: '#/escuela/' + school.id + '/grupos', badge: stats.grupos }
                ] },
            { group: 'Académico', items: [
                    { view: 'asistencia', label: 'Asistencia', icon: 'calendar-check', href: '#/escuela/' + school.id + '/asistencia' },
                    { view: 'calificaciones', label: 'Calificaciones', icon: 'clipboard', href: '#/escuela/' + school.id + '/calificaciones' }
                ] },
            { group: 'Administración', items: [
                    { view: 'finanzas', label: 'Finanzas', icon: 'wallet', href: '#/escuela/' + school.id + '/finanzas' },
                    { view: 'comunicados', label: 'Comunicados', icon: 'megaphone', href: '#/escuela/' + school.id + '/comunicados' },
                    { view: 'usuarios', label: 'Usuarios y roles', icon: 'shield', href: '#/escuela/' + school.id + '/usuarios' }
                ] },
            { group: 'Sistema', items: [
                    { view: 'configuracion', label: 'Configuración', icon: 'settings', href: '#/escuela/' + school.id + '/configuracion' }
                ] }
        ];
        return groups.map((g) => ({
            group: g.group,
            items: g.items.filter((item) => AC.canView(item.view))
        })).filter((g) => g.items.length);
    }
    function navHtml(groups, activeView) {
        return groups.map((group) => {
            const enlaces = group.items.map((item) => {
                const activo = item.view === activeView;
                const badge = item.badge !== undefined ? `<span class="ac-nav-count">${AC.UI.fmtNum(item.badge)}</span>` : '';
                return `<a class="nav-link${activo ? ' active' : ''}" href="${item.href}"${activo ? ' aria-current="page"' : ''}>${AC.UI.icon(item.icon, 17)}<span>${AC.UI.esc(item.label)}</span>${badge}</a>`;
            }).join('');
            return `<span class="ac-nav-label">${AC.UI.esc(group.group)}</span><nav class="ac-nav" aria-label="${AC.UI.esc(group.group)}">${enlaces}</nav>`;
        }).join('');
    }
    function cycleOptions() {
        return AC.Store.state.config.ciclos.map((c, i) => `<option value="${c}"${c === AC.Store.cycle() ? ' selected' : ''}>Ciclo ${c}${i === 0 ? ' (activo)' : ' (histórico)'}</option>`).join('');
    }
    function currentUser(school) {
        if (!school || AC.ui.role === AC.ROLES.SUPERADMIN)
            return { nombre: 'Manuel Ortega', rol: 'Superadministrador' };
        const found = AC.Store.usuariosDe(school.id).filter((u) => u.rol === AC.ui.role)[0];
        return found ? { nombre: found.nombre, rol: found.rol } : { nombre: 'Usuario de escuela', rol: AC.ui.role };
    }
    function brandHtml(href) {
        return `<a class="ac-brand" href="${href}" aria-label="${AC.APP_NAME} — inicio"><span class="ac-brand-mark" aria-hidden="true">AC</span><span><span class="ac-brand-name">${AC.APP_NAME}</span><span class="ac-brand-sub">Control escolar K-12</span></span></a>`;
    }
    function headerHtml(route) {
        const school = route.scope === 'escuela' && route.escuelaId ? AC.Store.escuela(route.escuelaId) : null;
        const user = currentUser(school);
        let context = '<div class="ac-context"><div><span class="ac-context-label">Plataforma</span><span class="ac-context-name">Red de escuelas</span></div></div>';
        if (school) {
            const options = AC.Store.escuelas().map((e) => `<option value="${e.id}"${e.id === school.id ? ' selected' : ''}>${AC.UI.esc(e.nombre)}${e.estatus !== 'Activa' ? ` · ${e.estatus}` : ''}</option>`).join('');
            context = `<div class="ac-context"><div class="min-w-0"><span class="ac-context-label">Escuela</span><select class="ac-context-select" id="school-switcher" aria-label="Cambiar de escuela">${options}</select></div></div>`;
        }
        let actions = `<select class="ac-cycle" id="cycle-select" aria-label="Ciclo escolar">${cycleOptions()}</select>`;
        if (school) {
            actions += `<a class="btn btn-outline-primary btn-sm d-none d-sm-inline-flex" href="#/central" id="go-central" aria-label="Centro de control">${AC.UI.icon('grid', 15)}<span class="d-none d-md-inline">Centro de control</span></a>`;
        }
        else {
            actions += `<a class="btn btn-primary btn-sm" href="#/central/nueva" aria-label="Alta de escuela">${AC.UI.icon('plus', 15)}<span class="d-none d-sm-inline">Alta de escuela</span></a>`;
        }
        actions += `<div class="ac-user" role="group" aria-label="Usuario: ${AC.UI.esc(user.nombre)}, ${AC.UI.esc(user.rol)}"><span class="ac-avatar" aria-hidden="true">${AC.UI.esc(AC.UI.initials(user.nombre))}</span><span class="ac-user-meta"><span class="ac-user-name">${AC.UI.esc(user.nombre)}</span><span class="ac-user-role">${AC.UI.esc(user.rol)}</span></span></div>`;
        return `<header class="ac-header"><button class="ac-icon-btn d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#acSidebar" aria-label="Abrir menú de módulos" aria-controls="acSidebar">${AC.UI.icon('menu', 20)}</button>${brandHtml('#/central')}<span class="ac-header-divider d-none d-lg-block" aria-hidden="true"></span>${context}<div class="ac-header-actions">${actions}</div></header>`;
    }
    function roleFooter() {
        const opciones = ['Director', 'Coordinador', 'Docente', 'Superadministrador'].map((r) => `<option value="${r}"${AC.ui.role === r ? ' selected' : ''}>${r}</option>`).join('');
        return `<div class="ac-side-footer"><label class="ac-eyebrow mb-1" for="role-select">Vista como</label><select class="form-select form-select-sm" id="role-select" aria-label="Simular perfil de acceso">${opciones}</select><p class="ac-helper mt-1 mb-2" style="font-size:0.68rem">Los permisos y el menú cambian según el perfil.</p><div class="ac-storage"><span class="ac-storage-dot${AC.Store.storageOk ? '' : ' is-off'}"></span><span>${AC.Store.storageOk ? 'Datos guardados en este navegador' : 'Sin persistencia local: los cambios se pierden al recargar'}</span></div><button type="button" class="btn btn-ghost btn-sm mt-1" data-act="reset-demo" style="padding-left:0">${AC.UI.icon('refresh', 14)}<span>Restablecer demo</span></button></div>`;
    }
    function storageFooter() {
        return `<div class="ac-side-footer"><div class="ac-storage"><span class="ac-storage-dot${AC.Store.storageOk ? '' : ' is-off'}"></span><span>${AC.Store.storageOk ? 'Datos guardados en este navegador' : 'Sin persistencia local'}</span></div><button type="button" class="btn btn-ghost btn-sm mt-1" data-act="reset-demo" style="padding-left:0">${AC.UI.icon('refresh', 14)}<span>Restablecer demo</span></button></div>`;
    }
    function shellHtml(route) {
        const school = route.scope === 'escuela' && route.escuelaId ? AC.Store.escuela(route.escuelaId) : null;
        const groups = school ? schoolNav(school, route.view || 'resumen') : CENTRAL_NAV;
        const back = school ? `<a class="ac-nav-back" href="#/central">${AC.UI.icon('arrow-left', 15)}<span>Centro de control</span></a>` : '';
        return `${headerHtml(route)}<div class="ac-shell"><div class="offcanvas-lg offcanvas-start ac-sidebar" tabindex="-1" id="acSidebar" aria-labelledby="acSidebarLabel"><div class="offcanvas-header d-lg-none"><h2 class="offcanvas-title h5" id="acSidebarLabel">Módulos</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#acSidebar" aria-label="Cerrar menú"></button></div><div class="offcanvas-body"><div class="ac-sidebar-inner">${back}${navHtml(groups, route.view || 'resumen')}${school ? roleFooter() : storageFooter()}</div></div></div><main class="ac-main" id="main"><div class="ac-page" id="view-root"></div></main></div>`;
    }
    function publicShellHtml() {
        return `<div class="ac-public"><header class="ac-public-header">${brandHtml('#/alta')}<div class="d-flex gap-2 align-items-center"><a class="btn btn-ghost btn-sm" href="#/central">${AC.UI.icon('arrow-left', 15)}<span class="d-none d-sm-inline">Volver al panel</span></a><a class="btn btn-primary btn-sm" href="#/alta">${AC.UI.icon('school', 15)}<span>Solicitar alta</span></a></div></header><main id="main"><div id="view-root"></div></main></div>`;
    }
    /* ----------------------------------------------------------------- routes */
    function parseHash() {
        const raw = (location.hash || '').replace(/^#\/?/, '');
        const parts = raw.split('/').filter(Boolean);
        if (!parts.length)
            return { scope: 'central', view: 'resumen' };
        if (parts[0] === 'alta')
            return { scope: 'public' };
        if (parts[0] === 'escuela' && parts[1])
            return { scope: 'escuela', escuelaId: parts[1], view: parts[2] || 'resumen' };
        if (parts[0] === 'escuelas' && parts[1] === 'nueva')
            return { scope: 'central', view: 'nueva' };
        if (parts[0] === 'nueva')
            return { scope: 'central', view: 'nueva' };
        if (parts[0] === 'central')
            return { scope: 'central', view: parts[1] || 'resumen' };
        if (parts[0] === 'escuelas')
            return { scope: 'central', view: 'escuelas' };
        if (parts[0] === 'actividad')
            return { scope: 'central', view: 'actividad' };
        return { scope: 'central', view: 'resumen' };
    }
    AC.parseHash = parseHash;
    /** Navega a un hash y vuelve a renderizar. */
    function go(hash) {
        if (location.hash === hash) {
            render();
            return;
        }
        location.hash = hash;
    }
    AC.go = go;
    function renderView(route) {
        const root = document.getElementById('view-root');
        if (!root)
            return;
        root.innerHTML = '';
        try {
            if (route.scope === 'public') {
                AC.CentralViews.alta(root, { public: true });
                document.title = 'Alta de escuela · ' + AC.APP_NAME;
                return;
            }
            const view = document.createElement('div');
            root.appendChild(view);
            if (route.scope === 'central') {
                const fn = AC.CentralViews[route.view || 'resumen'] || AC.CentralViews.resumen;
                fn(view, { route });
                document.title = (route.view === 'resumen' ? 'Centro de control' :
                    route.view === 'nueva' ? 'Nueva escuela' :
                        route.view === 'escuelas' ? 'Escuelas' : 'Actividad') + ' · ' + AC.APP_NAME;
            }
            else if (route.escuelaId) {
                const school = AC.Store.escuela(route.escuelaId);
                if (!school) {
                    go('#/central');
                    return;
                }
                const fn = AC.EscuelaViews[route.view || 'resumen'] || AC.EscuelaViews.resumen;
                fn(view, { route, school });
                document.title = school.nombre + ' · ' + AC.APP_NAME;
            }
        }
        catch (err) {
            console.error(err);
            root.innerHTML = `<div class="ac-page-head"><div><span class="ac-eyebrow">Error de aplicación</span><h1 class="ac-page-title">No se pudo <strong>renderizar la vista</strong></h1></div></div>${AC.UI.alert('Ocurrió un error al dibujar esta pantalla. Vuelve al centro de control o restablece los datos de demostración.', 'error')}<div class="d-flex gap-2 mt-3"><a class="btn btn-primary" href="#/central">Volver al centro de control</a><button class="btn btn-outline-secondary" type="button" data-act="reset-demo">Restablecer datos</button></div>`;
        }
    }
    function bindShell(route) {
        const cycle = document.getElementById('cycle-select');
        if (cycle)
            cycle.addEventListener('change', () => {
                AC.Store.setCycle(cycle.value);
                AC.UI.toast('Ciclo escolar actualizado a ' + cycle.value + '.', 'success');
                render();
            });
        const switcher = document.getElementById('school-switcher');
        if (switcher)
            switcher.addEventListener('change', () => {
                go('#/escuela/' + switcher.value + '/' + (route.view || 'resumen'));
            });
        const roleSelect = document.getElementById('role-select');
        if (roleSelect)
            roleSelect.addEventListener('change', () => {
                AC.ui.role = roleSelect.value;
                if (!AC.canView(route.view || 'resumen')) {
                    AC.UI.toast('El perfil ' + AC.ui.role + ' no tiene acceso a este módulo. Se abrió el resumen.', 'warning');
                    go('#/escuela/' + route.escuelaId + '/resumen');
                    return;
                }
                AC.UI.toast('Vista cambiada a ' + AC.ui.role + '.', 'success');
                render();
            });
        document.querySelectorAll('.ac-nav .nav-link, .ac-nav-back').forEach((link) => {
            link.addEventListener('click', () => {
                const sidebar = document.getElementById('acSidebar');
                if (sidebar && sidebar.classList.contains('show')) {
                    const inst = bootstrap.Offcanvas.getInstance(sidebar);
                    if (inst)
                        inst.hide();
                }
            });
        });
        document.querySelectorAll('[data-act="reset-demo"]').forEach((btn) => {
            btn.addEventListener('click', () => {
                AC.UI.confirm({
                    title: 'Restablecer datos de demostración',
                    message: 'Se eliminarán los cambios que hayas hecho y se restaurará el conjunto original: 4 escuelas, 234 alumnos, calificaciones, pagos y comunicados.',
                    confirmLabel: 'Restablecer',
                    tone: 'danger',
                    note: 'Esta acción no se puede deshacer.'
                }).then((ok) => {
                    if (!ok)
                        return;
                    AC.Store.reset();
                    AC.ui.filters = {};
                    AC.ui.drawer = null;
                    AC.UI.closeDrawer(true);
                    AC.UI.toast('Datos de demostración restablecidos.', 'success');
                    go('#/central');
                    render();
                });
            });
        });
        const goCentral = document.getElementById('go-central');
        if (goCentral)
            goCentral.addEventListener('click', () => { AC.ui.role = 'Superadministrador'; });
    }
    /** Pipeline completo: ruta → shell → vista → bindings. */
    function render() {
        const route = parseHash();
        if (route.scope === 'public') {
            const app = document.getElementById('app');
            if (app)
                app.innerHTML = publicShellHtml();
        }
        else {
            if (route.scope === 'central')
                AC.ui.role = 'Superadministrador';
            if (route.scope === 'escuela' && route.escuelaId) {
                const school = AC.Store.escuela(route.escuelaId);
                if (!school) {
                    location.hash = '#/central';
                    return;
                }
                if (!AC.canView(route.view || 'resumen')) {
                    location.hash = '#/escuela/' + school.id + '/resumen';
                    return;
                }
                if (school.estatus === 'Suspendida' && route.view !== 'resumen' && route.view !== 'configuracion') {
                    location.hash = '#/escuela/' + school.id + '/resumen';
                    return;
                }
            }
            const app = document.getElementById('app');
            if (app)
                app.innerHTML = shellHtml(route);
        }
        bindShell(route);
        renderView(route);
        if (AC.ui.drawer && AC.ui.drawer.type === 'alumno' && typeof AC.openAlumnoDrawer === 'function') {
            AC.openAlumnoDrawer(AC.ui.drawer.id, true);
        }
    }
    AC.render = render;
    AC.app = {
        render,
        refresh: render,
        go,
        toast: (msg, tone) => AC.UI.toast(msg, tone),
        route: parseHash
    };
    function boot() {
        AC.Store.init();
        if (!location.hash)
            location.hash = '#/central';
        render();
        window.addEventListener('hashchange', () => {
            AC.ui.drawer = null;
            AC.UI.closeDrawer(true);
            render();
            window.scrollTo({ top: 0, behavior: 'auto' });
        });
        const skip = document.querySelector('.skip-link');
        if (skip)
            skip.addEventListener('click', (e) => {
                e.preventDefault();
                const main = document.getElementById('main');
                if (main) {
                    main.setAttribute('tabindex', '-1');
                    main.focus();
                    main.scrollIntoView();
                }
            });
        if (!AC.Store.storageOk)
            AC.UI.toast('Este navegador no permite guardar datos locales: la sesión es temporal.', 'warning');
    }
    if (document.readyState === 'loading')
        document.addEventListener('DOMContentLoaded', boot);
    else
        boot();
})(AC || (AC = {}));
