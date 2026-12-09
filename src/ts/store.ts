/* Aula Control — persistencia, CRUD, selectores y métricas derivadas.
 *
 * Invariantes:
 *   - `Store.state` es la única fuente de verdad. Toda mutación de una vista
 *     pasa por add/update/remove/log y termina en save(); no mutar copias.
 *   - Persistencia en localStorage (`aula-control.v2`) con SCHEMA 2. Si el
 *     esquema cambia: sube SCHEMA, sube `version` del seed y documenta la
 *     migración en CHANGELOG.
 *   - Los selectores (statsEscuela, adeudoAlumno…) calculan al vuelo; nunca se
 *     guardan campos derivados como promedio o adeudo.
 *   - Si el navegador bloquea localStorage, storageOk=false y la sesión vive en
 *     memoria; la UI lo avisa con un toast al arrancar.
 */

namespace AC {
  const STORAGE_KEY = 'aula-control.v2';
  const SCHEMA = 2; // Versión del estado persistido; súbela si cambia la forma de AppState.

  export class Store {
    static state: AppState = {} as AppState;
    static storageOk = true;
    static storageError = '';
    static savedAt: Date | null = null;

    static init(): AppState {
      let loaded: AppState | null = null;
      let hasStorage = false;
      try {
        hasStorage = !!window.localStorage;
        const raw = hasStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
        if (raw) {
          const parsed = JSON.parse(raw) as AppState;
          if (parsed && parsed.version === SCHEMA && Array.isArray(parsed.escuelas)) loaded = parsed;
        }
      } catch (err) {
        this.storageOk = false;
        this.storageError = err instanceof Error ? err.message : 'localStorage no disponible';
      }
      if (!hasStorage) {
        this.storageOk = false;
        this.storageError = 'localStorage no disponible en este navegador';
      }
      this.state = loaded || createSeedData();
      if (!loaded) this.save();
      return this.state;
    }

    static save(): boolean {
      this.state.meta.actualizadoEn = new Date().toISOString();
      try {
        if (!window.localStorage) throw new Error('localStorage no disponible');
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
        this.storageOk = true;
        this.savedAt = new Date();
      } catch (err) {
        this.storageOk = false;
        this.storageError = err instanceof Error ? err.message : 'No se pudo guardar';
      }
      return this.storageOk;
    }

    static reset(): AppState {
      this.state = createSeedData();
      this.save();
      return this.state;
    }

    static cycle(): string { return this.state.config.ciclo; }

    static setCycle(ciclo: string): boolean {
      if (this.state.config.ciclos.indexOf(ciclo) === -1) return false;
      this.state.config.ciclo = ciclo;
      this.save();
      return true;
    }

    /* --------------------------------------------------------------- CRUD */
    static byId<K extends CollectionName>(collection: K, id: string): CollectionItem<K> | null {
      const list = this.state[collection] as CollectionItem<K>[];
      const found = list.find((x) => (x as any).id === id);
      return found || null;
    }

    static add<K extends CollectionName>(collection: K, item: CollectionItem<K>): CollectionItem<K> {
      (this.state[collection] as CollectionItem<K>[]).push(item);
      this.save();
      return item;
    }

    static update<K extends CollectionName>(collection: K, id: string, patch: Partial<CollectionItem<K>>): CollectionItem<K> | null {
      const item = this.byId(collection, id);
      if (!item) return null;
      Object.assign(item as object, patch);
      this.save();
      return item;
    }

    static remove<K extends CollectionName>(collection: K, id: string): boolean {
      const list = this.state[collection] as CollectionItem<K>[];
      const idx = list.findIndex((x) => (x as any).id === id);
      if (idx === -1) return false;
      list.splice(idx, 1);
      this.save();
      return true;
    }

    static nextId(collection: CollectionName, prefix: string, width = 3): string {
      const list = this.state[collection] as { id: string }[];
      let max = 0;
      list.forEach((item) => {
        const m = String(item.id || '').match(/(\d+)$/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
      let s = String(max + 1);
      while (s.length < width) s = '0' + s;
      return prefix + '-' + s;
    }

    static nextNum(collection: CollectionName): number {
      const list = this.state[collection] as { id: string }[];
      let max = 0;
      list.forEach((item) => {
        const m = String(item.id || '').match(/(\d+)$/);
        if (m) max = Math.max(max, parseInt(m[1], 10));
      });
      return max + 1;
    }

    static log(escuelaId: string | null, tipo: string, texto: string, actor?: string): void {
      const num = this.nextNum('actividad');
      let s = String(num);
      while (s.length < 4) s = '0' + s;
      this.state.actividad.unshift({
        id: 'ACT-' + s, escuelaId: escuelaId || null, tipo, texto,
        actor: actor || 'Sistema', fecha: new Date().toISOString()
      });
      if (this.state.actividad.length > 250) this.state.actividad.length = 250;
      this.save();
    }

    /* ---------------------------------------------------------- selectors */
    static escuelas(): Escuela[] { return this.state.escuelas; }
    static escuela(id: string): Escuela | null { return this.byId('escuelas', id); }

    static alumnosDe(escuelaId: string): Alumno[] {
      return this.state.alumnos.filter((a) => a.escuelaId === escuelaId);
    }
    static alumnosActivosDe(escuelaId: string): Alumno[] {
      return this.alumnosDe(escuelaId).filter((a) => a.estatus === 'Activo');
    }
    static tutoresDe(escuelaId: string): Tutor[] {
      return this.state.tutores.filter((t) => t.escuelaId === escuelaId);
    }
    static profesoresDe(escuelaId: string): Profesor[] {
      return this.state.profesores.filter((p) => p.escuelaId === escuelaId);
    }
    static materiasDe(escuelaId: string): Materia[] {
      return this.state.materias.filter((m) => m.escuelaId === escuelaId);
    }
    static gruposDe(escuelaId: string): Grupo[] {
      return this.state.grupos.filter((g) => g.escuelaId === escuelaId);
    }
    static usuariosDe(escuelaId: string): Usuario[] {
      return this.state.usuarios.filter((u) => u.escuelaId === escuelaId);
    }
    static comunicadosDe(escuelaId: string): Comunicado[] {
      return this.state.comunicados.filter((c) => c.escuelaId === escuelaId);
    }
    static pagosDe(escuelaId: string): Pago[] {
      return this.state.pagos.filter((p) => p.escuelaId === escuelaId);
    }

    static grupo(id: string): Grupo | null { return this.byId('grupos', id); }
    static materia(id: string): Materia | null { return this.byId('materias', id); }
    static profesor(id: string): Profesor | null { return this.byId('profesores', id); }
    static tutor(id: string): Tutor | null { return this.byId('tutores', id); }
    static alumno(id: string): Alumno | null { return this.byId('alumnos', id); }
    static pago(id: string): Pago | null { return this.byId('pagos', id); }
    static usuario(id: string): Usuario | null { return this.byId('usuarios', id); }
    static comunicado(id: string): Comunicado | null { return this.byId('comunicados', id); }
    static inscripcion(id: string): Inscripcion | null { return this.byId('inscripciones', id); }

    static grupoNombre(id: string): string {
      const g = this.grupo(id);
      return g ? g.nombre : '—';
    }
    static profesorNombre(id: string | null): string {
      if (!id) return 'Sin asignar';
      const p = this.profesor(id);
      return p ? p.nombre : 'Sin asignar';
    }
    static cicloActual(): string { return this.state.config.ciclo; }

    static materiaDeGrupo(grupoId: string): Materia[] {
      const group = this.grupo(grupoId);
      if (!group) return [];
      return this.materiasDe(group.escuelaId).filter((m) => m.nivel === group.nivel);
    }

    static alumnosDeGrupo(grupoId: string): Alumno[] {
      return this.state.alumnos.filter((a) => a.grupoId === grupoId);
    }

    /* ------------------------------------------------------- derived data */
    static promedioAlumno(alumnoId: string, ciclo?: string, periodo?: string): number | null {
      const c = ciclo || this.cicloActual();
      const rows = this.state.calificaciones.filter((x) => {
        if (x.alumnoId !== alumnoId || x.ciclo !== c) return false;
        if (periodo && x.periodo !== periodo) return false;
        return true;
      });
      if (!rows.length) return null;
      const sum = rows.reduce((acc, x) => acc + Number(x.valor), 0);
      return Math.round((sum / rows.length) * 10) / 10;
    }

    static asistenciaAlumno(alumnoId: string): number | null {
      const rows = this.state.asistencia.filter((x) => x.alumnoId === alumnoId);
      if (!rows.length) return null;
      const attended = rows.filter((x) => x.estado === 'Presente' || x.estado === 'Retardo').length;
      return Math.round((attended / rows.length) * 1000) / 10;
    }

    static asistenciaGrupoFecha(grupoId: string, fecha: string): Asistencia[] {
      return this.state.asistencia.filter((x) => x.grupoId === grupoId && x.fecha === fecha);
    }

    static adeudoAlumno(alumnoId: string, ciclo?: string): number {
      const c = ciclo || this.cicloActual();
      return this.state.pagos
        .filter((p) => p.alumnoId === alumnoId && p.ciclo === c && p.estatus !== 'Pagado')
        .reduce((acc, p) => acc + Number(p.monto || 0), 0);
    }

    static pagosAlumno(alumnoId: string, ciclo?: string): Pago[] {
      const c = ciclo || this.cicloActual();
      return this.state.pagos
        .filter((p) => p.alumnoId === alumnoId && p.ciclo === c)
        .sort((a, b) => (a.vencimiento < b.vencimiento ? 1 : -1));
    }

    static alertasEscuela(escuelaId: string): AlertaFila[] {
      return this.alumnosActivosDe(escuelaId)
        .map((a) => ({
          alumno: a,
          promedio: this.promedioAlumno(a.id),
          asistencia: this.asistenciaAlumno(a.id),
          adeudo: this.adeudoAlumno(a.id)
        }))
        .filter((row) => (row.promedio !== null && row.promedio < 7) || (row.asistencia !== null && row.asistencia < 86))
        .sort((a, b) => (a.asistencia || 100) - (b.asistencia || 100));
    }

    static statsEscuela(escuelaId: string): SchoolStats {
      const school = this.escuela(escuelaId);
      const alumnos = this.alumnosDe(escuelaId);
      const activos = alumnos.filter((a) => a.estatus === 'Activo');
      const promedios = activos.map((a) => this.promedioAlumno(a.id)).filter((v): v is number => v !== null);
      const asistencias = activos.map((a) => this.asistenciaAlumno(a.id)).filter((v): v is number => v !== null);
      const pagos = this.pagosDe(escuelaId).filter((p) => p.ciclo === this.cicloActual());
      const cobrado = pagos.filter((p) => p.estatus === 'Pagado').reduce((a, p) => a + p.monto, 0);
      const pendiente = pagos.filter((p) => p.estatus === 'Pendiente').reduce((a, p) => a + p.monto, 0);
      const vencido = pagos.filter((p) => p.estatus === 'Vencido').reduce((a, p) => a + p.monto, 0);
      const total = cobrado + pendiente + vencido;
      return {
        alumnos: alumnos.length,
        activos: activos.length,
        docentes: this.profesoresDe(escuelaId).filter((p) => p.estatus === 'Activo').length,
        grupos: this.gruposDe(escuelaId).length,
        materias: this.materiasDe(escuelaId).length,
        promedio: promedios.length ? Math.round((promedios.reduce((a, b) => a + b, 0) / promedios.length) * 10) / 10 : 0,
        asistencia: asistencias.length ? Math.round((asistencias.reduce((a, b) => a + b, 0) / asistencias.length) * 10) / 10 : 0,
        cobrado, pendiente, vencido,
        totalCobranza: total,
        tasaCobranza: total ? Math.round((cobrado / total) * 100) : 0,
        alertas: this.alertasEscuela(escuelaId).length,
        capacidadUso: school && school.capacidad ? Math.round((activos.length / school.capacidad) * 100) : 0
      };
    }

    static globalStats(): GlobalStats {
      const escuelas = this.escuelas();
      const activas = escuelas.filter((e) => e.estatus === 'Activa');
      let ingresos = 0;
      activas.forEach((e) => {
        this.alumnosActivosDe(e.id).forEach((a) => {
          ingresos += Number(a.colegiatura || 0) * (1 - Number(a.beca || 0) / 100);
        });
      });
      return {
        escuelas: escuelas.length,
        activas: activas.length,
        pendientes: escuelas.filter((e) => e.estatus === 'Pendiente').length,
        suspendidas: escuelas.filter((e) => e.estatus === 'Suspendida').length,
        alumnos: this.state.alumnos.filter((a) => a.estatus === 'Activo').length,
        docentes: this.state.profesores.filter((p) => p.estatus === 'Activo').length,
        ingresos: Math.round(ingresos),
        alertas: escuelas.reduce((acc, e) => acc + this.alertasEscuela(e.id).length, 0)
      };
    }

    static actividadDe(escuelaId: string | null, limit = 6): Actividad[] {
      return this.state.actividad
        .filter((a) => (escuelaId ? a.escuelaId === escuelaId : true))
        .slice(0, limit);
    }
  }
}
