/* Aula Control — vistas del operador de la plataforma.
 *
 * Resumen, escuelas, actividad y el alta (pública e interna).
 * crearEscuela() es una operación compuesta: escuela + grupo/materias base +
 * usuario Director. Si agregas un campo, actualiza docs/api-contract.md, el
 * seed y el formulario en la misma pasada.
 */

namespace AC {
  /* Catálogo de estados para el alta; el valor va tal cual al formulario. */
  const ESTADOS_MX = [
    'Aguascalientes', 'Baja California', 'Baja California Sur', 'Campeche', 'Chiapas', 'Chihuahua',
    'Ciudad de México', 'Coahuila', 'Colima', 'Durango', 'Estado de México', 'Guanajuato', 'Guerrero',
    'Hidalgo', 'Jalisco', 'Michoacán', 'Morelos', 'Nayarit', 'Nuevo León', 'Oaxaca', 'Puebla',
    'Querétaro', 'Quintana Roo', 'San Luis Potosí', 'Sinaloa', 'Sonora', 'Tabasco', 'Tamaulipas',
    'Tlaxcala', 'Veracruz', 'Yucatán', 'Zacatecas'
  ];
  /* Catálogos válidos del producto; los tipos viven en types.ts. */
  const NIVELES: Nivel[] = ['Preescolar', 'Primaria', 'Secundaria', 'Bachillerato'];
  const PLANES: Plan[] = ['Básico', 'Pro', 'Red'];

  /* Guía lateral del alta: icono, título y texto de cada paso. */
  const PASOS_ALTA = [
    { icono: 'school', titulo: 'Perfil institucional', texto: 'Nombre, CCT, modalidad, niveles, turno y contacto del director.' },
    { icono: 'users', titulo: 'Panel por roles', texto: 'Dirección, coordinación y docentes con permisos diferenciados.' },
    { icono: 'layers', titulo: 'Estructura base', texto: 'Un grupo por nivel y materias sugeridas listas para editar.' },
    { icono: 'wallet', titulo: 'Finanzas y comunicación', texto: 'Colegiaturas, inscripciones y comunicados desde el primer día.' }
  ];

  const REQUISITOS_ALTA = [
    'Ten a la mano la CCT (clave de centro de trabajo) de 10 caracteres.',
    'Define el plan y la colegiatura; puedes cambiarlos después.',
    'El alta no genera cobros reales: este prototipo guarda todo en el navegador.'
  ];

  /* Beneficios del alta pública; `texto` admite <strong> y se inserta sin escapar. */
  const BENEFICIOS_ALTA = [
    { icono: 'check-circle', texto: '<strong>Expediente 360°</strong> por alumno: tutores, emergencias, ficha médica y finanzas.' },
    { icono: 'check-circle', texto: '<strong>Operación diaria:</strong> pase de lista, calificaciones y alertas tempranas.' },
    { icono: 'check-circle', texto: '<strong>Control multi-escuela:</strong> la plataforma valida y activa cada institución.' }
  ];

  function pad(n: number, w = 2): string {
    let s = String(n);
    while (s.length < w) s = '0' + s;
    return s;
  }

  const ICONOS_RED: Record<string, string> = {
    alta: 'school', alumno: 'user-plus', profesor: 'cap', asistencia: 'calendar-check',
    calificacion: 'clipboard', pago: 'wallet', comunicado: 'megaphone', plataforma: 'activity'
  };

  function renderFeedRed(items: Actividad[]): string {
    return tpl('central-feed', {
      hayItems: items.length > 0,
      items: items.map((a) => {
        const school = a.escuelaId ? Store.escuela(a.escuelaId) : null;
        return {
          icono: UI.icon(ICONOS_RED[a.tipo] || 'activity', 14),
          texto: a.texto,
          meta: `${school ? `${school.nombre} · ` : ''}${a.actor} · ${UI.fmtDateTime(a.fecha)}`
        };
      }),
      vacio: UI.empty({ icon: 'activity', title: 'Sin actividad registrada', message: 'Las acciones de la red aparecerán aquí.' })
    });
  }

  export namespace CentralViews {
    interface TarjetaKpiCentral {
      clave: boolean;
      etiqueta: string;
      valor: string;
      sub: string;
      delta: string;
      clase: string;
    }

    interface FilaEscuelaCentral {
      id: string;
      nombre: string;
      cct: string;
      modalidad: string;
      niveles: string;
      activos: string;
      ocupacion: number;
      capacidad: string;
      estatus: string;
      plan: string;
    }

    interface ModeloCentralResumen {
      pendientes: number;
      nombresPendientes: string;
      kpis: TarjetaKpiCentral[];
      filas: FilaEscuelaCentral[];
      ocupacion: number;
      capacidadTotal: string;
      alumnosPorDocente: number;
      colegiaturaMedia: string;
      docentes: number;
      barras: BarItem[];
      actividad: Actividad[];
    }

    const ORDEN_ESTATUS: Record<string, number> = { Activa: 0, Pendiente: 1, Suspendida: 2 };

    /** Fase 1: datos del centro de control. Sin HTML. */
    function construirModeloCentralResumen(): ModeloCentralResumen {
      const stats = Store.globalStats();
      const escuelas = Store.escuelas().slice().sort((a, b) =>
        (ORDEN_ESTATUS[a.estatus] - ORDEN_ESTATUS[b.estatus]) || a.nombre.localeCompare(b.nombre));
      const pendientes = escuelas.filter((e) => e.estatus === 'Pendiente');

      const filas: FilaEscuelaCentral[] = escuelas.map((e) => {
        const st = Store.statsEscuela(e.id);
        return {
          id: e.id,
          nombre: e.nombre,
          cct: e.cct,
          modalidad: e.modalidad,
          niveles: e.niveles.join(' · '),
          activos: UI.fmtNum(st.activos),
          ocupacion: st.capacidadUso,
          capacidad: UI.fmtNum(e.capacidad),
          estatus: e.estatus,
          plan: e.plan
        };
      });

      const totalCapacidad = escuelas.reduce((a, e) => a + Number(e.capacidad || 0), 0);
      const ocupacion = totalCapacidad ? Math.round((stats.alumnos / totalCapacidad) * 100) : 0;

      return {
        pendientes: pendientes.length,
        nombresPendientes: pendientes.map((e) => e.nombre).join(', '),
        kpis: [
          { clave: true, etiqueta: 'Escuelas activas', valor: String(stats.activas), sub: `${stats.escuelas} en la red`, delta: `${stats.pendientes} pendientes`, clase: stats.pendientes ? 'delta-warn' : 'delta-pos' },
          { clave: false, etiqueta: 'Alumnos activos', valor: UI.fmtNum(stats.alumnos), sub: 'Matrícula de la red', delta: `Ciclo ${Store.cycle()}`, clase: '' },
          { clave: false, etiqueta: 'Docentes', valor: UI.fmtNum(stats.docentes), sub: 'Plantilla activa', delta: `${stats.escuelas} escuelas`, clase: '' },
          { clave: false, etiqueta: 'Ingreso mensual estimado', valor: UI.fmtMoney(stats.ingresos), sub: 'Colegiaturas proyectadas', delta: 'MXN', clase: '' }
        ],
        filas,
        ocupacion,
        capacidadTotal: UI.fmtNum(totalCapacidad),
        alumnosPorDocente: stats.docentes ? Math.round((stats.alumnos / stats.docentes) * 10) / 10 : 0,
        colegiaturaMedia: UI.fmtMoney(stats.alumnos ? Math.round(stats.ingresos / stats.alumnos) : 0),
        docentes: stats.docentes,
        barras: escuelas.map((e) => ({
          label: e.nombre, value: Store.statsEscuela(e.id).activos, tone: e.estatus === 'Activa' ? 'alt' : 'warn'
        })),
        actividad: Store.actividadDe(null, 6)
      };
    }

    /** Fase 2: render del centro de control. */
    function renderCentralResumen(m: ModeloCentralResumen): string {
      const cabecera = UI.pageHead({
        eyebrow: 'Plataforma · Red de escuelas',
        title: 'Centro de <strong>control escolar</strong>',
        helper: 'Supervisa las escuelas dadas de alta, su matrícula, plantilla docente y cobranza proyectada. Abre una escuela para entrar a su menú completo.',
        actions: `<a class="btn btn-outline-primary" href="#/central/escuelas">${UI.icon('school', 16)}<span>Ver escuelas</span></a><a class="btn btn-primary" href="#/central/nueva">${UI.icon('plus', 16)}<span>Nueva escuela</span></a>`
      });

      const pendientes = m.pendientes
        ? `<div class="mb-3">${UI.alert(`<strong>${m.pendientes} solicitud${m.pendientes > 1 ? 'es' : ''} de alta pendiente${m.pendientes > 1 ? 's' : ''}.</strong> ${UI.esc(m.nombresPendientes)}. Revisa la documentación antes de activar la cuenta.`, 'warn')}<a class="btn btn-outline-primary btn-sm mt-2" href="#/central/escuelas">Revisar solicitudes ${UI.icon('arrow-right', 13)}</a></div>`
        : '';

      const tabla = tpl('central-escuelas-tabla', {
        filas: m.filas.map((f) => ({
          ...f,
          badgeModalidad: UI.badge(f.modalidad, f.modalidad === 'Privada' ? 'blue' : 'gray'),
          estatusBadge: UI.estatusBadge(f.estatus),
          badgePlan: UI.badge(f.plan, f.plan === 'Red' ? 'purple' : f.plan === 'Pro' ? 'blue' : 'gray'),
          iconoFlecha: UI.icon('chevron-right', 13)
        }))
      });

      const indicadores = `<div class="card mt-3"><div class="card-body"><div class="ac-card-head"><div><h2 class="ac-panel-title">Indicadores de la red</h2><p class="ac-helper">Promedios comparables entre todas las escuelas activas.</p></div></div><div class="row g-2"><div class="col-12 col-md-4">${UI.kpi({ label: 'Ocupación media', value: `${m.ocupacion}%`, sub: 'de la capacidad instalada', delta: `${m.capacidadTotal} lugares` })}</div><div class="col-12 col-md-4">${UI.kpi({ label: 'Alumnos por docente', value: m.alumnosPorDocente, sub: 'ratio de la red', delta: `${m.docentes} docentes` })}</div><div class="col-12 col-md-4">${UI.kpi({ label: 'Colegiatura media', value: m.colegiaturaMedia, sub: 'ingreso mensual por alumno', delta: 'MXN' })}</div></div></div></div>`;

      return tpl('central-resumen', {
        cabecera,
        pendientes,
        kpis: m.kpis.map((k) => UI.kpi({
          key: k.clave, label: k.etiqueta, value: k.valor, sub: k.sub, delta: k.delta, deltaClass: k.clase
        })),
        tabla,
        indicadores,
        barras: Charts.bars(m.barras, { format: (v) => UI.fmtNum(v) }),
        actividad: renderFeedRed(m.actividad),
        iconoFlecha: UI.icon('arrow-right', 13)
      });
    }

    /** Centro de control: KPIs de red, escuelas, indicadores y actividad. Plantillas: central-resumen.html, central-escuelas-tabla.html, central-feed.html */
    export function resumen(view: HTMLElement): void {
      view.innerHTML = renderCentralResumen(construirModeloCentralResumen());
      view.querySelectorAll<HTMLTableRowElement>('tr[data-school]').forEach((tr) => {
        tr.addEventListener('click', (e) => {
          if ((e.target as HTMLElement).closest('a')) return;
          go(`#/escuela/${tr.dataset.school}/resumen`);
        });
      });
    }

    interface FilaEscuelaAdmin {
      id: string;
      nombre: string;
      cct: string;
      ciudad: string;
      modalidad: string;
      niveles: string;
      director: string;
      telefono: string;
      activos: string;
      ocupacion: number;
      plan: string;
      estatus: string;
    }

    /** Fase 1: escuelas filtradas y ordenadas. Sin HTML. */
    function filtrarEscuelas(f: Record<string, any>): Escuela[] {
      const q = String(f.q).trim().toLowerCase();
      return Store.escuelas().filter((e) => {
        if (f.estado !== 'Todos' && e.estatus !== f.estado) return false;
        if (f.modalidad !== 'Todas' && e.modalidad !== f.modalidad) return false;
        if (f.plan !== 'Todos' && e.plan !== f.plan) return false;
        if (!q) return true;
        return `${e.nombre} ${e.cct} ${e.director} ${e.ciudad}`.toLowerCase().indexOf(q) !== -1;
      }).sort((a, b) => (ORDEN_ESTATUS[a.estatus] - ORDEN_ESTATUS[b.estatus]) || a.nombre.localeCompare(b.nombre));
    }

    function construirFilasEscuela(pagina: Escuela[]): FilaEscuelaAdmin[] {
      return pagina.map((e) => {
        const st = Store.statsEscuela(e.id);
        return {
          id: e.id,
          nombre: e.nombre,
          cct: e.cct,
          ciudad: e.ciudad,
          modalidad: e.modalidad,
          niveles: e.niveles.join(' · '),
          director: e.director,
          telefono: e.telefono,
          activos: UI.fmtNum(st.activos),
          ocupacion: st.capacidadUso,
          plan: e.plan,
          estatus: e.estatus
        };
      });
    }

    function accionesEscuela(f: FilaEscuelaAdmin): string {
      const nombre = UI.esc(f.nombre);
      const etiqueta = f.estatus === 'Activa' ? 'Suspender' : 'Activar';
      return `<div class="d-flex justify-content-end gap-1"><a class="btn btn-outline-primary btn-sm" href="#/escuela/${f.id}/resumen">Abrir</a><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-edit="${f.id}" aria-label="Editar ${nombre}">${UI.icon('edit', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-toggle="${f.id}" aria-label="${etiqueta} ${nombre}">${UI.icon(f.estatus === 'Activa' ? 'x' : 'check', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm text-danger" data-del="${f.id}" aria-label="Eliminar ${nombre}">${UI.icon('trash', 15)}</button></div>`;
    }

    function renderTablaEscuelas(m: { filas: FilaEscuelaAdmin[]; page: number; pages: number; total: number }): string {
      return tpl('escuelas-tabla', {
        ...m,
        hayFilas: m.filas.length > 0,
        filas: m.filas.map((f) => ({
          ...f,
          badgeModalidad: UI.badge(f.modalidad, f.modalidad === 'Privada' ? 'blue' : 'gray'),
          badgePlan: UI.badge(f.plan, f.plan === 'Red' ? 'purple' : f.plan === 'Pro' ? 'blue' : 'gray'),
          estatusBadge: UI.estatusBadge(f.estatus),
          acciones: accionesEscuela(f)
        })),
        vacio: UI.empty({
          icon: 'school', title: 'Ninguna escuela coincide con los filtros',
          message: 'Prueba con otro estatus o limpia la búsqueda.',
          action: '<button type="button" class="btn btn-outline-primary btn-sm" id="esc-clear">Limpiar filtros</button>'
        }),
        paginador: UI.pager(m.page, m.pages, m.total)
      });
    }

    /** Listado de escuelas con filtros, acciones y exportación. Plantillas: escuelas.html, escuelas-tabla.html */
    export function escuelas(view: HTMLElement): void {
      const f = filters('escuelas', { q: '', estado: 'Todos', modalidad: 'Todas', plan: 'Todos', page: 1 });
      const PAGE_SIZE = 8;

      view.innerHTML = tpl('escuelas', {
        cabecera: UI.pageHead({
          eyebrow: 'Plataforma · Instituciones',
          title: 'Escuelas <strong>dadas de alta</strong>',
          helper: 'Activa, suspende o edita las escuelas de la red. Cada escuela conserva sus propios alumnos, docentes y finanzas.',
          actions: `<button type="button" class="btn btn-outline-primary" id="export-escuelas">${UI.icon('download', 16)}<span>Exportar CSV</span></button><a class="btn btn-primary" href="#/central/nueva">${UI.icon('plus', 16)}<span>Nueva escuela</span></a>`
        }),
        iconoBuscar: UI.icon('search', 16),
        q: f.q,
        estados: ['Todos', 'Activa', 'Pendiente', 'Suspendida'].map((x) => ({ valor: x, seleccionado: f.estado === x })),
        modalidades: ['Todas', 'Privada', 'Pública'].map((x) => ({ valor: x, seleccionado: f.modalidad === x })),
        planes: ['Todos', ...PLANES].map((x) => ({ valor: x, seleccionado: f.plan === x }))
      });

      function renderTable(): void {
        const all = filtrarEscuelas(f);
        const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
        if (f.page > pages) f.page = pages;
        const pagina = all.slice((f.page - 1) * PAGE_SIZE, (f.page - 1) * PAGE_SIZE + PAGE_SIZE);

        const target = view.querySelector('#esc-table') as HTMLElement;
        target.innerHTML = renderTablaEscuelas({ filas: construirFilasEscuela(pagina), page: f.page, pages, total: all.length });

        target.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p = Number(btn.dataset.page);
            if (p >= 1 && p <= pages) { f.page = p; renderTable(); }
          });
        });
        target.querySelectorAll<HTMLElement>('[data-edit]').forEach((b) => b.addEventListener('click', () => openSchoolEditor(b.dataset.edit as string)));
        target.querySelectorAll<HTMLElement>('[data-toggle]').forEach((b) => b.addEventListener('click', () => toggleSchool(b.dataset.toggle as string)));
        target.querySelectorAll<HTMLElement>('[data-del]').forEach((b) => b.addEventListener('click', () => deleteSchool(b.dataset.del as string)));
        const clear = target.querySelector('#esc-clear');
        if (clear) clear.addEventListener('click', () => {
          f.q = ''; f.estado = 'Todos'; f.modalidad = 'Todas'; f.plan = 'Todos'; f.page = 1;
          (view.querySelector('#esc-q') as HTMLInputElement).value = '';
          (view.querySelector('#esc-estado') as HTMLSelectElement).value = 'Todos';
          (view.querySelector('#esc-modalidad') as HTMLSelectElement).value = 'Todas';
          (view.querySelector('#esc-plan') as HTMLSelectElement).value = 'Todos';
          renderTable();
        });
      }

      (view.querySelector('#esc-q') as HTMLInputElement).addEventListener('input', (e) => { f.q = (e.target as HTMLInputElement).value; f.page = 1; renderTable(); });
      (view.querySelector('#esc-estado') as HTMLSelectElement).addEventListener('change', (e) => { f.estado = (e.target as HTMLSelectElement).value; f.page = 1; renderTable(); });
      (view.querySelector('#esc-modalidad') as HTMLSelectElement).addEventListener('change', (e) => { f.modalidad = (e.target as HTMLSelectElement).value; f.page = 1; renderTable(); });
      (view.querySelector('#esc-plan') as HTMLSelectElement).addEventListener('change', (e) => { f.plan = (e.target as HTMLSelectElement).value; f.page = 1; renderTable(); });

      view.querySelector('#export-escuelas')!.addEventListener('click', () => {
        const rows = filtrarEscuelas(f);
        UI.downloadCSV(`escuelas-${Store.cycle()}.csv`, [
          { label: 'Escuela', key: 'nombre' }, { label: 'CCT', key: 'cct' },
          { label: 'Modalidad', key: 'modalidad' }, { label: 'Niveles', value: (r: Escuela) => r.niveles.join(' | ') },
          { label: 'Ciudad', key: 'ciudad' }, { label: 'Estado', key: 'estado' },
          { label: 'Director', key: 'director' }, { label: 'Teléfono', key: 'telefono' },
          { label: 'Correo', key: 'email' }, { label: 'Plan', key: 'plan' },
          { label: 'Estatus', key: 'estatus' }, { label: 'Alumnos', value: (r: Escuela) => Store.statsEscuela(r.id).activos },
          { label: 'Capacidad', key: 'capacidad' }, { label: 'Alta', key: 'creadaEn' }
        ], rows);
        UI.toast(`Se exportaron ${rows.length} escuelas a CSV.`, 'success');
      });

      renderTable();
    }

    /** Alta interna de escuela con la guía de pasos. Plantillas: central-nueva.html */
    export function nueva(view: HTMLElement): void {
      view.innerHTML = tpl('central-nueva', {
        cabecera: UI.pageHead({
          eyebrow: 'Plataforma · Altas',
          title: 'Dar de alta una <strong>nueva escuela</strong>',
          helper: 'Registra los datos de la institución. La solicitud queda pendiente hasta validar la documentación y activar la cuenta.',
          actions: `<a class="btn btn-outline-secondary" href="#/central/escuelas">${UI.icon('arrow-left', 15)}<span>Volver a escuelas</span></a>`
        }),
        pasos: PASOS_ALTA.map((p) => ({ icono: UI.icon(p.icono, 14), titulo: p.titulo, texto: p.texto })),
        pendientes: REQUISITOS_ALTA.map((texto) => ({ icono: UI.icon('check', 15), texto }))
      });
      mountAlta(view.querySelector('#alta-card') as HTMLElement, {});
    }

    /** Alta pública o interna; monta el formulario en #alta-card. Plantillas: alta-publica.html, alta-form.html, alta-exito.html */
    export function alta(view: HTMLElement, opts: { public?: boolean }): void {
      if (opts.public) {
        const stats = Store.globalStats();
        view.innerHTML = tpl('alta-publica', {
          ciclo: Store.cycle(),
          beneficios: BENEFICIOS_ALTA.map((b) => ({ icono: UI.icon(b.icono, 17), texto: b.texto })),
          escuelas: UI.fmtNum(stats.escuelas),
          alumnos: UI.fmtNum(stats.alumnos)
        });
        document.title = `Alta de escuela · ${APP_NAME}`;
      } else {
        view.innerHTML = '<div id="alta-card"></div>';
      }
      mountAlta(view.querySelector('#alta-card') as HTMLElement, opts);
    }

    function schoolFields(): FieldOpt[] {
      return [
        { type: 'section', name: 'sec1', label: 'Identidad de la escuela' },
        { name: 'nombre', label: 'Nombre de la escuela', span: 4, required: true, minlength: 3, placeholder: 'Ej. Colegio Alfa Centenario', autocomplete: 'organization' },
        { name: 'cct', label: 'Clave CCT', span: 2, required: true, pattern: '[0-9A-Za-z]{10}', maxlength: 10, placeholder: '09PES0123X', help: '10 caracteres, sin guiones.' },
        { name: 'modalidad', label: 'Modalidad', span: 2, type: 'select', options: ['Privada', 'Pública'], required: true },
        { name: 'turno', label: 'Turno', span: 2, type: 'select', options: ['Matutino', 'Vespertino', 'Nocturno', 'Continuo'], required: true },
        { name: 'niveles', label: 'Niveles educativos', span: 6, type: 'checks', options: NIVELES, required: true, help: 'Selecciona todos los niveles que ofrece la escuela.' },
        { type: 'section', name: 'sec2', label: 'Contacto y dirección' },
        { name: 'direccion', label: 'Calle y número', span: 4, required: true, placeholder: 'Av. Universidad 1240, Col. Del Valle', autocomplete: 'street-address' },
        { name: 'ciudad', label: 'Ciudad', span: 2, required: true, autocomplete: 'address-level2' },
        { name: 'estado', label: 'Estado', span: 2, type: 'select', options: ESTADOS_MX, required: true },
        { name: 'cp', label: 'Código postal', span: 2, required: true, pattern: '[0-9]{5}', maxlength: 5, inputmode: 'numeric', autocomplete: 'postal-code' },
        { name: 'telefono', label: 'Teléfono', span: 2, required: true, type: 'tel', pattern: '[0-9+\\s\\-]{8,20}', placeholder: '55 5524 8810', autocomplete: 'tel' },
        { name: 'email', label: 'Correo institucional', span: 3, required: true, type: 'email', placeholder: 'contacto@escuela.mx', autocomplete: 'email' },
        { name: 'director', label: 'Nombre del director(a)', span: 3, required: true, autocomplete: 'name' },
        { type: 'section', name: 'sec3', label: 'Operación y plan' },
        { name: 'plan', label: 'Plan', span: 2, type: 'select', options: PLANES, required: true },
        { name: 'capacidad', label: 'Capacidad de alumnos', span: 2, type: 'number', min: 20, max: 5000, required: true, placeholder: '300' },
        { name: 'cuota', label: 'Colegiatura mensual (MXN)', span: 2, type: 'number', min: 0, step: 50, required: true, placeholder: '3500', help: 'Usa 0 si la escuela es pública.' },
        { name: 'ciclo', label: 'Ciclo escolar', span: 3, type: 'select', options: Store.state.config.ciclos, required: true },
        { name: 'acepta', label: 'Confirmo que los datos son correctos y acepto los términos del servicio y el aviso de privacidad de la plataforma.', span: 6, type: 'checkbox', required: true }
      ];
    }

    function mountAlta(card: HTMLElement, opts: { public?: boolean }): void {
      card.innerHTML = tpl('alta-form', {
        campos: UI.formGrid(schoolFields(), { modalidad: 'Privada', turno: 'Matutino', plan: 'Pro', capacidad: 300, cuota: 3500, ciclo: Store.cycle() }),
        publico: !!opts.public,
        iconoEscuela: UI.icon('school', 16)
      });

      const form = card.querySelector('#alta-form') as HTMLFormElement;
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const error = card.querySelector('#alta-error') as HTMLElement;
        error.classList.add('d-none');
        form.querySelectorAll('.is-invalid').forEach((n) => n.classList.remove('is-invalid'));
        const niveles = form.querySelectorAll<HTMLInputElement>('[name="niveles"]:checked');
        if (!form.checkValidity() || !niveles.length) {
          form.querySelectorAll(':invalid').forEach((n) => n.classList.add('is-invalid'));
          error.textContent = niveles.length ? 'Revisa los campos marcados: hay datos obligatorios o con formato inválido.' : 'Selecciona al menos un nivel educativo.';
          error.classList.remove('d-none');
          const first = form.querySelector<HTMLElement>(':invalid') || form.querySelector<HTMLElement>('[name="niveles"]');
          if (first) first.focus();
          return;
        }
        const data = UI.readForm(form);
        data.niveles = Array.prototype.map.call(niveles, (n: HTMLInputElement) => n.value) as Nivel[];
        const result = crearEscuela(data, opts);
        if (typeof result === 'string') {
          error.textContent = result;
          error.classList.remove('d-none');
          return;
        }
        showAltaSuccess(card, result, opts);
        UI.toast('Solicitud de alta registrada para ' + result.nombre + '.', 'success');
      });
    }

    function showAltaSuccess(card: HTMLElement, school: Escuela, opts: { public?: boolean }): void {
      const esPublic = !!opts.public;
      card.innerHTML = tpl('alta-exito', {
        iconoCheck: UI.icon('check-circle', 26),
        iconoCheckSm: UI.icon('check', 16),
        etiqueta: esPublic ? 'Solicitud recibida' : 'Escuela registrada',
        nombre: school.nombre,
        mensaje: esPublic
          ? 'Recibimos tu solicitud. El equipo de la plataforma validará la documentación y te contactará para activar la cuenta. Folio de seguimiento:'
          : 'La escuela quedó registrada con estatus Pendiente. Puedes activarla ahora o dejarla en revisión.',
        folio: school.id,
        cct: school.cct,
        modalidad: school.modalidad,
        niveles: school.niveles.join(' · '),
        plan: school.plan,
        director: school.director,
        telefono: school.telefono,
        esPublico: esPublic,
        urlPanel: `#/escuela/${school.id}/resumen`
      });

      if (esPublic) {
        const otra = card.querySelector('#alta-otra');
        if (otra) otra.addEventListener('click', () => mountAlta(card, opts));
      } else {
        const activar = card.querySelector('#alta-activar');
        if (activar) activar.addEventListener('click', () => {
          Store.update('escuelas', school.id, { estatus: 'Activa' });
          Store.log(school.id, 'plataforma', 'La escuela fue activada tras el alta.', 'Manuel Ortega');
          UI.toast('Escuela activada y lista para operar.', 'success');
          go('#/escuela/' + school.id + '/resumen');
          app.refresh();
        });
      }
    }

    /** Crea escuela + grupo y materias base + usuario Director. */
    export function crearEscuela(data: Record<string, any>, opts: { public?: boolean }): Escuela | string {
      const cct = String(data.cct || '').toUpperCase().trim();
      if (Store.escuelas().some((e) => e.cct.toUpperCase() === cct)) return 'Ya existe una escuela registrada con la CCT ' + cct + '.';
      const niveles = (data.niveles || []) as Nivel[];
      if (!niveles.length) return 'Selecciona al menos un nivel educativo.';
      const nombre = String(data.nombre).trim();
      const id = 'ESC-' + pad(Store.nextNum('escuelas'));
      const prefix = nombre.replace(/[^\wÁÉÍÓÚÜÑáéíóúüñ ]/g, '').split(/\s+/).filter(Boolean)
        .map((w) => w.charAt(0)).join('').slice(0, 3).toUpperCase() || 'ESC';
      const school: Escuela = {
        id, nombre, cct, modalidad: data.modalidad, niveles, turno: data.turno,
        direccion: data.direccion, ciudad: data.ciudad, estado: data.estado, cp: data.cp,
        telefono: data.telefono, email: data.email, director: data.director, plan: data.plan,
        estatus: 'Pendiente', capacidad: Number(data.capacidad), cuota: Number(data.cuota),
        ciclo: data.ciclo || Store.cycle(), creadaEn: UI.hoyISO(),
        asistenciaSerie: [0, 0, 0, 0, 0, 0, 0, 0],
        notas: 'Solicitud de alta registrada desde el formulario. Pendiente de validación documental.',
        prefijo: prefix
      };
      Store.state.escuelas.push(school);

      niveles.forEach((nivel, idx) => {
        const group: Grupo = {
          id: 'GRP-' + pad(Store.nextNum('grupos'), 3), escuelaId: id,
          nombre: '1° ' + nivel + ' A', nivel, grado: '1°', ciclo: school.ciclo,
          turno: school.turno, aula: 'A-0' + (idx + 1), capacidad: 30,
          titularId: null, createdAt: school.creadaEn
        };
        Store.state.grupos.push(group);
        (MATERIAS_POR_NIVEL[nivel] || []).forEach((tpl) => {
          Store.state.materias.push({
            id: 'MAT-' + pad(Store.nextNum('materias'), 3), escuelaId: id, clave: tpl.clave,
            nombre: tpl.nombre, area: tpl.area, nivel, horas: tpl.horas,
            profesorId: null, createdAt: school.creadaEn
          });
        });
      });

      const domain = String(data.email).split('@')[1] || 'escuela.ejemplo.mx';
      Store.state.usuarios.push({
        id: 'USR-' + pad(Store.nextNum('usuarios'), 3), escuelaId: id, nombre: data.director,
        email: 'direccion@' + domain, rol: 'Director', estatus: 'Activo', ultimoAcceso: '',
        creadoEn: school.creadaEn
      });

      Store.save();
      Store.log(null, 'alta', 'Nueva solicitud de alta: ' + nombre + ' (' + cct + ').', opts.public ? 'Formulario público' : 'Manuel Ortega');
      return school;
    }

    function openSchoolEditor(id: string): void {
      const school = Store.escuela(id);
      if (!school) return;
      UI.formModal({
        title: 'Editar escuela',
        subtitle: school.cct + ' · ' + school.ciudad,
        fields: [
          { type: 'section', name: 's1', label: 'Identidad y contacto' },
          { name: 'nombre', label: 'Nombre de la escuela', span: 4, required: true },
          { name: 'cct', label: 'CCT', span: 2, required: true, disabled: true, help: 'La CCT no se modifica.' },
          { name: 'director', label: 'Director(a)', span: 3, required: true },
          { name: 'telefono', label: 'Teléfono', span: 3, required: true, type: 'tel' },
          { name: 'email', label: 'Correo institucional', span: 3, required: true, type: 'email' },
          { name: 'ciudad', label: 'Ciudad', span: 3, required: true },
          { type: 'section', name: 's2', label: 'Operación' },
          { name: 'plan', label: 'Plan', span: 2, type: 'select', options: PLANES, required: true },
          { name: 'capacidad', label: 'Capacidad de alumnos', span: 2, type: 'number', min: 20, max: 5000, required: true },
          { name: 'cuota', label: 'Colegiatura mensual (MXN)', span: 2, type: 'number', min: 0, step: 50, required: true },
          { name: 'estatus', label: 'Estatus', span: 3, type: 'select', options: ['Activa', 'Pendiente', 'Suspendida'], required: true },
          { name: 'notas', label: 'Notas internas', span: 6, type: 'textarea', rows: 2 }
        ],
        values: school,
        submitLabel: 'Guardar cambios',
        onSubmit: (data) => {
          Store.update('escuelas', id, {
            nombre: data.nombre, director: data.director, telefono: data.telefono,
            email: data.email, ciudad: data.ciudad, plan: data.plan,
            capacidad: data.capacidad, cuota: data.cuota, estatus: data.estatus, notas: data.notas
          });
          Store.log(id, 'plataforma', 'Se actualizaron los datos de ' + data.nombre + '.', 'Manuel Ortega');
          UI.toast('Escuela actualizada.', 'success');
          app.refresh();
        }
      });
    }

    function toggleSchool(id: string): void {
      const school = Store.escuela(id);
      if (!school) return;
      if (school.estatus === 'Activa') {
        UI.confirm({
          title: 'Suspender escuela',
          message: 'La escuela ' + school.nombre + ' dejará de tener acceso operativo. Los datos se conservan y puedes reactivarla después.',
          confirmLabel: 'Suspender', tone: 'danger'
        }).then((ok) => {
          if (!ok) return;
          Store.update('escuelas', id, { estatus: 'Suspendida' });
          Store.log(id, 'plataforma', 'La escuela fue suspendida por el operador de la plataforma.', 'Manuel Ortega');
          UI.toast('Escuela suspendida.', 'warning');
          app.refresh();
        });
      } else {
        UI.confirm({
          title: 'Activar escuela',
          message: 'Se activará ' + school.nombre + ' y sus usuarios podrán operar el panel escolar.',
          confirmLabel: 'Activar',
          note: school.estatus === 'Pendiente' ? 'Verifica que la documentación y el pago de activación estén validados.' : ''
        }).then((ok) => {
          if (!ok) return;
          Store.update('escuelas', id, { estatus: 'Activa' });
          Store.log(id, 'plataforma', 'La escuela fue activada en la plataforma.', 'Manuel Ortega');
          UI.toast('Escuela activada.', 'success');
          app.refresh();
        });
      }
    }

    function deleteSchool(id: string): void {
      const school = Store.escuela(id);
      if (!school) return;
      UI.confirm({
        title: 'Eliminar escuela',
        message: 'Se eliminará ' + school.nombre + ' junto con sus alumnos, tutores, docentes, materias, grupos, calificaciones, pagos y comunicados.',
        confirmLabel: 'Eliminar definitivamente', tone: 'danger',
        note: 'Esta acción no se puede deshacer. Para conservar los datos, usa mejor la opción Suspender.'
      }).then((ok) => {
        if (!ok) return;
        const collections: CollectionName[] = ['alumnos', 'tutores', 'profesores', 'materias', 'grupos', 'inscripciones', 'pagos', 'asistencia', 'calificaciones', 'comunicados', 'usuarios'];
        collections.forEach((key) => {
          const list = Store.state[key] as { escuelaId: string | null }[];
          (Store.state as any)[key] = list.filter((x) => x.escuelaId !== id);
        });
        Store.state.escuelas = Store.state.escuelas.filter((e) => e.id !== id);
        Store.save();
        Store.log(null, 'plataforma', 'Se eliminó la escuela ' + school.nombre + ' y todos sus registros.', 'Manuel Ortega');
        UI.toast('Escuela eliminada.', 'success');
        go('#/central/escuelas');
        app.refresh();
      });
    }

    interface FilaActividad {
      fecha: string;
      escuela: string;
      tipo: string;
      texto: string;
      actor: string;
    }

    const ETIQUETAS_TIPO: Record<string, string> = {
      Todos: 'Todos los tipos', alta: 'Alta', alumno: 'Alumno', profesor: 'Profesor',
      asistencia: 'Asistencia', calificacion: 'Calificación', pago: 'Pago',
      comunicado: 'Comunicado', plataforma: 'Plataforma'
    };

    const TONO_TIPO: Record<string, string> = { alta: 'blue', pago: 'green' };

    function filtrarActividad(f: Record<string, any>): Actividad[] {
      return Store.state.actividad.filter((a) => {
        if (f.escuela !== 'Todas' && a.escuelaId !== f.escuela) return false;
        if (f.tipo !== 'Todos' && a.tipo !== f.tipo) return false;
        return true;
      });
    }

    function renderTablaActividad(m: { filas: FilaActividad[]; page: number; pages: number; total: number }): string {
      return tpl('actividad-tabla', {
        ...m,
        hayFilas: m.filas.length > 0,
        filas: m.filas.map((r) => ({ ...r, badgeTipo: UI.badge(r.tipo, TONO_TIPO[r.tipo] || 'gray') })),
        vacio: UI.empty({ icon: 'activity', title: 'Sin eventos para estos filtros', message: 'Cambia la escuela o el tipo de evento para ver otros registros.' }),
        paginador: UI.pager(m.page, m.pages, m.total)
      });
    }

    /** Bitácora global con filtros por escuela y tipo. Plantillas: actividad.html, actividad-tabla.html */
    export function actividad(view: HTMLElement): void {
      const f = filters('actividad', { escuela: 'Todas', tipo: 'Todos', page: 1 });
      const PAGE_SIZE = 15;
      const tipos = ['Todos', 'alta', 'alumno', 'profesor', 'asistencia', 'calificacion', 'pago', 'comunicado', 'plataforma'];

      view.innerHTML = tpl('actividad', {
        cabecera: UI.pageHead({
          eyebrow: 'Plataforma · Bitácora',
          title: 'Actividad de la <strong>red escolar</strong>',
          helper: 'Registro cronológico de altas, pagos, comunicados y cambios administrativos de todas las escuelas.',
          actions: `<button type="button" class="btn btn-outline-primary" id="export-actividad">${UI.icon('download', 16)}<span>Exportar CSV</span></button>`
        }),
        escuelaTodas: f.escuela === 'Todas',
        escuelas: Store.escuelas().map((e) => ({ valor: e.id, etiqueta: e.nombre, seleccionado: f.escuela === e.id })),
        tipos: tipos.map((t) => ({ valor: t, etiqueta: ETIQUETAS_TIPO[t] || t, seleccionado: f.tipo === t }))
      });

      function renderTable(): void {
        const all = filtrarActividad(f);
        const pages = Math.max(1, Math.ceil(all.length / PAGE_SIZE));
        if (f.page > pages) f.page = pages;
        const pagina = all.slice((f.page - 1) * PAGE_SIZE, (f.page - 1) * PAGE_SIZE + PAGE_SIZE);

        const filas: FilaActividad[] = pagina.map((a) => {
          const school = a.escuelaId ? Store.escuela(a.escuelaId) : null;
          return {
            fecha: UI.fmtDateTime(a.fecha),
            escuela: school ? school.nombre : '',
            tipo: a.tipo,
            texto: a.texto,
            actor: a.actor
          };
        });

        const target = view.querySelector('#act-table') as HTMLElement;
        target.innerHTML = renderTablaActividad({ filas, page: f.page, pages, total: all.length });
        target.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const p = Number(btn.dataset.page);
            if (p >= 1 && p <= pages) { f.page = p; renderTable(); }
          });
        });
      }

      (view.querySelector('#act-escuela') as HTMLSelectElement).addEventListener('change', (e) => { f.escuela = (e.target as HTMLSelectElement).value; f.page = 1; renderTable(); });
      (view.querySelector('#act-tipo') as HTMLSelectElement).addEventListener('change', (e) => { f.tipo = (e.target as HTMLSelectElement).value; f.page = 1; renderTable(); });
      view.querySelector('#export-actividad')!.addEventListener('click', () => {
        UI.downloadCSV(`actividad-${UI.hoyISO()}.csv`, [
          { label: 'Fecha', value: (r: Actividad) => UI.fmtDateTime(r.fecha) },
          { label: 'Escuela', value: (r: Actividad) => { const s = r.escuelaId ? Store.escuela(r.escuelaId) : null; return s ? s.nombre : 'Plataforma'; } },
          { label: 'Tipo', key: 'tipo' }, { label: 'Descripción', key: 'texto' }, { label: 'Actor', key: 'actor' }
        ], filtrarActividad(f));
        UI.toast('Bitácora exportada.', 'success');
      });
      renderTable();
    }
  }
}
