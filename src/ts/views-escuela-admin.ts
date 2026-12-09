/* Aula Control — operación académica y administración de la escuela.
 *
 * Mismo patrón modelo+plantilla que views-escuela.ts: los constructores no
 * generan HTML y los render reciben modelos tipados.
 * Las acciones sensibles se gatean con can(PERMISOS.*): asistencia, notas,
 * finanzas, comunicados, usuarios y configuración.
 */

namespace AC {
  function padId(n: number, w = 3): string {
    let s = String(n);
    while (s.length < w) s = '0' + s;
    return s;
  }

  function head(school: Escuela, opts: { title: string; helper?: string; actions?: string }): string {
    return UI.pageHead({
      eyebrow: school.nombre + ' · ' + school.cct + ' · Ciclo ' + Store.cycle(),
      title: opts.title, helper: opts.helper, actions: opts.actions
    });
  }

  function actorName(school: Escuela): string {
    if (ui.role === ROLES.SUPERADMIN) return 'Manuel Ortega';
    const byRole = Store.usuariosDe(school.id).filter((u) => u.rol === ui.role)[0];
    return byRole ? byRole.nombre : school.director;
  }

  function emptyGroups(school: Escuela): string {
    return UI.empty({
      icon: 'layers', title: 'Todavía no hay grupos',
      message: 'Crea un grupo para organizar a los alumnos y habilitar asistencia, calificaciones y horarios.',
      action: `<div class="d-flex gap-2"><a class="btn btn-outline-primary btn-sm" href="#/escuela/${school.id}/grupos">Ir a grupos</a>${can(PERMISOS.EDITAR_GRUPO) ? '<button type="button" class="btn btn-primary btn-sm" data-new-group>Crear grupo</button>' : ''}</div>`
    });
  }

  export namespace EscuelaViews {
    /* ----------------------------------------------------------- profesores */
    interface FilaProfesor {
      id: string;
      iniciales: string;
      nombre: string;
      email: string;
      especialidad: string;
      contrato: string;
      materias: number;
      claves: string;
      titulares: string;
      estatus: string;
    }

    function filtrarProfesores(school: Escuela, f: Record<string, any>): Profesor[] {
      const q = String(f.q).trim().toLowerCase();
      return Store.profesoresDe(school.id).filter((t) => {
        if (f.estatus !== 'Todos' && t.estatus !== f.estatus) return false;
        if (!q) return true;
        return `${t.nombre} ${t.email} ${t.especialidad}`.toLowerCase().indexOf(q) !== -1;
      }).sort((a, b) => a.nombre.localeCompare(b.nombre));
    }

    /** Fase 1: filas de la plantilla. Índices una sola vez, sin filter() por docente. */
    function construirFilasProfesores(school: Escuela, lista: Profesor[]): FilaProfesor[] {
      const subjects = Store.materiasDe(school.id);
      const groups = Store.gruposDe(school.id);

      const materiasPorProfesor = new Map<string, Materia[]>();
      for (let i = 0; i < subjects.length; i++) {
        const m = subjects[i];
        if (!m.profesorId) continue;
        const propias = materiasPorProfesor.get(m.profesorId) || [];
        propias.push(m);
        materiasPorProfesor.set(m.profesorId, propias);
      }

      const gruposPorTitular = new Map<string, Grupo[]>();
      for (let i = 0; i < groups.length; i++) {
        const g = groups[i];
        if (!g.titularId) continue;
        const propios = gruposPorTitular.get(g.titularId) || [];
        propios.push(g);
        gruposPorTitular.set(g.titularId, propios);
      }

      return lista.map((t) => {
        const propias = materiasPorProfesor.get(t.id) || [];
        const titulares = gruposPorTitular.get(t.id) || [];
        return {
          id: t.id,
          iniciales: UI.initials(t.nombre),
          nombre: t.nombre,
          email: t.email,
          especialidad: t.especialidad,
          contrato: t.contrato,
          materias: propias.length,
          claves: propias.length ? propias.slice(0, 2).map((m) => m.clave).join(', ') : 'Sin materias',
          titulares: titulares.length ? titulares.map((g) => UI.esc(g.nombre)).join(', ') : '—',
          estatus: t.estatus
        };
      });
    }

    function renderTablaProfesores(filas: FilaProfesor[], puedeEditar: boolean): string {
      return tpl('profesores-tabla', {
        hayFilas: filas.length > 0,
        filas: filas.map((p) => ({
          ...p,
          estatusBadge: UI.estatusBadge(p.estatus),
          acciones: puedeEditar
            ? `<div class="d-flex gap-1 justify-content-end"><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-edit-pro="${p.id}" aria-label="Editar ${UI.esc(p.nombre)}">${UI.icon('edit', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-toggle-pro="${p.id}" aria-label="${p.estatus === 'Activo' ? 'Dar de baja' : 'Reactivar'}">${UI.icon(p.estatus === 'Activo' ? 'x' : 'check', 15)}</button></div>`
            : ''
        })),
        vacio: UI.empty({ icon: 'cap', title: 'Ningún profesor coincide con la búsqueda', message: 'Ajusta el filtro o registra un nuevo docente.' })
      });
    }

    /** Plantilla docente con carga de materias y grupos titulares. Plantillas: profesores.html, profesores-tabla.html */
    export function profesores(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const f = filters('profesores', { q: '', estatus: 'Todos' });
      const canEdit = can(PERMISOS.EDITAR_PROFESOR);
      const teachers = Store.profesoresDe(school.id);
      const subjects = Store.materiasDe(school.id);
      const groups = Store.gruposDe(school.id);
      const sinDocente = subjects.filter((m) => !m.profesorId).length;

      view.innerHTML = tpl('profesores', {
        cabecera: head(school, {
          title: 'Plantilla <strong>docente</strong>',
          helper: 'Administra profesores, su especialidad, carga de materias y grupos a su cargo.',
          actions: `<button type="button" class="btn btn-outline-primary" id="pro-export">${UI.icon('download', 16)}<span>Exportar CSV</span></button>${canEdit ? `<button type="button" class="btn btn-primary" id="pro-new">${UI.icon('user-plus', 16)}<span>Nuevo profesor</span></button>` : ''}`
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Profesores', value: teachers.length, sub: 'en la plantilla', delta: `${teachers.filter((t) => t.estatus === 'Activo').length} activos` }),
          UI.kpi({ label: 'Tiempo completo', value: teachers.filter((t) => t.contrato === 'Tiempo completo').length, sub: 'contrato base', delta: `de ${teachers.length}` }),
          UI.kpi({ label: 'Materias asignadas', value: subjects.length - sinDocente, sub: `de ${subjects.length} materias`, delta: sinDocente ? `${sinDocente} sin docente` : 'Todas cubiertas', deltaClass: sinDocente ? 'delta-warn' : 'delta-pos' }),
          UI.kpi({ label: 'Grupos con titular', value: groups.filter((g) => g.titularId).length, sub: `de ${groups.length} grupos`, delta: `Ciclo ${Store.cycle()}` })
        ],
        iconoBuscar: UI.icon('search', 16),
        q: f.q,
        estatuses: ['Todos', 'Activo', 'Inactivo'].map((x) => ({ valor: x, seleccionado: f.estatus === x }))
      });

      function renderTable(): void {
        const target = view.querySelector('#pro-table') as HTMLElement;
        target.innerHTML = renderTablaProfesores(construirFilasProfesores(school, filtrarProfesores(school, f)), canEdit);
        target.querySelectorAll<HTMLElement>('[data-edit-pro]').forEach((b) => b.addEventListener('click', () => profesorForm(school, b.dataset.editPro as string)));
        target.querySelectorAll<HTMLElement>('[data-toggle-pro]').forEach((b) => b.addEventListener('click', () => toggleProfesor(school, b.dataset.togglePro as string)));
      }

      (view.querySelector('#pro-q') as HTMLInputElement).addEventListener('input', (e) => { f.q = (e.target as HTMLInputElement).value; renderTable(); });
      (view.querySelector('#pro-estatus') as HTMLSelectElement).addEventListener('change', (e) => { f.estatus = (e.target as HTMLSelectElement).value; renderTable(); });
      view.querySelector('#pro-export')!.addEventListener('click', () => {
        UI.downloadCSV(`profesores-${school.cct}.csv`, [
          { label: 'Nombre', key: 'nombre' }, { label: 'Correo', key: 'email' }, { label: 'Teléfono', key: 'telefono' },
          { label: 'Especialidad', key: 'especialidad' }, { label: 'Contrato', key: 'contrato' },
          { label: 'Estatus', key: 'estatus' }, { label: 'Ingreso', key: 'fechaIngreso' }, { label: 'Cédula', key: 'cedula' }
        ], filtrarProfesores(school, f));
        UI.toast('Plantilla docente exportada.', 'success');
      });
      const newBtn = view.querySelector('#pro-new');
      if (newBtn) newBtn.addEventListener('click', () => profesorForm(school, null));
      renderTable();
    }

    function profesorForm(school: Escuela, id: string | null): void {
      const t = id ? Store.profesor(id) : null;
      const fields: FieldOpt[] = [
        { name: 'nombre', label: 'Nombre completo', span: 4, required: true },
        { name: 'especialidad', label: 'Especialidad', span: 2, required: true, placeholder: 'Matemáticas, Inglés…' },
        { name: 'email', label: 'Correo', span: 3, type: 'email', required: true },
        { name: 'telefono', label: 'Teléfono', span: 3, type: 'tel', required: true },
        { name: 'contrato', label: 'Tipo de contrato', span: 2, type: 'select', options: ['Tiempo completo', 'Medio tiempo', 'Por horas'], required: true },
        { name: 'estatus', label: 'Estatus', span: 2, type: 'select', options: ['Activo', 'Inactivo'], required: true },
        { name: 'fechaIngreso', label: 'Fecha de ingreso', span: 2, type: 'date', required: true, max: UI.hoyISO() },
        { name: 'cedula', label: 'Cédula profesional', span: 3, placeholder: 'CED-000000' }
      ];
      UI.formModal({
        title: t ? 'Editar profesor' : 'Registrar profesor', subtitle: school.nombre, fields,
        values: t || { contrato: 'Tiempo completo', estatus: 'Activo', fechaIngreso: UI.hoyISO() },
        submitLabel: t ? 'Guardar cambios' : 'Registrar profesor',
        onSubmit: (data) => {
          if (t) {
            Store.update('profesores', id as string, data);
            Store.log(school.id, 'profesor', 'Se actualizó el perfil de ' + data.nombre + '.', actorName(school));
            UI.toast('Profesor actualizado.', 'success');
          } else {
            Store.state.profesores.push({
              id: 'PRO-' + padId(Store.nextNum('profesores')), escuelaId: school.id, nombre: data.nombre,
              email: data.email, telefono: data.telefono, especialidad: data.especialidad,
              contrato: data.contrato, estatus: data.estatus, fechaIngreso: data.fechaIngreso,
              cedula: data.cedula || '', createdAt: UI.hoyISO()
            });
            Store.save();
            Store.log(school.id, 'profesor', 'Alta de profesor: ' + data.nombre + '.', actorName(school));
            UI.toast('Profesor registrado.', 'success');
          }
          app.refresh();
        }
      });
    }

    function toggleProfesor(school: Escuela, id: string): void {
      const t = Store.profesor(id);
      if (!t) return;
      const target = t.estatus === 'Activo' ? 'Inactivo' : 'Activo';
      UI.confirm({
        title: target === 'Inactivo' ? 'Dar de baja al profesor' : 'Reactivar profesor',
        message: target === 'Inactivo'
          ? 'El profesor ' + t.nombre + ' pasará a Inactivo. Sus materias quedarán sin docente asignado hasta que reasignes.'
          : 'El profesor ' + t.nombre + ' volverá a estar disponible para asignación de materias.',
        confirmLabel: target === 'Inactivo' ? 'Dar de baja' : 'Reactivar',
        tone: target === 'Inactivo' ? 'danger' : ''
      }).then((ok) => {
        if (!ok) return;
        Store.update('profesores', id, { estatus: target });
        Store.log(school.id, 'profesor', (target === 'Inactivo' ? 'Baja' : 'Reactivación') + ' del profesor ' + t.nombre + '.', actorName(school));
        UI.toast('Profesor ' + (target === 'Inactivo' ? 'dado de baja' : 'reactivado') + '.', target === 'Inactivo' ? 'warning' : 'success');
        app.refresh();
      });
    }

    /* ------------------------------------------------------------- materias */
    interface FilaMateria {
      id: string;
      clave: string;
      nombre: string;
      nivel: string;
      horas: number;
      badgeArea: string;
      docente: string;
      acciones: string;
    }

    /* Tono de badge por área curricular; el resto cae en gris. */
    const TONO_AREA: Record<string, string> = { 'Matemáticas': 'blue', 'Ciencias': 'green', 'Idiomas': 'purple' };

    function filtrarMaterias(school: Escuela, f: Record<string, any>): Materia[] {
      const q = String(f.q).trim().toLowerCase();
      return Store.materiasDe(school.id).filter((m) => {
        if (f.nivel !== 'Todos' && m.nivel !== f.nivel) return false;
        if (!q) return true;
        return `${m.clave} ${m.nombre} ${m.area}`.toLowerCase().indexOf(q) !== -1;
      }).sort((a, b) => a.nivel.localeCompare(b.nivel) || a.clave.localeCompare(b.clave));
    }

    function renderTablaMaterias(lista: Materia[], puedeEditar: boolean): string {
      const docentes = new Map<string, string>();
      for (let i = 0; i < Store.state.profesores.length; i++) {
        const p = Store.state.profesores[i];
        docentes.set(p.id, p.nombre);
      }

      const filas: FilaMateria[] = lista.map((m) => ({
        id: m.id,
        clave: m.clave,
        nombre: m.nombre,
        nivel: m.nivel,
        horas: m.horas,
        badgeArea: UI.badge(m.area, TONO_AREA[m.area] || 'gray'),
        docente: m.profesorId ? (docentes.get(m.profesorId) || '—') : '—',
        acciones: puedeEditar
          ? `<div class="d-flex gap-1 justify-content-end"><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-edit-mat="${m.id}" aria-label="Editar ${UI.esc(m.nombre)}">${UI.icon('edit', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm text-danger" data-del-mat="${m.id}" aria-label="Eliminar ${UI.esc(m.nombre)}">${UI.icon('trash', 15)}</button></div>`
          : ''
      }));

      return tpl('materias-tabla', {
        hayFilas: filas.length > 0,
        filas,
        vacio: UI.empty({ icon: 'book', title: 'Sin materias para este filtro', message: 'Crea una materia o cambia el nivel seleccionado.' })
      });
    }

    /** Mapa curricular por nivel, área y docente. Plantillas: materias.html, materias-tabla.html */
    export function materias(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const f = filters('materias', { q: '', nivel: 'Todos' });
      const canEdit = can(PERMISOS.EDITAR_MATERIA);
      const subjects = Store.materiasDe(school.id);
      const byArea: Record<string, number> = {};
      for (let i = 0; i < subjects.length; i++) {
        const m = subjects[i];
        byArea[m.area] = (byArea[m.area] || 0) + Number(m.horas || 0);
      }
      const areaItems: BarItem[] = Object.keys(byArea).map((k) => ({ label: k, value: byArea[k] })).sort((a, b) => b.value - a.value);
      const sinDocente = subjects.filter((m) => !m.profesorId).length;

      view.innerHTML = tpl('materias', {
        cabecera: head(school, {
          title: 'Mapa <strong>curricular</strong>',
          helper: 'Materias por nivel, horas semanales y docente responsable. Los grupos heredan las materias de su nivel.',
          actions: `<button type="button" class="btn btn-outline-primary" id="mat-export">${UI.icon('download', 16)}<span>Exportar CSV</span></button>${canEdit ? `<button type="button" class="btn btn-primary" id="mat-new">${UI.icon('plus', 16)}<span>Nueva materia</span></button>` : ''}`
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Materias', value: subjects.length, sub: 'en el mapa curricular', delta: `${school.niveles.length} niveles` }),
          UI.kpi({ label: 'Horas semanales', value: subjects.reduce((a, m) => a + Number(m.horas || 0), 0), sub: 'carga total por grupo', delta: 'por nivel' }),
          UI.kpi({ label: 'Con docente', value: subjects.length - sinDocente, sub: `de ${subjects.length}`, delta: `${sinDocente} sin asignar`, deltaClass: sinDocente ? 'delta-warn' : 'delta-pos' }),
          UI.kpi({ label: 'Áreas', value: Object.keys(byArea).length, sub: 'campos formativos', delta: 'Currículo' })
        ],
        iconoBuscar: UI.icon('search', 16),
        q: f.q,
        nivelTodos: f.nivel === 'Todos',
        niveles: school.niveles.map((n) => ({ valor: n, seleccionado: f.nivel === n })),
        barras: Charts.bars(areaItems, { format: (v) => `${v} h` })
      });

      function renderTable(): void {
        const target = view.querySelector('#mat-table') as HTMLElement;
        target.innerHTML = renderTablaMaterias(filtrarMaterias(school, f), canEdit);
        target.querySelectorAll<HTMLElement>('[data-edit-mat]').forEach((b) => b.addEventListener('click', () => materiaForm(school, b.dataset.editMat as string)));
        target.querySelectorAll<HTMLElement>('[data-del-mat]').forEach((b) => b.addEventListener('click', () => deleteMateria(school, b.dataset.delMat as string)));
      }

      (view.querySelector('#mat-q') as HTMLInputElement).addEventListener('input', (e) => { f.q = (e.target as HTMLInputElement).value; renderTable(); });
      (view.querySelector('#mat-nivel') as HTMLSelectElement).addEventListener('change', (e) => { f.nivel = (e.target as HTMLSelectElement).value; renderTable(); });
      view.querySelector('#mat-export')!.addEventListener('click', () => {
        UI.downloadCSV(`materias-${school.cct}.csv`, [
          { label: 'Clave', key: 'clave' }, { label: 'Materia', key: 'nombre' }, { label: 'Área', key: 'area' },
          { label: 'Nivel', key: 'nivel' }, { label: 'Horas/semana', key: 'horas' },
          { label: 'Docente', value: (m: Materia) => Store.profesorNombre(m.profesorId) }
        ], filtrarMaterias(school, f));
        UI.toast('Mapa curricular exportado.', 'success');
      });
      const newBtn = view.querySelector('#mat-new');
      if (newBtn) newBtn.addEventListener('click', () => materiaForm(school, null));
      renderTable();
    }

    function materiaForm(school: Escuela, id: string | null): void {
      const m = id ? Store.materia(id) : null;
      const teachers = Store.profesoresDe(school.id).filter((t) => t.estatus === 'Activo');
      const fields: FieldOpt[] = [
        { name: 'clave', label: 'Clave', span: 2, required: true, placeholder: 'PRI-MAT', maxlength: 12 },
        { name: 'nombre', label: 'Nombre de la materia', span: 4, required: true },
        { name: 'area', label: 'Área', span: 2, type: 'select', options: ['Matemáticas', 'Lenguaje', 'Ciencias', 'Humanidades', 'Idiomas', 'Arte', 'Deportes'], required: true },
        { name: 'nivel', label: 'Nivel', span: 2, type: 'select', options: school.niveles, required: true },
        { name: 'horas', label: 'Horas por semana', span: 2, type: 'number', min: 1, max: 12, required: true },
        { name: 'profesorId', label: 'Docente responsable', span: 6, type: 'select', options: [{ value: '', label: 'Sin asignar' }, ...teachers.map((t) => ({ value: t.id, label: t.nombre }))] }
      ];
      UI.formModal({
        title: m ? 'Editar materia' : 'Nueva materia', subtitle: school.nombre, fields,
        values: m || { nivel: school.niveles[0], horas: 4, area: 'Matemáticas' },
        submitLabel: m ? 'Guardar cambios' : 'Crear materia',
        onSubmit: (data) => {
          const payload = { clave: String(data.clave).toUpperCase(), nombre: data.nombre, area: data.area, nivel: data.nivel, horas: Number(data.horas), profesorId: data.profesorId || null };
          if (m) {
            Store.update('materias', id as string, payload);
            Store.log(school.id, 'profesor', 'Se actualizó la materia ' + payload.nombre + '.', actorName(school));
            UI.toast('Materia actualizada.', 'success');
          } else {
            Store.state.materias.push({ id: 'MAT-' + padId(Store.nextNum('materias')), escuelaId: school.id, createdAt: UI.hoyISO(), ...(payload as Omit<Materia, 'id' | 'escuelaId' | 'createdAt'>) });
            Store.save();
            Store.log(school.id, 'profesor', 'Alta de materia: ' + payload.nombre + '.', actorName(school));
            UI.toast('Materia creada.', 'success');
          }
          app.refresh();
        }
      });
    }

    function deleteMateria(school: Escuela, id: string): void {
      const m = Store.materia(id);
      if (!m) return;
      const grades = Store.state.calificaciones.filter((c) => c.materiaId === id).length;
      UI.confirm({
        title: 'Eliminar materia',
        message: 'Se eliminará ' + m.nombre + (grades ? ' y ' + grades + ' calificaciones asociadas.' : '.'),
        confirmLabel: 'Eliminar', tone: 'danger', note: 'Esta acción no se puede deshacer.'
      }).then((ok) => {
        if (!ok) return;
        Store.state.calificaciones = Store.state.calificaciones.filter((c) => c.materiaId !== id);
        Store.state.materias = Store.state.materias.filter((x) => x.id !== id);
        Store.save();
        Store.log(school.id, 'profesor', 'Se eliminó la materia ' + m.nombre + '.', actorName(school));
        UI.toast('Materia eliminada.', 'success');
        app.refresh();
      });
    }

    /* --------------------------------------------------------------- grupos */
    interface TarjetaGrupo {
      id: string;
      escuelaId: string;
      nombre: string;
      nivel: string;
      turno: string;
      titular: string;
      aula: string;
      alumnos: number;
      capacidad: number;
      ciclo: string;
      ocupacion: number;
      ancho: number;
      tono: string;
    }

    /** Fase 1: tarjetas de grupo. Conteo de alumnos en una sola pasada. */
    function construirTarjetasGrupo(school: Escuela): TarjetaGrupo[] {
      const groups = Store.gruposDe(school.id);
      const alumnos = Store.alumnosDe(school.id);

      const porGrupo = new Map<string, number>();
      for (let i = 0; i < alumnos.length; i++) {
        const a = alumnos[i];
        porGrupo.set(a.grupoId, (porGrupo.get(a.grupoId) || 0) + 1);
      }

      return groups.map((g) => {
        const inscritos = porGrupo.get(g.id) || 0;
        const occ = g.capacidad ? Math.round((inscritos / g.capacidad) * 100) : 0;
        return {
          id: g.id,
          escuelaId: school.id,
          nombre: g.nombre,
          nivel: g.nivel,
          turno: g.turno,
          titular: Store.profesorNombre(g.titularId),
          aula: g.aula,
          alumnos: inscritos,
          capacidad: g.capacidad,
          ciclo: g.ciclo,
          ocupacion: occ,
          ancho: Math.min(100, occ),
          tono: occ > 95 ? 'is-err' : occ > 80 ? 'is-warn' : ''
        };
      });
    }

    function renderGrupos(school: Escuela, tarjetas: TarjetaGrupo[], puedeEditar: boolean): string {
      const totalStudents = tarjetas.reduce((a, g) => a + g.alumnos, 0);
      const totalCapacity = tarjetas.reduce((a, g) => a + Number(g.capacidad || 0), 0);
      const avgOccupancy = totalCapacity ? Math.round((totalStudents / totalCapacity) * 100) : 0;
      const conTitular = tarjetas.filter((g) => g.titular && g.titular !== 'Sin asignar');

      return tpl('grupos', {
        cabecera: head(school, {
          title: 'Grupos y <strong>organización escolar</strong>',
          helper: 'Cada grupo pertenece a un nivel, tiene un aula, un docente titular y una capacidad máxima.',
          actions: puedeEditar ? `<button type="button" class="btn btn-primary" id="grp-new">${UI.icon('plus', 16)}<span>Nuevo grupo</span></button>` : ''
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Grupos', value: tarjetas.length, sub: `en el ciclo ${Store.cycle()}`, delta: `${school.niveles.length} niveles` }),
          UI.kpi({ label: 'Alumnos asignados', value: UI.fmtNum(totalStudents), sub: `de ${UI.fmtNum(totalCapacity)} lugares`, delta: `${avgOccupancy}% ocupación` }),
          UI.kpi({ label: 'Con titular', value: conTitular.length, sub: 'docente responsable', delta: `${tarjetas.length - conTitular.length} sin titular`, deltaClass: tarjetas.length - conTitular.length ? 'delta-warn' : 'delta-pos' }),
          UI.kpi({ label: 'Promedio por grupo', value: tarjetas.length ? Math.round(totalStudents / tarjetas.length) : 0, sub: 'alumnos por grupo', delta: 'Meta 25' })
        ],
        hayGrupos: tarjetas.length > 0,
        grupos: tarjetas.map((g) => ({
          ...g,
          acciones: puedeEditar
            ? `<div class="d-flex gap-1"><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-edit-group="${g.id}" aria-label="Editar ${UI.esc(g.nombre)}">${UI.icon('edit', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm text-danger" data-del-group="${g.id}" aria-label="Eliminar ${UI.esc(g.nombre)}">${UI.icon('trash', 15)}</button></div>`
            : ''
        })),
        vacio: emptyGroups(school)
      });
    }

    /** Tarjetas de grupo con ocupación y accesos. Plantillas: grupos.html */
    export function grupos(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const canEdit = can(PERMISOS.EDITAR_GRUPO);
      view.innerHTML = renderGrupos(school, construirTarjetasGrupo(school), canEdit);

      if (canEdit) {
        const newBtn = view.querySelector('#grp-new');
        if (newBtn) newBtn.addEventListener('click', () => grupoForm(school, null));
        view.querySelectorAll<HTMLElement>('[data-edit-group]').forEach((b) => b.addEventListener('click', () => grupoForm(school, b.dataset.editGroup as string)));
        view.querySelectorAll<HTMLElement>('[data-del-group]').forEach((b) => b.addEventListener('click', () => deleteGroup(school, b.dataset.delGroup as string)));
      }
      view.querySelectorAll<HTMLAnchorElement>('[data-group-link]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const f = filters('alumnos', { q: '', nivel: 'Todos', grupo: 'Todos', estatus: 'Todos', page: 1 });
        f.grupo = a.dataset.groupLink; f.nivel = 'Todos'; f.page = 1;
        go(`#/escuela/${school.id}/alumnos`);
      }));
      view.querySelectorAll<HTMLAnchorElement>('[data-group-grades]').forEach((a) => a.addEventListener('click', (e) => {
        e.preventDefault();
        const f = filters('calificaciones', { grupoId: '', materiaId: '', periodo: '2' });
        f.grupoId = a.dataset.groupGrades; f.materiaId = '';
        go(`#/escuela/${school.id}/calificaciones`);
      }));
    }

    function grupoForm(school: Escuela, id: string | null): void {
      const g = id ? Store.grupo(id) : null;
      const teachers = Store.profesoresDe(school.id).filter((t) => t.estatus === 'Activo');
      const fields: FieldOpt[] = [
        { name: 'nombre', label: 'Nombre del grupo', span: 4, required: true, placeholder: '1° Primaria A' },
        { name: 'grado', label: 'Grado', span: 2, type: 'select', options: ['1°', '2°', '3°', '4°', '5°', '6°'], required: true },
        { name: 'nivel', label: 'Nivel', span: 2, type: 'select', options: school.niveles, required: true },
        { name: 'turno', label: 'Turno', span: 2, type: 'select', options: ['Matutino', 'Vespertino', 'Nocturno', 'Continuo'], required: true },
        { name: 'aula', label: 'Aula', span: 2, required: true, placeholder: 'A-01' },
        { name: 'capacidad', label: 'Capacidad', span: 2, type: 'number', min: 1, max: 60, required: true },
        { name: 'titularId', label: 'Docente titular', span: 6, type: 'select', options: [{ value: '', label: 'Sin asignar' }, ...teachers.map((t) => ({ value: t.id, label: t.nombre }))] }
      ];
      UI.formModal({
        title: g ? 'Editar grupo' : 'Nuevo grupo', subtitle: school.nombre, fields,
        values: g || { nivel: school.niveles[0], grado: '1°', turno: school.turno, capacidad: 30 },
        submitLabel: g ? 'Guardar cambios' : 'Crear grupo',
        onSubmit: (data) => {
          const current = g ? Store.alumnosDeGrupo(id as string).length : 0;
          if (Number(data.capacidad) < current) return 'La capacidad no puede ser menor a los ' + current + ' alumnos ya inscritos.';
          const payload = { nombre: data.nombre, nivel: data.nivel, grado: data.grado, turno: data.turno, aula: data.aula, capacidad: Number(data.capacidad), titularId: data.titularId || null };
          if (g) {
            Store.update('grupos', id as string, payload);
            Store.log(school.id, 'alumno', 'Se actualizó el grupo ' + payload.nombre + '.', actorName(school));
            UI.toast('Grupo actualizado.', 'success');
          } else {
            Store.state.grupos.push({ id: 'GRP-' + padId(Store.nextNum('grupos')), escuelaId: school.id, ciclo: Store.cycle(), createdAt: UI.hoyISO(), ...(payload as Omit<Grupo, 'id' | 'escuelaId' | 'ciclo' | 'createdAt'>) });
            Store.save();
            Store.log(school.id, 'alumno', 'Alta del grupo ' + payload.nombre + '.', actorName(school));
            UI.toast('Grupo creado.', 'success');
          }
          app.refresh();
        }
      });
    }

    function deleteGroup(school: Escuela, id: string): void {
      const g = Store.grupo(id);
      if (!g) return;
      const students = Store.alumnosDeGrupo(id).length;
      if (students) { UI.toast('No puedes eliminar un grupo con ' + students + ' alumnos. Reasígnalos primero.', 'error'); return; }
      UI.confirm({ title: 'Eliminar grupo', message: 'Se eliminará el grupo ' + g.nombre + '. Sus materias no se modifican.', confirmLabel: 'Eliminar', tone: 'danger' }).then((ok) => {
        if (!ok) return;
        Store.state.grupos = Store.state.grupos.filter((x) => x.id !== id);
        Store.save();
        Store.log(school.id, 'alumno', 'Se eliminó el grupo ' + g.nombre + '.', actorName(school));
        UI.toast('Grupo eliminado.', 'success');
        app.refresh();
      });
    }

    /* ------------------------------------------------------------ asistencia */
    interface FilaAsistencia {
      id: string;
      nombre: string;
      matricula: string;
      estado: string;
    }

    /** Pase de lista por grupo y fecha. Plantillas: asistencia.html, asistencia-tabla.html */
    export function asistencia(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const groups = Store.gruposDe(school.id);
      const f = filters('asistencia', { grupoId: groups[0] ? groups[0].id : '', fecha: UI.hoyISO() });
      const selected = Store.grupo(f.grupoId);
      if (!selected || selected.escuelaId !== school.id) f.grupoId = groups[0] ? groups[0].id : '';

      if (!groups.length) {
        view.innerHTML = `<div class="ac-stack">${head(school, { title: 'Control de <strong>asistencia</strong>', helper: 'Pase de lista diario por grupo.' })}${emptyGroups(school)}</div>`;
        const b = view.querySelector('[data-new-group]');
        if (b) b.addEventListener('click', () => grupoForm(school, null));
        return;
      }

      const group = Store.grupo(f.grupoId) as Grupo;
      const students = Store.alumnosDeGrupo(group.id).filter((a) => a.estatus !== 'Egresado');
      const records = Store.asistenciaGrupoFecha(group.id, f.fecha);

      /* Estado guardado por alumno: evita recorrer los registros por fila. */
      const porAlumno = new Map<string, string>();
      for (let i = 0; i < records.length; i++) porAlumno.set(records[i].alumnoId, records[i].estado);

      const counts: Record<string, number> = { Presente: 0, Retardo: 0, Ausente: 0, Justificado: 0 };
      for (let i = 0; i < records.length; i++) {
        const estado = records[i].estado;
        if (counts[estado] !== undefined) counts[estado] += 1;
      }
      const totalRecords = records.length;
      const attended = counts.Presente + counts.Retardo;
      const pct = totalRecords ? Math.round((attended / totalRecords) * 1000) / 10 : 0;

      const filas: FilaAsistencia[] = students.map((a) => ({
        id: a.id,
        nombre: a.nombreCompleto,
        matricula: a.matricula,
        estado: porAlumno.get(a.id) || 'Presente'
      }));

      const lastDays: string[] = [];
      const d = new Date(`${f.fecha}T12:00:00`);
      while (lastDays.length < 5) {
        const dow = d.getDay();
        if (dow !== 0 && dow !== 6) lastDays.unshift(`${d.getFullYear()}-${padId(d.getMonth() + 1, 2)}-${padId(d.getDate(), 2)}`);
        d.setDate(d.getDate() - 1);
      }
      const weekItems: BarItem[] = lastDays.map((iso) => {
        const dayRows = Store.asistenciaGrupoFecha(group.id, iso);
        const present = dayRows.filter((r) => r.estado === 'Presente' || r.estado === 'Retardo').length;
        return { label: UI.fmtDateShort(iso), value: dayRows.length ? Math.round((present / dayRows.length) * 100) : 0 };
      });

      view.innerHTML = tpl('asistencia', {
        cabecera: head(school, {
          title: 'Pase de <strong>lista</strong>',
          helper: 'Registra la asistencia diaria del grupo. Cada alumno puede quedar como presente, retardo, ausente o justificado.',
          actions: `<button type="button" class="btn btn-primary" id="att-save">${UI.icon('save', 16)}<span>Guardar pase de lista</span></button>`
        }),
        grupos: groups.map((g) => ({ id: g.id, nombre: g.nombre, seleccionado: g.id === group.id })),
        fecha: f.fecha,
        hoy: UI.hoyISO(),
        resumenGrupo: `${group.nivel} · Aula ${group.aula} · Titular: ${Store.profesorNombre(group.titularId)}`,
        aviso: totalRecords
          ? UI.alert('Ya existe un pase de lista guardado para esta fecha. Puedes ajustarlo y volver a guardar.', 'success')
          : UI.alert('Aún no hay registros para esta fecha. Los alumnos aparecen como presentes por defecto; ajusta y guarda.', 'warn'),
        kpis: [
          UI.kpi({ key: true, label: 'Asistencia del día', value: `${pct}%`, sub: `${attended} de ${totalRecords} registros`, delta: totalRecords ? (pct >= 90 ? 'En rango' : 'Bajo meta') : 'Sin pase de lista', deltaClass: pct >= 90 ? 'delta-pos' : 'delta-warn' }),
          UI.kpi({ label: 'Presentes', value: counts.Presente, sub: 'sin incidencia', delta: 'Alumnos' }),
          UI.kpi({ label: 'Retardos', value: counts.Retardo, sub: 'llegada tarde', delta: 'Del día' }),
          UI.kpi({ label: 'Ausentes / justificados', value: counts.Ausente + counts.Justificado, sub: `${counts.Ausente} ausentes · ${counts.Justificado} justificados`, delta: counts.Ausente ? 'Revisar' : 'Sin faltas', deltaClass: counts.Ausente ? 'delta-warn' : 'delta-pos' })
        ],
        tabla: filas.length
          ? tpl('asistencia-tabla', {
            filas: filas.map((r) => ({
              ...r,
              presente: r.estado === 'Presente',
              retardo: r.estado === 'Retardo',
              ausente: r.estado === 'Ausente',
              justificado: r.estado === 'Justificado'
            }))
          })
          : UI.empty({ icon: 'users', title: 'El grupo no tiene alumnos', message: 'Asigna alumnos a este grupo para poder pasar lista.' }),
        semana: Charts.bars(weekItems, { max: 100, format: (v) => `${v}%` })
      });

      (view.querySelector('#att-group') as HTMLSelectElement).addEventListener('change', (e) => { f.grupoId = (e.target as HTMLSelectElement).value; app.refresh(); });
      (view.querySelector('#att-date') as HTMLInputElement).addEventListener('change', (e) => { f.fecha = (e.target as HTMLInputElement).value; app.refresh(); });
      view.querySelector('#att-save')!.addEventListener('click', () => {
        if (!students.length) { UI.toast('No hay alumnos en este grupo.', 'error'); return; }
        const newRecords = students.map((a) => {
          const checked = view.querySelector<HTMLInputElement>(`input[name="att-${a.id}"]:checked`);
          return { alumnoId: a.id, estado: (checked ? checked.value : 'Presente') as EstadoAsistencia };
        });
        Store.state.asistencia = Store.state.asistencia.filter((r) => !(r.grupoId === group.id && r.fecha === f.fecha));
        newRecords.forEach((r) => {
          Store.state.asistencia.push({
            id: `ASI-${padId(Store.nextNum('asistencia'), 5)}`, escuelaId: school.id, grupoId: group.id,
            alumnoId: r.alumnoId, fecha: f.fecha, estado: r.estado, registradoPor: group.titularId,
            registradoEn: new Date().toISOString()
          });
        });
        Store.save();
        const ausentes = newRecords.filter((r) => r.estado === 'Ausente').length;
        Store.log(school.id, 'asistencia', `Pase de lista de ${group.nombre} (${f.fecha}): ${newRecords.length} alumnos, ${ausentes} ausentes.`, actorName(school));
        UI.toast(`Pase de lista guardado: ${newRecords.length} alumnos, ${ausentes} ausentes.`, 'success');
        app.refresh();
      });
    }

    /* -------------------------------------------------------- calificaciones */
    interface FilaCalificacionCaptura {
      id: string;
      nombre: string;
      matricula: string;
      valor: string;
      estadoClase: string;
      estadoTexto: string;
    }

    /** Captura de notas por grupo, materia y periodo. Plantillas: calificaciones.html, calificaciones-tabla.html */
    export function calificaciones(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const groups = Store.gruposDe(school.id);
      const f = filters('calificaciones', { grupoId: groups[0] ? groups[0].id : '', materiaId: '', periodo: '2' });
      let group = Store.grupo(f.grupoId);
      if (!group || group.escuelaId !== school.id) { group = groups[0]; f.grupoId = group ? group.id : ''; }

      if (!group) {
        view.innerHTML = `<div class="ac-stack">${head(school, { title: 'Captura de <strong>calificaciones</strong>', helper: 'Registro de evaluaciones por materia y periodo.' })}${emptyGroups(school)}</div>`;
        const b = view.querySelector('[data-new-group]');
        if (b) b.addEventListener('click', () => grupoForm(school, null));
        return;
      }

      const subjects = Store.materiaDeGrupo(group.id);
      if (!subjects.some((s) => s.id === f.materiaId)) f.materiaId = subjects[0] ? subjects[0].id : '';
      const subject = f.materiaId ? Store.materia(f.materiaId) : null;
      const students = Store.alumnosDeGrupo(group.id).filter((a) => a.estatus !== 'Egresado');

      /* Notas ya guardadas del periodo, indexadas por alumno. */
      const existentes = new Map<string, number>();
      const guardadas = Store.state.calificaciones.filter((c) => c.materiaId === f.materiaId && c.ciclo === Store.cycle() && c.periodo === f.periodo);
      for (let i = 0; i < guardadas.length; i++) existentes.set(guardadas[i].alumnoId, Number(guardadas[i].valor));

      const filas: FilaCalificacionCaptura[] = students.map((a) => {
        const valor = existentes.get(a.id);
        const numero = valor === undefined ? null : valor;
        return {
          id: a.id,
          nombre: a.nombreCompleto,
          matricula: a.matricula,
          valor: numero === null ? '' : String(numero),
          estadoClase: numero === null ? 'gray' : numero < 6 ? 'red' : 'green',
          estadoTexto: numero === null ? 'Sin captura' : numero < 6 ? 'Reprobado' : 'Aprobado'
        };
      });

      const capturadas = filas.filter((x) => x.valor !== '');
      const valores = capturadas.map((x) => Number(x.valor));
      const promedio = valores.length ? Math.round((valores.reduce((a, v) => a + v, 0) / valores.length) * 10) / 10 : 0;
      const aprobados = valores.filter((v) => v >= 6).length;
      const reprobados = valores.filter((v) => v < 6).length;

      const buckets: BarItem[] = [
        { label: '0 – 5.9', value: valores.filter((v) => v < 6).length, tone: 'error' },
        { label: '6.0 – 6.9', value: valores.filter((v) => v >= 6 && v < 7).length, tone: 'warn' },
        { label: '7.0 – 7.9', value: valores.filter((v) => v >= 7 && v < 8).length },
        { label: '8.0 – 8.9', value: valores.filter((v) => v >= 8 && v < 9).length },
        { label: '9.0 – 10', value: valores.filter((v) => v >= 9).length }
      ];

      view.innerHTML = tpl('calificaciones', {
        cabecera: head(school, {
          title: 'Captura de <strong>calificaciones</strong>',
          helper: 'Registra las evaluaciones por grupo, materia y periodo. La escala es de 0 a 10 y se conserva en el expediente del alumno.',
          actions: `<button type="button" class="btn btn-primary" id="cal-save">${UI.icon('save', 16)}<span>Guardar calificaciones</span></button>`
        }),
        grupos: groups.map((g) => ({ id: g.id, nombre: g.nombre, seleccionado: g.id === group.id })),
        hayMaterias: subjects.length > 0,
        materias: subjects.map((s) => ({ id: s.id, nombre: s.nombre, seleccionado: s.id === f.materiaId })),
        periodos: [['1', '1er trimestre'], ['2', '2do trimestre'], ['3', '3er trimestre']].map((p) => ({ valor: p[0], etiqueta: p[1], seleccionado: f.periodo === p[0] })),
        resumenMateria: subject ? `${subject.clave} · ${Store.profesorNombre(subject.profesorId)}` : 'Sin materia',
        aviso: subjects.length ? '' : UI.alert(`Este grupo no tiene materias. Crea materias del nivel en el módulo <a href="#/escuela/${school.id}/materias">Materias</a>.`, 'warn'),
        kpis: [
          UI.kpi({ key: true, label: 'Promedio del grupo', value: promedio.toFixed(1), sub: `${capturadas.length} de ${students.length} capturadas`, delta: promedio >= 8 ? 'Buen nivel' : 'Seguimiento', deltaClass: promedio >= 8 ? 'delta-pos' : 'delta-warn' }),
          UI.kpi({ label: 'Aprobados', value: aprobados, sub: 'calificación ≥ 6.0', delta: capturadas.length ? `${Math.round((aprobados / capturadas.length) * 100)}%` : '—' }),
          UI.kpi({ label: 'Reprobados', value: reprobados, sub: 'calificación < 6.0', delta: reprobados ? 'Requiere tutoría' : 'Sin casos', deltaClass: reprobados ? 'delta-err' : 'delta-pos' }),
          UI.kpi({ label: 'Sin captura', value: students.length - capturadas.length, sub: 'alumnos pendientes', delta: `Periodo ${f.periodo}` })
        ],
        tabla: filas.length
          ? tpl('calificaciones-tabla', { filas })
          : UI.empty({ icon: 'users', title: 'El grupo no tiene alumnos', message: 'Asigna alumnos para capturar calificaciones.' }),
        barras: Charts.bars(buckets, { format: (v) => UI.fmtNum(v) })
      });

      (view.querySelector('#cal-group') as HTMLSelectElement).addEventListener('change', (e) => { f.grupoId = (e.target as HTMLSelectElement).value; f.materiaId = ''; app.refresh(); });
      (view.querySelector('#cal-subject') as HTMLSelectElement).addEventListener('change', (e) => { f.materiaId = (e.target as HTMLSelectElement).value; app.refresh(); });
      (view.querySelector('#cal-period') as HTMLSelectElement).addEventListener('change', (e) => { f.periodo = (e.target as HTMLSelectElement).value; app.refresh(); });

      view.querySelectorAll<HTMLInputElement>('.ac-grade').forEach((input) => {
        input.addEventListener('input', () => {
          const row = input.closest('tr');
          const status = row ? row.querySelector('.g-status') : null;
          const v = input.value === '' ? null : Number(input.value);
          input.classList.toggle('is-invalid', v !== null && (isNaN(v) || v < 0 || v > 10));
          if (!status) return;
          if (v === null || isNaN(v)) { status.className = 'badge ac-badge ac-badge--gray g-status'; status.textContent = 'Sin captura'; }
          else if (v < 6) { status.className = 'badge ac-badge ac-badge--red g-status'; status.textContent = 'Reprobado'; }
          else { status.className = 'badge ac-badge ac-badge--green g-status'; status.textContent = 'Aprobado'; }
        });
      });

      view.querySelector('#cal-save')!.addEventListener('click', () => {
        if (!f.materiaId) { UI.toast('Selecciona una materia.', 'error'); return; }
        const entries: { alumnoId: string; valor: number }[] = [];
        let invalid = false;
        view.querySelectorAll<HTMLInputElement>('.ac-grade').forEach((input) => {
          const raw = input.value.trim();
          if (raw === '') return;
          const v = Number(raw);
          if (isNaN(v) || v < 0 || v > 10) { invalid = true; input.classList.add('is-invalid'); return; }
          entries.push({ alumnoId: input.dataset.alumno as string, valor: Math.round(v * 10) / 10 });
        });
        if (invalid) { UI.toast('Hay calificaciones fuera del rango 0–10. Corrígelas antes de guardar.', 'error'); return; }
        Store.state.calificaciones = Store.state.calificaciones.filter((c) => !(c.materiaId === f.materiaId && c.ciclo === Store.cycle() && c.periodo === f.periodo));
        entries.forEach((e) => {
          Store.state.calificaciones.push({
            id: `CAL-${padId(Store.nextNum('calificaciones'), 5)}`, escuelaId: school.id, alumnoId: e.alumnoId,
            materiaId: f.materiaId, grupoId: group.id, ciclo: Store.cycle(), periodo: f.periodo,
            valor: e.valor, registradoPor: subject ? subject.profesorId : null, fecha: UI.hoyISO()
          });
        });
        Store.save();
        Store.log(school.id, 'calificacion', `Calificaciones guardadas: ${subject ? subject.nombre : 'materia'} · ${group.nombre} · periodo ${f.periodo}.`, actorName(school));
        UI.toast(`Calificaciones guardadas (${entries.length} alumnos).`, 'success');
        app.refresh();
      });
    }

    /* -------------------------------------------------------------- finanzas */
    /** Colegiaturas, inscripciones y registro de pagos. Plantillas: finanzas.html, finanzas-cargos.html, finanzas-inscripciones.html */
    export function finanzas(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const f = filters('finanzas', { tab: 'colegiaturas', q: '', estatus: 'Todos', page: 1 });
      const stats = Store.statsEscuela(school.id);
      const isPublic = Number(school.cuota) === 0;
      if (isPublic) f.tab = 'inscripciones';
      const inscripciones = Store.state.inscripciones.filter((i) => i.escuelaId === school.id && i.ciclo === Store.cycle());
      /* Opciones del filtro de cargos; el orden es el de la UI. */
      const ESTATUS = ['Todos', 'Pagado', 'Pendiente', 'Vencido'];

      view.innerHTML = tpl('finanzas', {
        cabecera: head(school, {
          title: 'Finanzas <strong>escolares</strong>',
          helper: isPublic ? 'Control de inscripciones y becas. Esta escuela pública no genera cobros de colegiatura.'
            : 'Colegiaturas, pagos, adeudos e inscripciones del ciclo, con registro de pagos y seguimiento de cartera.',
          actions: `<button type="button" class="btn btn-outline-primary" id="fin-export">${UI.icon('download', 16)}<span>Exportar CSV</span></button>`
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Cobrado en el ciclo', value: UI.fmtMoney(stats.cobrado), sub: isPublic ? 'sin colegiaturas' : 'pagos confirmados', delta: stats.tasaCobranza + '% de la emisión' }),
          UI.kpi({ label: 'Por cobrar', value: UI.fmtMoney(stats.pendiente + stats.vencido), sub: 'pendiente + vencido', delta: stats.vencido ? UI.fmtMoney(stats.vencido) + ' vencido' : 'Sin vencidos', deltaClass: stats.vencido ? 'delta-err' : 'delta-pos' }),
          UI.kpi({ label: 'Tasa de cobranza', value: stats.tasaCobranza + '%', sub: 'sobre lo emitido', delta: stats.tasaCobranza >= 85 ? 'Meta cumplida' : 'Bajo meta', deltaClass: stats.tasaCobranza >= 85 ? 'delta-pos' : 'delta-warn' }),
          UI.kpi({ label: 'Inscripciones', value: inscripciones.length, sub: 'ciclo ' + Store.cycle(), delta: inscripciones.filter((i) => i.estatus === 'Pendiente').length + ' pendientes' })
        ],
        tabColegiaturas: f.tab !== 'inscripciones',
        tabInscripciones: f.tab === 'inscripciones',
        iconoWallet: UI.icon('wallet', 15),
        iconoFile: UI.icon('file', 15)
      });

      function panelInscripciones(panel: HTMLElement): void {
        const q = String(f.q).trim().toLowerCase();
        const list = inscripciones.filter((i) => {
          if (!q) return true;
          const a = Store.alumno(i.alumnoId);
          return !!a && (a.nombreCompleto + ' ' + a.matricula).toLowerCase().indexOf(q) !== -1;
        });
        const filas = list.map((i) => ({ ...i, alumno: Store.alumno(i.alumnoId) || null, confirmada: i.estatus === 'Confirmada' }));
        panel.innerHTML = tpl('finanzas-inscripciones', {
          hayFilas: filas.length > 0,
          filas,
          vacio: UI.empty({ icon: 'file', title: 'Sin inscripciones para este ciclo', message: 'Las inscripciones se generan al inscribir alumnos.' })
        });
        panel.querySelectorAll<HTMLElement>('[data-confirm-ins]').forEach((b) => b.addEventListener('click', () => {
          const ins = Store.inscripcion(b.dataset.confirmIns as string);
          if (!ins) return;
          Store.update('inscripciones', ins.id, { estatus: 'Confirmada' });
          const a = Store.alumno(ins.alumnoId);
          Store.log(school.id, 'alumno', 'Inscripción confirmada para ' + (a ? a.nombreCompleto : 'un alumno') + '.', actorName(school));
          UI.toast('Inscripción confirmada.', 'success');
          app.refresh();
        }));
      }

      function panelCargos(panel: HTMLElement): void {
        const activeEl = document.activeElement as HTMLElement | null;
        const restoreId = activeEl && activeEl.id ? activeEl.id : '';
        const restoreCaret = restoreId === 'fin-q' ? (activeEl as HTMLInputElement).selectionStart : null;
        const q = String(f.q).trim().toLowerCase();
        const pagos = Store.pagosDe(school.id).filter((p) => {
          if (p.ciclo !== Store.cycle()) return false;
          if (f.estatus !== 'Todos' && p.estatus !== f.estatus) return false;
          if (!q) return true;
          const a = Store.alumno(p.alumnoId);
          return !!a && (a.nombreCompleto + ' ' + a.matricula + ' ' + p.concepto).toLowerCase().indexOf(q) !== -1;
        }).sort((a, b) => (a.vencimiento < b.vencimiento ? 1 : -1));

        const PAGE = 12;
        const pages = Math.max(1, Math.ceil(pagos.length / PAGE));
        if (f.page > pages) f.page = pages;
        const visibles = pagos.slice((f.page - 1) * PAGE, (f.page - 1) * PAGE + PAGE);

        const filas = visibles.map((p) => ({ ...p, alumno: Store.alumno(p.alumnoId) || null, pagado: p.estatus === 'Pagado' }));

        panel.innerHTML = tpl('finanzas-cargos', {
          iconoBuscar: UI.icon('search', 16),
          q: f.q,
          estatus: ESTATUS.map((x) => ({ valor: x, seleccionado: f.estatus === x })),
          total: pagos.length,
          hayFilas: filas.length > 0,
          filas,
          vacio: UI.empty({ icon: 'wallet', title: 'Sin cargos para este filtro', message: 'Cambia el estatus o la búsqueda para ver otros cargos.' }),
          paginador: UI.pager(f.page, pages, pagos.length)
        });

        if (restoreId === 'fin-q' || restoreId === 'fin-estatus') {
          const again = panel.querySelector('#' + restoreId) as HTMLElement | null;
          if (again) {
            again.focus();
            if (restoreCaret !== null && restoreId === 'fin-q') {
              const input = again as HTMLInputElement;
              const at = Math.min(restoreCaret, input.value.length);
              input.setSelectionRange(at, at);
            }
          }
        }

        (panel.querySelector('#fin-q') as HTMLInputElement).addEventListener('input', (e) => {
          f.q = (e.target as HTMLInputElement).value;
          f.page = 1;
          renderPanel();
        });
        (panel.querySelector('#fin-estatus') as HTMLSelectElement).addEventListener('change', (e) => {
          f.estatus = (e.target as HTMLSelectElement).value;
          f.page = 1;
          renderPanel();
        });
        panel.querySelectorAll<HTMLButtonElement>('[data-page]').forEach((b) => b.addEventListener('click', () => {
          const p = Number(b.dataset.page);
          if (p >= 1 && p <= pages) { f.page = p; renderPanel(); }
        }));
        panel.querySelectorAll<HTMLElement>('[data-pay]').forEach((b) => b.addEventListener('click', () => registrarPago(b.dataset.pay as string)));
      }

      function renderPanel(): void {
        const panel = view.querySelector('#fin-panel') as HTMLElement;
        if (!panel) return;
        if (f.tab === 'inscripciones') { panelInscripciones(panel); return; }
        if (isPublic) {
          panel.innerHTML = UI.empty({ icon: 'wallet', title: 'Escuela pública sin colegiaturas', message: 'No se emiten cargos mensuales. Usa la pestaña Inscripciones para dar seguimiento al proceso.' });
          return;
        }
        panelCargos(panel);
      }

      view.querySelectorAll<HTMLElement>('[data-fin-tab]').forEach((b) => b.addEventListener('click', () => { f.tab = b.dataset.finTab as string; f.page = 1; app.refresh(); }));
      view.querySelector('#fin-export')!.addEventListener('click', () => {
        if (f.tab === 'inscripciones') {
          UI.downloadCSV('inscripciones-' + school.cct + '.csv', [
            { label: 'Alumno', value: (i: Inscripcion) => { const a = Store.alumno(i.alumnoId); return a ? a.nombreCompleto : ''; } },
            { label: 'Matrícula', value: (i: Inscripcion) => { const a = Store.alumno(i.alumnoId); return a ? a.matricula : ''; } },
            { label: 'Tipo', key: 'tipo' }, { label: 'Estatus', key: 'estatus' }, { label: 'Fecha', key: 'fecha' }, { label: 'Monto', key: 'monto' }
          ], inscripciones);
        } else {
          const pagos = Store.pagosDe(school.id).filter((p) => p.ciclo === Store.cycle());
          UI.downloadCSV('colegiaturas-' + school.cct + '.csv', [
            { label: 'Alumno', value: (p: Pago) => { const a = Store.alumno(p.alumnoId); return a ? a.nombreCompleto : ''; } },
            { label: 'Matrícula', value: (p: Pago) => { const a = Store.alumno(p.alumnoId); return a ? a.matricula : ''; } },
            { label: 'Concepto', key: 'concepto' }, { label: 'Vencimiento', key: 'vencimiento' }, { label: 'Monto', key: 'monto' },
            { label: 'Estatus', key: 'estatus' }, { label: 'Método', key: 'metodo' }, { label: 'Fecha de pago', key: 'fechaPago' }
          ], pagos);
        }
        UI.toast('Información financiera exportada.', 'success');
      });
      renderPanel();
    }

    /* ----------------------------------------------------------- comunicados */
    interface FilaComunicado {
      id: string;
      titulo: string;
      segmento: string;
      fecha: string;
      canal: string;
      enviados: string;
      apertura: number;
      tono: string;
    }

    function renderComunicados(school: Escuela, items: Comunicado[], puedeEnviar: boolean, segmentos: string[]): string {
      const filas: FilaComunicado[] = items.map((c) => ({
        id: c.id,
        titulo: c.titulo,
        segmento: c.segmento,
        fecha: UI.fmtDate(c.fecha),
        canal: c.canal,
        enviados: UI.fmtNum(c.enviados),
        apertura: c.apertura,
        tono: c.apertura < 70 ? 'is-err' : c.apertura < 85 ? 'is-warn' : ''
      }));

      const enviadosTotal = items.reduce((a, c) => a + Number(c.enviados || 0), 0);
      const aperturaProm = items.length ? Math.round(items.reduce((a, c) => a + Number(c.apertura || 0), 0) / items.length) : 0;

      const formulario = puedeEnviar
        ? `<form id="com-form" novalidate>${UI.formGrid([
          { name: 'titulo', label: 'Asunto', span: 6, required: true, placeholder: 'Ej. Reunión de padres de familia' },
          { name: 'canal', label: 'Canal', span: 3, type: 'select', options: ['WhatsApp institucional', 'Correo familiar', 'Portal de familias', 'SMS'], required: true },
          { name: 'segmento', label: 'Segmento', span: 3, type: 'select', options: segmentos, required: true },
          { name: 'cuerpo', label: 'Mensaje', span: 6, type: 'textarea', rows: 4, required: true, placeholder: 'Escribe el mensaje para las familias…' }
        ], { canal: 'WhatsApp institucional', segmento: 'Todas las familias' })}<div class="alert alert-danger ac-alert ac-alert--error d-none mt-3" id="com-error" role="alert"></div><div class="d-flex gap-2 mt-3"><button type="submit" class="btn btn-primary">${UI.icon('send', 16)}<span>Enviar comunicado</span></button></div></form>`
        : UI.alert('Tu perfil tiene acceso de solo lectura a comunicados.', 'warn');

      return tpl('comunicados', {
        cabecera: head(school, {
          title: 'Comunicación con <strong>familias</strong>',
          helper: 'Envía circulares segmentadas por nivel o grupo y da seguimiento a la tasa de apertura.',
          actions: `<button type="button" class="btn btn-outline-primary" id="com-export">${UI.icon('download', 16)}<span>Exportar CSV</span></button>`
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Comunicados enviados', value: items.length, sub: 'en el ciclo', delta: `${UI.fmtNum(enviadosTotal)} mensajes` }),
          UI.kpi({ label: 'Apertura promedio', value: `${aperturaProm}%`, sub: 'lectura estimada', delta: aperturaProm >= 85 ? 'Alta' : 'Mejorable', deltaClass: aperturaProm >= 85 ? 'delta-pos' : 'delta-warn' }),
          UI.kpi({ label: 'Canales activos', value: new Set(items.map((c) => c.canal)).size, sub: 'WhatsApp, correo, portal', delta: 'Multicanal' }),
          UI.kpi({ label: 'Familias alcanzadas', value: UI.fmtNum(Store.alumnosActivosDe(school.id).length * 2), sub: 'tutores estimados', delta: '2 por alumno' })
        ],
        tabla: filas.length
          ? tpl('comunicados-tabla', {
            hayFilas: true,
            filas: filas.map((f) => ({ ...f, badgeCanal: UI.badge(f.canal, 'blue'), iconoFlecha: UI.icon('chevron-right', 14) }))
          })
          : UI.empty({ icon: 'megaphone', title: 'Sin comunicados', message: 'Envía el primer comunicado a las familias.' }),
        formulario
      });
    }

    /** Historial de comunicados y composer segmentado. Plantillas: comunicados.html, comunicados-tabla.html */
    export function comunicados(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const canSend = can(PERMISOS.ENVIAR_COMUNICADO);
      const items = Store.comunicadosDe(school.id).slice().sort((a, b) => (a.fecha < b.fecha ? 1 : -1));
      const segmentos = ['Todas las familias', ...school.niveles.map((n) => `Nivel ${n}`), ...Store.gruposDe(school.id).map((g) => `Grupo ${g.nombre}`)];

      view.innerHTML = renderComunicados(school, items, canSend, segmentos);

      const form = view.querySelector('#com-form') as HTMLFormElement | null;
      if (form) form.addEventListener('submit', (e) => {
        e.preventDefault();
        const error = view.querySelector('#com-error') as HTMLElement;
        error.classList.add('d-none');
        if (!form.checkValidity()) {
          form.querySelectorAll(':invalid').forEach((n) => n.classList.add('is-invalid'));
          error.textContent = 'Completa el asunto y el mensaje para enviar el comunicado.';
          error.classList.remove('d-none');
          const first = form.querySelector<HTMLElement>(':invalid');
          if (first) first.focus();
          return;
        }
        const data = UI.readForm(form);
        let reach = Store.alumnosActivosDe(school.id).length;
        if (String(data.segmento).indexOf('Nivel ') === 0) {
          const nivel = String(data.segmento).replace('Nivel ', '');
          reach = Store.alumnosActivosDe(school.id).filter((a) => a.nivel === nivel).length;
        } else if (String(data.segmento).indexOf('Grupo ') === 0) {
          const g = Store.gruposDe(school.id).filter((x) => x.nombre === String(data.segmento).replace('Grupo ', ''))[0];
          reach = g ? Store.alumnosDeGrupo(g.id).length : reach;
        }
        Store.state.comunicados.push({
          id: `COM-${padId(Store.nextNum('comunicados'), 4)}`, escuelaId: school.id, titulo: data.titulo,
          canal: data.canal, segmento: data.segmento, cuerpo: data.cuerpo, enviados: reach,
          apertura: Math.floor(Math.random() * 26) + 72, estatus: 'Enviado', fecha: UI.hoyISO(),
          autorId: null, autor: actorName(school)
        });
        Store.save();
        Store.log(school.id, 'comunicado', `Comunicado enviado: "${data.titulo}" a ${data.segmento}.`, actorName(school));
        UI.toast(`Comunicado enviado a ${reach} familias.`, 'success');
        app.refresh();
      });

      view.querySelector('#com-export')!.addEventListener('click', () => {
        UI.downloadCSV(`comunicados-${school.cct}.csv`, [
          { label: 'Asunto', key: 'titulo' }, { label: 'Canal', key: 'canal' }, { label: 'Segmento', key: 'segmento' },
          { label: 'Enviados', key: 'enviados' }, { label: 'Apertura %', key: 'apertura' }, { label: 'Fecha', key: 'fecha' }
        ], items);
        UI.toast('Historial de comunicados exportado.', 'success');
      });

      view.querySelectorAll<HTMLTableRowElement>('tr[data-comm]').forEach((tr) => tr.addEventListener('click', () => openComunicado(tr.dataset.comm as string)));
    }

    function openComunicado(id: string): void {
      const c = Store.comunicado(id);
      if (!c) return;
      const cuerpo = `<h2 class="ac-section-title mb-2"><strong>${UI.esc(c.titulo)}</strong></h2>
        <div class="d-flex flex-wrap gap-1 mb-3">${UI.badge(c.segmento, 'gray')}${UI.badge(c.canal, 'blue')}${UI.estatusBadge(c.estatus)}</div>
        <div class="row g-2 mb-3"><div class="col-6">${UI.kpi({ label: 'Enviados', value: UI.fmtNum(c.enviados), sub: 'mensajes entregados' })}</div>
        <div class="col-6">${UI.kpi({ label: 'Apertura', value: `${c.apertura}%`, sub: 'tasa estimada' })}</div></div>
        <div class="ac-info"><p class="ac-info-title">${UI.icon('megaphone', 14)} Mensaje</p><p class="mb-0" style="white-space:pre-wrap">${UI.esc(c.cuerpo)}</p></div>
        <p class="ac-helper mt-2">Autor: ${UI.esc(c.autor || 'Dirección')}</p>`;

      UI.openDrawer({
        title: 'Detalle del comunicado',
        subtitle: `${UI.fmtDate(c.fecha)} · ${c.canal}`,
        body: cuerpo,        footer: '<span></span><button type="button" class="btn btn-outline-secondary btn-sm" data-bs-dismiss="offcanvas">Cerrar</button>'
      });
    }

    /* -------------------------------------------------------------- usuarios */
    interface FilaUsuario {
      id: string;
      iniciales: string;
      nombre: string;
      email: string;
      rol: string;
      estatus: string;
      ultimoAcceso: string;
    }

    /* Descripción de cada rol para la pantalla de usuarios. */
    const COPIA_ROL: Record<string, string> = {
      'Director': 'Control total de la escuela: alumnos, personal, finanzas, comunicación y configuración.',
      'Coordinador': 'Operación académica y de alumnos, sin acceso a finanzas ni configuración.',
      'Docente': 'Consulta de alumnos y captura de asistencia y calificaciones de sus grupos.'
    };

    /* Icono del sprite asociado a cada rol. */
    const ICONO_ROL: Record<string, string> = { 'Director': 'shield', 'Coordinador': 'clipboard', 'Docente': 'cap' };

    function renderTablaUsuarios(users: Usuario[], puedeEditar: boolean): string {
      const filas: FilaUsuario[] = users.map((u) => ({
        id: u.id,
        iniciales: UI.initials(u.nombre),
        nombre: u.nombre,
        email: u.email,
        rol: u.rol,
        estatus: u.estatus,
        ultimoAcceso: u.ultimoAcceso ? UI.fmtDateTime(u.ultimoAcceso) : ''
      }));

      return tpl('usuarios-tabla', {
        hayFilas: filas.length > 0,
        filas: filas.map((f) => ({
          ...f,
          badgeRol: UI.badge(f.rol, f.rol === ROLES.DIRECTOR ? 'blue' : f.rol === ROLES.COORDINADOR ? 'purple' : 'gray'),
          estatusBadge: UI.estatusBadge(f.estatus),
          acciones: puedeEditar
            ? `<div class="d-flex gap-1 justify-content-end"><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-edit-user="${f.id}" aria-label="Editar ${UI.esc(f.nombre)}">${UI.icon('edit', 15)}</button><button type="button" class="ac-icon-btn ac-icon-btn--sm" data-toggle-user="${f.id}" aria-label="${f.estatus === 'Activo' ? 'Suspender' : 'Activar'}">${UI.icon(f.estatus === 'Activo' ? 'x' : 'check', 15)}</button></div>`
            : ''
        })),
        vacio: UI.empty({ icon: 'shield', title: 'Sin usuarios', message: 'Invita al equipo directivo y docente.' })
      });
    }

    /** Equipo con acceso, roles y permisos. Plantillas: usuarios.html, usuarios-tabla.html */
    export function usuarios(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const canEdit = can(PERMISOS.EDITAR_USUARIOS);
      const users = Store.usuariosDe(school.id);

      view.innerHTML = tpl('usuarios', {
        cabecera: head(school, {
          title: 'Usuarios y <strong>roles</strong>',
          helper: 'Define quién puede consultar y modificar la información. El perfil se simula desde la barra lateral.',
          actions: canEdit ? `<button type="button" class="btn btn-primary" id="usr-new">${UI.icon('user-plus', 16)}<span>Invitar usuario</span></button>` : ''
        }),
        kpis: [
          UI.kpi({ key: true, label: 'Usuarios', value: users.length, sub: 'con acceso a la escuela', delta: `${users.filter((u) => u.estatus === 'Activo').length} activos` }),
          UI.kpi({ label: 'Directivos', value: users.filter((u) => u.rol === ROLES.DIRECTOR || u.rol === ROLES.COORDINADOR).length, sub: 'dirección y coordinación', delta: 'Gestión' }),
          UI.kpi({ label: 'Docentes', value: users.filter((u) => u.rol === ROLES.DOCENTE).length, sub: 'con acceso académico', delta: 'Captura' }),
          UI.kpi({ label: 'Rol actual', value: ui.role, text: true, sub: 'vista simulada', delta: 'Cambiar en la barra lateral' })
        ],
        tabla: renderTablaUsuarios(users, canEdit),
        roles: Object.keys(COPIA_ROL).map((rol) => ({ nombre: rol, descripcion: COPIA_ROL[rol], icono: UI.icon(ICONO_ROL[rol] || 'shield', 14) }))
      });

      if (canEdit) {
        const newBtn = view.querySelector('#usr-new');
        if (newBtn) newBtn.addEventListener('click', () => usuarioForm(school, null));
        view.querySelectorAll<HTMLElement>('[data-edit-user]').forEach((b) => b.addEventListener('click', () => usuarioForm(school, b.dataset.editUser as string)));
        view.querySelectorAll<HTMLElement>('[data-toggle-user]').forEach((b) => b.addEventListener('click', () => {
          const u = Store.usuario(b.dataset.toggleUser as string);
          if (!u) return;
          const target = u.estatus === 'Activo' ? 'Inactivo' : 'Activo';
          Store.update('usuarios', u.id, { estatus: target });
          Store.log(school.id, 'plataforma', `Usuario ${u.nombre} ${target === 'Activo' ? 'activado' : 'suspendido'}.`, actorName(school));
          UI.toast(`Usuario ${target === 'Activo' ? 'activado' : 'suspendido'}.`, target === 'Activo' ? 'success' : 'warning');
          app.refresh();
        }));
      }
    }

    function usuarioForm(school: Escuela, id: string | null): void {
      const u = id ? Store.usuario(id) : null;
      const fields: FieldOpt[] = [
        { name: 'nombre', label: 'Nombre completo', span: 4, required: true },
        { name: 'rol', label: 'Rol', span: 2, type: 'select', options: ['Director', 'Coordinador', 'Docente'], required: true },
        { name: 'email', label: 'Correo', span: 6, type: 'email', required: true },
        { name: 'estatus', label: 'Estatus', span: 3, type: 'select', options: ['Activo', 'Inactivo'], required: true }
      ];
      UI.formModal({
        title: u ? 'Editar usuario' : 'Invitar usuario', subtitle: school.nombre, fields,
        values: u || { rol: 'Docente', estatus: 'Activo' },
        submitLabel: u ? 'Guardar cambios' : 'Enviar invitación',
        onSubmit: (data) => {
          if (u) {
            Store.update('usuarios', id as string, { nombre: data.nombre, rol: data.rol, email: data.email, estatus: data.estatus });
            Store.log(school.id, 'plataforma', 'Se actualizó el usuario ' + data.nombre + ' (' + data.rol + ').', actorName(school));
            UI.toast('Usuario actualizado.', 'success');
          } else {
            Store.state.usuarios.push({
              id: 'USR-' + padId(Store.nextNum('usuarios')), escuelaId: school.id, nombre: data.nombre,
              email: data.email, rol: data.rol, estatus: data.estatus, ultimoAcceso: '', creadoEn: UI.hoyISO()
            });
            Store.save();
            Store.log(school.id, 'plataforma', 'Invitación enviada a ' + data.nombre + ' (' + data.rol + ').', actorName(school));
            UI.toast('Invitación registrada para ' + data.nombre + '.', 'success');
          }
          app.refresh();
        }
      });
    }

    /* ---------------------------------------------------------- configuración */
    function renderConfiguracion(school: Escuela, puedeEditar: boolean): string {
      const stats = Store.statsEscuela(school.id);
      const limits: Record<string, number> = { 'Básico': 250, 'Pro': 600, 'Red': 1500 };
      const limit = limits[school.plan] || 250;
      const usage = Math.min(100, Math.round((stats.activos / limit) * 100));
      const suspendida = school.estatus === 'Suspendida';

      return tpl('configuracion', {
        cabecera: head(school, {
          title: 'Configuración de la <strong>escuela</strong>',
          helper: 'Datos institucionales, plan contratado, ciclo operativo y respaldo de la información.',
          actions: `<button type="button" class="btn btn-outline-primary" id="cfg-backup">${UI.icon('download', 16)}<span>Descargar respaldo JSON</span></button>`
        }),
        campos: UI.formGrid([
          { name: 'nombre', label: 'Nombre', span: 4, required: true },
          { name: 'cct', label: 'CCT', span: 2, disabled: true },
          { name: 'modalidad', label: 'Modalidad', span: 2, type: 'select', options: ['Privada', 'Pública'], required: true },
          { name: 'turno', label: 'Turno', span: 2, type: 'select', options: ['Matutino', 'Vespertino', 'Nocturno', 'Continuo'], required: true },
          { name: 'telefono', label: 'Teléfono', span: 2, type: 'tel', required: true },
          { name: 'direccion', label: 'Dirección', span: 4, required: true },
          { name: 'ciudad', label: 'Ciudad', span: 2, required: true },
          { name: 'estado', label: 'Estado', span: 2, required: true },
          { name: 'cp', label: 'Código postal', span: 2, required: true, pattern: '[0-9]{5}', maxlength: 5 },
          { name: 'email', label: 'Correo institucional', span: 3, type: 'email', required: true },
          { name: 'director', label: 'Director(a)', span: 3, required: true },
          { name: 'plan', label: 'Plan', span: 2, type: 'select', options: ['Básico', 'Pro', 'Red'], required: true },
          { name: 'capacidad', label: 'Capacidad', span: 2, type: 'number', min: 20, max: 5000, required: true },
          { name: 'cuota', label: 'Colegiatura mensual (MXN)', span: 2, type: 'number', min: 0, step: 50, required: true }
        ], school),
        accionGuardar: puedeEditar
          ? `<button type="submit" class="btn btn-primary">${UI.icon('save', 16)}<span>Guardar cambios</span></button>`
          : '<span class="ac-helper">Tu perfil es de solo lectura.</span>',
        badgePlan: UI.badge(school.plan, school.plan === 'Red' ? 'purple' : school.plan === 'Pro' ? 'blue' : 'gray'),
        activos: stats.activos,
        limite: limit,
        uso: usage,
        tonoUso: usage > 90 ? 'is-err' : usage > 75 ? 'is-warn' : '',
        estatusBadge: UI.estatusBadge(school.estatus),
        creadaEn: UI.fmtDate(school.creadaEn),
        ciclo: Store.cycle(),
        textoSensible: suspendida
          ? 'La escuela está suspendida. Reactívala para que los usuarios puedan operar.'
          : 'Suspender bloquea el acceso operativo sin borrar información.',
        botonSensible: suspendida
          ? '<button type="button" class="btn btn-primary btn-sm mt-2" id="cfg-activate">Reactivar escuela</button>'
          : '<button type="button" class="btn btn-outline-danger btn-sm mt-2" id="cfg-suspend">Suspender escuela</button>'
      });
    }

    /** Datos institucionales, plan, respaldo y suspensión. Plantillas: configuracion.html */
    export function configuracion(view: HTMLElement, ctx: { school: Escuela }): void {
      const school = ctx.school;
      const canEdit = can(PERMISOS.EDITAR_CONFIGURACION);
      view.innerHTML = renderConfiguracion(school, canEdit);

      const form = view.querySelector('#cfg-form') as HTMLFormElement;
      if (form && canEdit) form.addEventListener('submit', (e) => {
        e.preventDefault();
        const error = view.querySelector('#cfg-error') as HTMLElement;
        error.classList.add('d-none');
        if (!form.checkValidity()) {
          form.querySelectorAll(':invalid').forEach((n) => n.classList.add('is-invalid'));
          error.textContent = 'Revisa los campos marcados.';
          error.classList.remove('d-none');
          return;
        }
        const data = UI.readForm(form);
        Store.update('escuelas', school.id, {
          nombre: data.nombre, modalidad: data.modalidad, turno: data.turno, telefono: data.telefono,
          direccion: data.direccion, ciudad: data.ciudad, estado: data.estado, cp: data.cp,
          email: data.email, director: data.director, plan: data.plan,
          capacidad: Number(data.capacidad), cuota: Number(data.cuota)
        });
        Store.log(school.id, 'plataforma', 'Se actualizó la configuración de la escuela.', actorName(school));
        UI.toast('Configuración guardada.', 'success');
        app.refresh();
      });

      view.querySelector('#cfg-backup')!.addEventListener('click', () => {
        const backup = {
          escuela: school, alumnos: Store.alumnosDe(school.id), tutores: Store.tutoresDe(school.id),
          profesores: Store.profesoresDe(school.id), materias: Store.materiasDe(school.id), grupos: Store.gruposDe(school.id),
          inscripciones: Store.state.inscripciones.filter((x) => x.escuelaId === school.id),
          pagos: Store.pagosDe(school.id),
          asistencia: Store.state.asistencia.filter((x) => x.escuelaId === school.id),
          calificaciones: Store.state.calificaciones.filter((x) => x.escuelaId === school.id),
          comunicados: Store.comunicadosDe(school.id), exportadoEn: new Date().toISOString()
        };
        UI.downloadJSON(`respaldo-${school.cct}-${UI.hoyISO()}.json`, backup);
        UI.toast('Respaldo JSON descargado.', 'success');
      });

      const suspend = view.querySelector('#cfg-suspend');
      if (suspend) suspend.addEventListener('click', () => {
        UI.confirm({
          title: 'Suspender escuela',
          message: `Al suspender ${school.nombre}, los usuarios no podrán operar el panel hasta que se reactive.`,
          confirmLabel: 'Suspender', tone: 'danger'
        }).then((ok) => {
          if (!ok) return;
          Store.update('escuelas', school.id, { estatus: 'Suspendida' });
          Store.log(school.id, 'plataforma', 'La escuela fue suspendida.', actorName(school));
          UI.toast('Escuela suspendida.', 'warning');
          go('#/central');
          app.refresh();
        });
      });
      const activate = view.querySelector('#cfg-activate');
      if (activate) activate.addEventListener('click', () => {
        Store.update('escuelas', school.id, { estatus: 'Activa' });
        Store.log(school.id, 'plataforma', 'La escuela fue reactivada.', actorName(school));
        UI.toast('Escuela reactivada.', 'success');
        app.refresh();
      });
    }
  }
}
