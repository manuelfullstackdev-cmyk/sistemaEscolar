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

namespace AC {
  export const ui: UiState = { role: 'Director', drawer: null, drawerTab: 'resumen', filters: {} };
  export const APP_TITLE = APP_NAME;

  /** Filtros de una vista, persistidos en memoria entre renders. */
  export function filters(key: string, defaults: Record<string, any>): Record<string, any> {
    if (!ui.filters[key]) {
      ui.filters[key] = {};
      Object.keys(defaults || {}).forEach((k) => { ui.filters[key][k] = defaults[k]; });
    }
    return ui.filters[key];
  }

  /* canView() y can() viven en constants.ts (RBAC); aquí solo se consumen. */

  interface NavItem { view: string; label: string; icon: string; href: string; badge?: number; }
  interface NavGroup { group: string; items: NavItem[]; }

  const CENTRAL_NAV: NavGroup[] = [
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

  function schoolNav(school: Escuela, activeView: string): NavGroup[] {
    const stats = Store.statsEscuela(school.id);
    const groups: NavGroup[] = [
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
      items: g.items.filter((item) => canView(item.view))
    })).filter((g) => g.items.length);
  }

  function navHtml(groups: NavGroup[], activeView: string): string {
    return groups.map((group) => {
      const enlaces = group.items.map((item) => {
        const activo = item.view === activeView;
        const badge = item.badge !== undefined ? `<span class="ac-nav-count">${UI.fmtNum(item.badge)}</span>` : '';
        return `<a class="nav-link${activo ? ' active' : ''}" href="${item.href}"${activo ? ' aria-current="page"' : ''}>${UI.icon(item.icon, 17)}<span>${UI.esc(item.label)}</span>${badge}</a>`;
      }).join('');
      return `<span class="ac-nav-label">${UI.esc(group.group)}</span><nav class="ac-nav" aria-label="${UI.esc(group.group)}">${enlaces}</nav>`;
    }).join('');
  }

  function cycleOptions(): string {
    return Store.state.config.ciclos.map((c, i) =>
      `<option value="${c}"${c === Store.cycle() ? ' selected' : ''}>Ciclo ${c}${i === 0 ? ' (activo)' : ' (histórico)'}</option>`
    ).join('');
  }

  function currentUser(school: Escuela | null): { nombre: string; rol: string } {
    if (!school || ui.role === ROLES.SUPERADMIN) return { nombre: 'Manuel Ortega', rol: 'Superadministrador' };
    const found = Store.usuariosDe(school.id).filter((u) => u.rol === ui.role)[0];
    return found ? { nombre: found.nombre, rol: found.rol } : { nombre: 'Usuario de escuela', rol: ui.role };
  }

  function brandHtml(href: string): string {
    return `<a class="ac-brand" href="${href}" aria-label="${APP_NAME} — inicio"><span class="ac-brand-mark" aria-hidden="true">AC</span><span><span class="ac-brand-name">${APP_NAME}</span><span class="ac-brand-sub">Control escolar K-12</span></span></a>`;
  }

  function headerHtml(route: RouteState): string {
    const school = route.scope === 'escuela' && route.escuelaId ? Store.escuela(route.escuelaId) : null;
    const user = currentUser(school);

    let context = '<div class="ac-context"><div><span class="ac-context-label">Plataforma</span><span class="ac-context-name">Red de escuelas</span></div></div>';
    if (school) {
      const options = Store.escuelas().map((e) =>
        `<option value="${e.id}"${e.id === school.id ? ' selected' : ''}>${UI.esc(e.nombre)}${e.estatus !== 'Activa' ? ` · ${e.estatus}` : ''}</option>`
      ).join('');
      context = `<div class="ac-context"><div class="min-w-0"><span class="ac-context-label">Escuela</span><select class="ac-context-select" id="school-switcher" aria-label="Cambiar de escuela">${options}</select></div></div>`;
    }

    let actions = `<select class="ac-cycle" id="cycle-select" aria-label="Ciclo escolar">${cycleOptions()}</select>`;
    if (school) {
      actions += `<a class="btn btn-outline-primary btn-sm d-none d-sm-inline-flex" href="#/central" id="go-central" aria-label="Centro de control">${UI.icon('grid', 15)}<span class="d-none d-md-inline">Centro de control</span></a>`;
    } else {
      actions += `<a class="btn btn-primary btn-sm" href="#/central/nueva" aria-label="Alta de escuela">${UI.icon('plus', 15)}<span class="d-none d-sm-inline">Alta de escuela</span></a>`;
    }
    actions += `<div class="ac-user" role="group" aria-label="Usuario: ${UI.esc(user.nombre)}, ${UI.esc(user.rol)}"><span class="ac-avatar" aria-hidden="true">${UI.esc(UI.initials(user.nombre))}</span><span class="ac-user-meta"><span class="ac-user-name">${UI.esc(user.nombre)}</span><span class="ac-user-role">${UI.esc(user.rol)}</span></span></div>`;

    return `<header class="ac-header"><button class="ac-icon-btn d-lg-none" type="button" data-bs-toggle="offcanvas" data-bs-target="#acSidebar" aria-label="Abrir menú de módulos" aria-controls="acSidebar">${UI.icon('menu', 20)}</button>${brandHtml('#/central')}<span class="ac-header-divider d-none d-lg-block" aria-hidden="true"></span>${context}<div class="ac-header-actions">${actions}</div></header>`;
  }

  function roleFooter(): string {
    const opciones = (['Director', 'Coordinador', 'Docente', 'Superadministrador'] as Rol[]).map((r) =>
      `<option value="${r}"${ui.role === r ? ' selected' : ''}>${r}</option>`).join('');
    return `<div class="ac-side-footer"><label class="ac-eyebrow mb-1" for="role-select">Vista como</label><select class="form-select form-select-sm" id="role-select" aria-label="Simular perfil de acceso">${opciones}</select><p class="ac-helper mt-1 mb-2" style="font-size:0.68rem">Los permisos y el menú cambian según el perfil.</p><div class="ac-storage"><span class="ac-storage-dot${Store.storageOk ? '' : ' is-off'}"></span><span>${Store.storageOk ? 'Datos guardados en este navegador' : 'Sin persistencia local: los cambios se pierden al recargar'}</span></div><button type="button" class="btn btn-ghost btn-sm mt-1" data-act="reset-demo" style="padding-left:0">${UI.icon('refresh', 14)}<span>Restablecer demo</span></button></div>`;
  }

  function storageFooter(): string {
    return `<div class="ac-side-footer"><div class="ac-storage"><span class="ac-storage-dot${Store.storageOk ? '' : ' is-off'}"></span><span>${Store.storageOk ? 'Datos guardados en este navegador' : 'Sin persistencia local'}</span></div><button type="button" class="btn btn-ghost btn-sm mt-1" data-act="reset-demo" style="padding-left:0">${UI.icon('refresh', 14)}<span>Restablecer demo</span></button></div>`;
  }

  function shellHtml(route: RouteState): string {
    const school = route.scope === 'escuela' && route.escuelaId ? Store.escuela(route.escuelaId) : null;
    const groups = school ? schoolNav(school, route.view || 'resumen') : CENTRAL_NAV;
    const back = school ? `<a class="ac-nav-back" href="#/central">${UI.icon('arrow-left', 15)}<span>Centro de control</span></a>` : '';

    return `${headerHtml(route)}<div class="ac-shell"><div class="offcanvas-lg offcanvas-start ac-sidebar" tabindex="-1" id="acSidebar" aria-labelledby="acSidebarLabel"><div class="offcanvas-header d-lg-none"><h2 class="offcanvas-title h5" id="acSidebarLabel">Módulos</h2><button type="button" class="btn-close" data-bs-dismiss="offcanvas" data-bs-target="#acSidebar" aria-label="Cerrar menú"></button></div><div class="offcanvas-body"><div class="ac-sidebar-inner">${back}${navHtml(groups, route.view || 'resumen')}${school ? roleFooter() : storageFooter()}</div></div></div><main class="ac-main" id="main"><div class="ac-page" id="view-root"></div></main></div>`;
  }

  function publicShellHtml(): string {
    return `<div class="ac-public"><header class="ac-public-header">${brandHtml('#/alta')}<div class="d-flex gap-2 align-items-center"><a class="btn btn-ghost btn-sm" href="#/central">${UI.icon('arrow-left', 15)}<span class="d-none d-sm-inline">Volver al panel</span></a><a class="btn btn-primary btn-sm" href="#/alta">${UI.icon('school', 15)}<span>Solicitar alta</span></a></div></header><main id="main"><div id="view-root"></div></main></div>`;
  }

  /* ----------------------------------------------------------------- routes */
  export function parseHash(): RouteState {
    const raw = (location.hash || '').replace(/^#\/?/, '');
    const parts = raw.split('/').filter(Boolean);
    if (!parts.length) return { scope: 'central', view: 'resumen' };
    if (parts[0] === 'alta') return { scope: 'public' };
    if (parts[0] === 'escuela' && parts[1]) return { scope: 'escuela', escuelaId: parts[1], view: parts[2] || 'resumen' };
    if (parts[0] === 'escuelas' && parts[1] === 'nueva') return { scope: 'central', view: 'nueva' };
    if (parts[0] === 'nueva') return { scope: 'central', view: 'nueva' };
    if (parts[0] === 'central') return { scope: 'central', view: parts[1] || 'resumen' };
    if (parts[0] === 'escuelas') return { scope: 'central', view: 'escuelas' };
    if (parts[0] === 'actividad') return { scope: 'central', view: 'actividad' };
    return { scope: 'central', view: 'resumen' };
  }

  /** Navega a un hash y vuelve a renderizar. */
  export function go(hash: string): void {
    if (location.hash === hash) { render(); return; }
    location.hash = hash;
  }

  function renderView(route: RouteState): void {
    const root = document.getElementById('view-root');
    if (!root) return;
    root.innerHTML = '';
    try {
      if (route.scope === 'public') {
        CentralViews.alta(root, { public: true });
        document.title = 'Alta de escuela · ' + APP_NAME;
        return;
      }
      const view = document.createElement('div');
      root.appendChild(view);
      if (route.scope === 'central') {
        const fn = (CentralViews as any)[route.view || 'resumen'] || CentralViews.resumen;
        fn(view, { route });
        document.title = (route.view === 'resumen' ? 'Centro de control' :
          route.view === 'nueva' ? 'Nueva escuela' :
            route.view === 'escuelas' ? 'Escuelas' : 'Actividad') + ' · ' + APP_NAME;
      } else if (route.escuelaId) {
        const school = Store.escuela(route.escuelaId);
        if (!school) { go('#/central'); return; }
        const fn = (EscuelaViews as any)[route.view || 'resumen'] || EscuelaViews.resumen;
        fn(view, { route, school });
        document.title = school.nombre + ' · ' + APP_NAME;
      }
    } catch (err) {
      console.error(err);
      root.innerHTML = `<div class="ac-page-head"><div><span class="ac-eyebrow">Error de aplicación</span><h1 class="ac-page-title">No se pudo <strong>renderizar la vista</strong></h1></div></div>${UI.alert('Ocurrió un error al dibujar esta pantalla. Vuelve al centro de control o restablece los datos de demostración.', 'error')}<div class="d-flex gap-2 mt-3"><a class="btn btn-primary" href="#/central">Volver al centro de control</a><button class="btn btn-outline-secondary" type="button" data-act="reset-demo">Restablecer datos</button></div>`;
    }
  }

  function bindShell(route: RouteState): void {
    const cycle = document.getElementById('cycle-select') as HTMLSelectElement | null;
    if (cycle) cycle.addEventListener('change', () => {
      Store.setCycle(cycle.value);
      UI.toast('Ciclo escolar actualizado a ' + cycle.value + '.', 'success');
      render();
    });

    const switcher = document.getElementById('school-switcher') as HTMLSelectElement | null;
    if (switcher) switcher.addEventListener('change', () => {
      go('#/escuela/' + switcher.value + '/' + (route.view || 'resumen'));
    });

    const roleSelect = document.getElementById('role-select') as HTMLSelectElement | null;
    if (roleSelect) roleSelect.addEventListener('change', () => {
      ui.role = roleSelect.value as Rol;
      if (!canView(route.view || 'resumen')) {
        UI.toast('El perfil ' + ui.role + ' no tiene acceso a este módulo. Se abrió el resumen.', 'warning');
        go('#/escuela/' + route.escuelaId + '/resumen');
        return;
      }
      UI.toast('Vista cambiada a ' + ui.role + '.', 'success');
      render();
    });

    document.querySelectorAll('.ac-nav .nav-link, .ac-nav-back').forEach((link) => {
      link.addEventListener('click', () => {
        const sidebar = document.getElementById('acSidebar');
        if (sidebar && sidebar.classList.contains('show')) {
          const inst = bootstrap.Offcanvas.getInstance(sidebar);
          if (inst) inst.hide();
        }
      });
    });

    document.querySelectorAll('[data-act="reset-demo"]').forEach((btn) => {
      btn.addEventListener('click', () => {
        UI.confirm({
          title: 'Restablecer datos de demostración',
          message: 'Se eliminarán los cambios que hayas hecho y se restaurará el conjunto original: 4 escuelas, 234 alumnos, calificaciones, pagos y comunicados.',
          confirmLabel: 'Restablecer',
          tone: 'danger',
          note: 'Esta acción no se puede deshacer.'
        }).then((ok) => {
          if (!ok) return;
          Store.reset();
          ui.filters = {};
          ui.drawer = null;
          UI.closeDrawer(true);
          UI.toast('Datos de demostración restablecidos.', 'success');
          go('#/central');
          render();
        });
      });
    });

    const goCentral = document.getElementById('go-central');
    if (goCentral) goCentral.addEventListener('click', () => { ui.role = 'Superadministrador'; });
  }

  /** Pipeline completo: ruta → shell → vista → bindings. */
  export function render(): void {
    const route = parseHash();
    if (route.scope === 'public') {
      const app = document.getElementById('app');
      if (app) app.innerHTML = publicShellHtml();
    } else {
      if (route.scope === 'central') ui.role = 'Superadministrador';
      if (route.scope === 'escuela' && route.escuelaId) {
        const school = Store.escuela(route.escuelaId);
        if (!school) { location.hash = '#/central'; return; }
        if (!canView(route.view || 'resumen')) {
          location.hash = '#/escuela/' + school.id + '/resumen';
          return;
        }
        if (school.estatus === 'Suspendida' && route.view !== 'resumen' && route.view !== 'configuracion') {
          location.hash = '#/escuela/' + school.id + '/resumen';
          return;
        }
      }
      const app = document.getElementById('app');
      if (app) app.innerHTML = shellHtml(route);
    }
    bindShell(route);
    renderView(route);
    if (ui.drawer && ui.drawer.type === 'alumno' && typeof openAlumnoDrawer === 'function') {
      openAlumnoDrawer(ui.drawer.id, true);
    }
  }

  export const app = {
    render,
    refresh: render,
    go,
    toast: (msg: string, tone?: string) => UI.toast(msg, tone),
    route: parseHash
  };

  function boot(): void {
    Store.init();
    if (!location.hash) location.hash = '#/central';
    render();
    window.addEventListener('hashchange', () => {
      ui.drawer = null;
      UI.closeDrawer(true);
      render();
      window.scrollTo({ top: 0, behavior: 'auto' });
    });
    const skip = document.querySelector('.skip-link');
    if (skip) skip.addEventListener('click', (e) => {
      e.preventDefault();
      const main = document.getElementById('main');
      if (main) { main.setAttribute('tabindex', '-1'); main.focus(); main.scrollIntoView(); }
    });
    if (!Store.storageOk) UI.toast('Este navegador no permite guardar datos locales: la sesión es temporal.', 'warning');
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
}
