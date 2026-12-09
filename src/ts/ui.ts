/* Aula Control — capa de UI sobre Bootstrap 5: átomos, formularios, tablas,
 * modales, offcanvas y toasts.
 *
 * Contrato de escape: los helpers que reciben texto lo escapan con esc(); los
 * parámetros que terminan en Html (actions, footer, body) son HTML de confianza
 * y se insertan tal cual. En plantillas, `{{campo}}` escapa y `{{{campo}}}` es
 * esa misma confianza.
 * Sin dependencias: solo el bundle de Bootstrap (global) y el DOM.
 */

namespace AC {
  export interface ModalOptions {
    title: string;
    subtitle?: string;
    body: string;
    footer?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    onClose?: () => void;
    onMount?: (el: HTMLElement) => void;
  }

  export interface FormModalOptions {
    title: string;
    subtitle?: string;
    note?: string;
    fields?: FieldOpt[];
    values?: Record<string, any>;
    body?: string;
    size?: 'sm' | 'md' | 'lg' | 'xl';
    submitLabel?: string;
    submitIcon?: string;
    cancelLabel?: string;
    onMount?: (modal: HTMLElement, form: HTMLFormElement) => void;
    onSubmit?: (data: Record<string, any>, form: HTMLFormElement) => void | boolean | string;
    onClose?: () => void;
  }

  export interface DrawerOptions {
    title: string;
    subtitle?: string;
    titleHtml?: string;
    body: string;
    footer?: string;
    wide?: boolean;
    onClose?: () => void;
    onMount?: (el: HTMLElement) => void;
  }

  export namespace UI {
    /* ------------------------------------------------------------------ text */
    /* Mapa de escape que usa esc(); mantenerlo alineado con Tpl.esc. */
    const ESC_MAP: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

    /** Escapa texto para insertarlo en HTML. */
    export function esc(value: unknown): string {
      if (value === null || value === undefined) return '';
      return String(value).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
    }

    /** Número con separador de miles es-MX. */
    export function fmtNum(n: number | null | undefined): string {
      if (n === null || n === undefined || isNaN(Number(n))) return '—';
      return new Intl.NumberFormat('es-MX').format(Number(n));
    }

    /** Moneda MXN sin decimales. */
    export function fmtMoney(n: number | null | undefined): string {
      if (n === null || n === undefined || isNaN(Number(n))) return '—';
      return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(n));
    }

    /** Fecha larga es-MX (10 dic 2026). */
    export function fmtDate(iso: string | null | undefined): string {
      if (!iso) return '—';
      const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
    }

    /** Fecha corta (10 dic). */
    export function fmtDateShort(iso: string | null | undefined): string {
      if (!iso) return '—';
      const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
    }

    /** Fecha y hora. */
    export function fmtDateTime(iso: string | null | undefined): string {
      if (!iso) return '—';
      const d = new Date(iso);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) + ' · ' +
        d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
    }

    /** Fecha de hoy en ISO (YYYY-MM-DD). */
    export function hoyISO(): string {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }

    /** Iniciales para el avatar. */
    export function initials(nombre: string | null | undefined): string {
      if (!nombre) return '?';
      const parts = String(nombre).trim().split(/\s+/);
      return (parts[0].charAt(0) + (parts.length > 1 ? parts[1].charAt(0) : '')).toUpperCase();
    }

    /* ----------------------------------------------------------------- icons */
    export function icon(name: string, size = 18, extraStyle?: string): string {
      const style = extraStyle ? ` style="${extraStyle}"` : '';
      return `<svg class="ac-icon" width="${size}" height="${size}" aria-hidden="true" focusable="false"${style}><use href="#i-${name}"></use></svg>`;
    }

    /** Círculo con iniciales. */
    export function avatar(nombre: string, cls = ''): string {
      return `<span class="ac-avatar ${cls}" aria-hidden="true">${esc(initials(nombre))}</span>`;
    }

    /* ---------------------------------------------------------------- atoms */
    export function badge(text: string, tone?: string): string {
      return `<span class="badge rounded-pill ac-badge ac-badge--${tone || 'gray'}">${esc(text)}</span>`;
    }

    /** Badge con el tono que corresponde al estatus. */
    export function estatusBadge(estatus: string): string {
      const map: Record<string, string> = {
        'Activa': 'green', 'Activo': 'green', 'Confirmada': 'green', 'Pagado': 'green', 'Enviado': 'green',
        'Pendiente': 'amber', 'En revisión': 'blue', 'Baja temporal': 'amber',
        'Vencido': 'red', 'Suspendida': 'red', 'Inactivo': 'gray', 'Egresado': 'gray'
      };
      return badge(estatus || '—', map[estatus] || 'gray');
    }

    /** Tarjeta KPI: etiqueta, valor, sub y delta. */
    export function kpi(opts: { label: string; value: string | number; sub?: string; delta?: string; deltaClass?: string; key?: boolean; text?: boolean }): string {
      const clave = opts.key ? ' ac-kpi--key' : '';
      const texto = opts.text ? ' ac-kpi-value--text' : '';
      const delta = opts.delta ? `<span class="${opts.deltaClass || 'text-success'}">${esc(opts.delta)}</span>` : '';
      return `<div class="card ac-kpi${clave}"><div class="card-body"><span class="ac-eyebrow">${esc(opts.label)}</span><div class="ac-kpi-value${texto}">${opts.value}</div><div class="ac-kpi-meta"><span>${esc(opts.sub || '')}</span>${delta}</div></div></div>`;
    }

    /** Medidor de porcentaje con tono automático. */
    export function meter(pct: number | null, tone?: string, width = 64): string {
      if (pct === null || pct === undefined) return '<span class="text-secondary small">Sin registro</span>';
      const p = Math.max(0, Math.min(100, Number(pct)));
      const cls = tone || (p < 86 ? 'is-err' : p < 92 ? 'is-warn' : 'is-pos');
      return `<span class="text-nowrap"><span class="ac-mono small">${p.toFixed(1)}%</span><span class="progress ac-meter ${cls}" style="width:${width}px" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><span class="progress-bar" style="width:${p}%"></span></span></span>`;
    }

    /** Cabecera de página: eyebrow, título, helper y acciones. */
    export function pageHead(opts: { eyebrow: string; title: string; helper?: string; actions?: string }): string {
      const helper = opts.helper ? `<p class="ac-helper">${esc(opts.helper)}</p>` : '';
      const actions = opts.actions ? `<div class="ac-page-actions">${opts.actions}</div>` : '';
      return `<div class="ac-page-head"><div class="ac-page-head-copy"><span class="ac-eyebrow">${esc(opts.eyebrow)}</span><h1 class="ac-page-title">${opts.title}</h1>${helper}</div>${actions}</div>`;
    }

    /** Estado vacío con icono, título, mensaje y acción. */
    export function empty(opts: { icon?: string; title: string; message?: string; action?: string }): string {
      const message = opts.message ? `<p class="ac-helper mb-0 mt-1">${esc(opts.message)}</p>` : '';
      return `<div class="ac-empty">${icon(opts.icon || 'file', 22)}<div><strong>${esc(opts.title)}</strong>${message}</div>${opts.action || ''}</div>`;
    }

    /** Alerta con icono según el tono. */
    export function alert(text: string, tone?: string): string {
      const iconName = tone === 'success' ? 'check-circle' : 'alert';
      return `<div class="alert ac-alert ac-alert--${tone || 'info'}" role="alert">${icon(iconName, 16)}<div>${text}</div></div>`;
    }

    /* ---------------------------------------------------------------- forms */
    export function spanClass(span?: number): string {
      const s = span || 3;
      return 'col-12 col-md-' + Math.min(12, Math.max(2, s * 2));
    }

    /** Campo de formulario: input, select, textarea, checkbox, checks o sección. */
    export function field(f: FieldOpt, value?: any): string {
      const id = `f_${f.name}_${Math.random().toString(36).slice(2, 7)}`;
      const req = f.required ? ' required' : '';
      const help = f.help ? `<div class="form-text">${esc(f.help)}</div>` : '';
      const label = `<label class="form-label" for="${id}">${esc(f.label)}${f.required ? ' <span class="ac-req">*</span>' : ''}</label>`;
      const labelBlock = `<label class="form-label d-block">${esc(f.label)}${f.required ? ' <span class="ac-req">*</span>' : ''}</label>`;

      if (f.type === 'section') {
        return `<div class="col-12"><hr class="ac-form-rule"><p class="ac-form-section">${esc(f.label)}</p></div>`;
      }

      if (f.type === 'select') {
        const opts = (f.options || []).map((o) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          return `<option value="${esc(v)}"${String(value) === String(v) ? ' selected' : ''}>${esc(l)}</option>`;
        }).join('');
        const placeholder = f.placeholder
          ? `<option value=""${value === '' || value === undefined || value === null ? ' selected' : ''}${f.required ? ' disabled' : ''}>${esc(f.placeholder)}</option>`
          : '';
        return `<div class="${spanClass(f.span)}">${label}<select class="form-select" id="${id}" name="${f.name}"${req}>${placeholder}${opts}</select>${help}</div>`;
      }

      if (f.type === 'textarea') {
        return `<div class="${spanClass(f.span)}">${label}<textarea class="form-control" id="${id}" name="${f.name}" rows="${f.rows || 3}"${req} placeholder="${esc(f.placeholder || '')}">${esc(value || '')}</textarea>${help}</div>`;
      }

      if (f.type === 'checkbox') {
        return `<div class="${spanClass(f.span)}"><div class="form-check ac-check"><input class="form-check-input" type="checkbox" id="${id}" name="${f.name}"${value ? ' checked' : ''}><label class="form-check-label" for="${id}">${esc(f.label)}</label></div>${help}</div>`;
      }

      if (f.type === 'checks') {
        const checks = (f.options || []).map((o, i) => {
          const v = typeof o === 'string' ? o : o.value;
          const l = typeof o === 'string' ? o : o.label;
          const checked = Array.isArray(value) && value.indexOf(v) !== -1;
          const cid = `${id}_${i}`;
          return `<div class="form-check form-check-inline ac-check"><input class="form-check-input" type="checkbox" id="${cid}" name="${f.name}" value="${esc(v)}"${checked ? ' checked' : ''}><label class="form-check-label" for="${cid}">${esc(l)}</label></div>`;
        }).join('');
        return `<div class="col-12">${labelBlock}<div class="d-flex flex-wrap gap-3">${checks}</div>${help}</div>`;
      }

      const type = f.type || 'text';
      const attrs = ` id="${id}" name="${f.name}"${req}${f.min !== undefined ? ` min="${f.min}"` : ''}${f.max !== undefined ? ` max="${f.max}"` : ''}${f.step !== undefined ? ` step="${f.step}"` : ''}${f.pattern ? ` pattern="${f.pattern}"` : ''}${f.autocomplete ? ` autocomplete="${f.autocomplete}"` : ''}${f.inputmode ? ` inputmode="${f.inputmode}"` : ''}${f.maxlength ? ` maxlength="${f.maxlength}"` : ''}${f.minlength ? ` minlength="${f.minlength}"` : ''}${f.disabled ? ' disabled' : ''}`;
      return `<div class="${spanClass(f.span)}">${label}<input class="form-control" type="${type}"${attrs} value="${esc(value === undefined || value === null ? '' : value)}" placeholder="${esc(f.placeholder || '')}">${help}</div>`;
    }

    /** Rejilla de campos a partir de FieldOpt[]. */
    export function formGrid(fields: FieldOpt[], values?: Record<string, any>): string {
      const v = values || {};
      return `<div class="row g-3">${fields.map((f) => field(f, v[f.name])).join('')}</div>`;
    }

    /** Lee un formulario nativo a un objeto plano (números, checks, radios). */
    export function readForm(form: HTMLFormElement): Record<string, any> {
      const data: Record<string, any> = {};
      const fd = new FormData(form);
      Array.prototype.forEach.call(form.elements, (el: HTMLInputElement) => {
        if (!el.name) return;
        const sameName = form.querySelectorAll(`[name="${el.name.replace(/"/g, '')}"]`);
        if (el.type === 'checkbox') {
          if (sameName.length > 1) data[el.name] = fd.getAll(el.name);
          else data[el.name] = el.checked;
        } else if (el.type === 'number') {
          data[el.name] = el.value === '' ? null : Number(el.value);
        } else if (el.type === 'radio') {
          if (el.checked) data[el.name] = el.value;
        } else {
          data[el.name] = String(fd.get(el.name) || '').trim();
        }
      });
      return data;
    }

    /* ---------------------------------------------------------------- modal */
    let modalEl: HTMLElement | null = null;
    let modalInstance: any = null;

    /** Abre un modal Bootstrap y devuelve el elemento. */
    export function openModal(opts: ModalOptions): HTMLElement {
      closeModal(true);
      const root = document.getElementById('modal-root');
      if (!root) throw new Error('modal-root no encontrado');
      const size = opts.size === 'sm' ? 'modal-sm' : opts.size === 'lg' ? 'modal-lg' : opts.size === 'xl' ? 'modal-xl' : '';
      const el = document.createElement('div');
      el.className = 'modal fade';
      el.tabIndex = -1;
      el.setAttribute('aria-hidden', 'true');
      el.setAttribute('aria-labelledby', 'ac-modal-title');
      el.innerHTML = `<div class="modal-dialog modal-dialog-centered modal-dialog-scrollable ${size}"><div class="modal-content"><div class="modal-header"><div><h2 class="modal-title h5" id="ac-modal-title">${esc(opts.title)}</h2>${opts.subtitle ? `<p class="ac-modal-sub mb-0">${esc(opts.subtitle)}</p>` : ''}</div><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Cerrar"></button></div><div class="modal-body">${opts.body}</div>${opts.footer ? `<div class="modal-footer">${opts.footer}</div>` : ''}</div></div>`;
      root.appendChild(el);

      const onClose = opts.onClose;
      el.addEventListener('hidden.bs.modal', () => {
        const silent = el.dataset.acSilent === '1';
        el.remove();
        if (modalEl === el) { modalEl = null; modalInstance = null; }
        if (!silent && onClose) onClose();
      });
      el.addEventListener('shown.bs.modal', () => {
        const focusable = el.querySelector<HTMLElement>('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button.btn-primary');
        if (focusable) focusable.focus();
      }, { once: true });

      modalEl = el;
      modalInstance = new bootstrap.Modal(el, { backdrop: true, keyboard: true });
      modalInstance.show();
      if (opts.onMount) opts.onMount(el);
      return el;
    }

    /** Cierra el modal actual; silencioso omite onClose. */
    export function closeModal(silent = false): void {
      if (!modalEl || !modalInstance) return;
      if (silent) modalEl.dataset.acSilent = '1';
      const inst = modalInstance;
      modalInstance = null;
      inst.hide();
    }

    /** Confirmación modal; resuelve true o false. */
    export function confirm(opts: { title: string; message: string; note?: string; confirmLabel?: string; tone?: string }): Promise<boolean> {
      return new Promise((resolve) => {
        let settled = false;
        const finish = (value: boolean): void => {
          if (settled) return;
          settled = true;
          resolve(value);
        };
        const el = openModal({
          title: opts.title,
          size: 'sm',
          body: `<p class="mb-0">${esc(opts.message)}</p>${opts.note ? `<div class="alert ac-alert ac-alert--warn mt-3 mb-0">${icon('alert', 16)}<div>${esc(opts.note)}</div></div>` : ''}`,
          footer: `<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">Cancelar</button><button type="button" class="btn ${opts.tone === 'danger' ? 'btn-danger' : 'btn-primary'}" id="ac-confirm-ok">${esc(opts.confirmLabel || 'Confirmar')}</button>`,
          onClose: () => finish(false)
        });
        const ok = el.querySelector<HTMLButtonElement>('#ac-confirm-ok');
        if (ok) ok.addEventListener('click', () => { finish(true); closeModal(); });
      });
    }

    /** Modal con formulario, validación nativa y submit. */
    export function formModal(opts: FormModalOptions): HTMLElement {
      const errorId = 'ac-form-error';
      const body = `${opts.note ? alert(opts.note, 'info') : ''}<form id="ac-form" novalidate>${opts.body !== undefined ? opts.body : formGrid(opts.fields || [], opts.values)}<div class="alert alert-danger ac-alert ac-alert--error d-none mt-3" id="${errorId}" role="alert"></div></form>`;
      const footer = `<button type="button" class="btn btn-outline-secondary" data-bs-dismiss="modal">${esc(opts.cancelLabel || 'Cancelar')}</button><button type="submit" class="btn btn-primary" form="ac-form">${icon(opts.submitIcon || 'check', 16)}<span>${esc(opts.submitLabel || 'Guardar')}</span></button>`;

      const el = openModal({
        title: opts.title,
        subtitle: opts.subtitle,
        size: opts.size || 'lg',
        body,
        footer,
        onClose: opts.onClose,
        onMount: (modal) => {
          const form = modal.querySelector<HTMLFormElement>('#ac-form');
          if (!form) return;
          const error = modal.querySelector<HTMLElement>('#' + errorId);
          form.addEventListener('submit', (e) => {
            e.preventDefault();
            if (error) { error.textContent = ''; error.classList.add('d-none'); }
            form.querySelectorAll('.is-invalid').forEach((n) => n.classList.remove('is-invalid'));
            if (!form.checkValidity()) {
              form.querySelectorAll(':invalid').forEach((n) => n.classList.add('is-invalid'));
              const first = form.querySelector<HTMLElement>(':invalid');
              if (first) first.focus();
              if (error) {
                error.textContent = 'Revisa los campos marcados: hay datos obligatorios o con formato inválido.';
                error.classList.remove('d-none');
              }
              return;
            }
            const data = readForm(form);
            const result = opts.onSubmit ? opts.onSubmit(data, form) : true;
            if (result === false) return;
            if (typeof result === 'string') {
              if (error) { error.textContent = result; error.classList.remove('d-none'); }
              return;
            }
            closeModal();
          });
          form.querySelectorAll<HTMLInputElement>('input, select, textarea').forEach((input) => {
            input.addEventListener('input', () => {
              if (input.classList.contains('is-invalid') && input.checkValidity()) input.classList.remove('is-invalid');
            });
          });
          if (opts.onMount) opts.onMount(modal, form);
        }
      });
      return el;
    }

    /* -------------------------------------------------------------- offcanvas */
    let drawerEl: HTMLElement | null = null;
    let drawerInstance: any = null;

    /** Abre un offcanvas lateral. */
    export function openDrawer(opts: DrawerOptions): HTMLElement {
      closeDrawer(true);
      const root = document.getElementById('drawer-root');
      if (!root) throw new Error('drawer-root no encontrado');
      const el = document.createElement('div');
      el.className = 'offcanvas offcanvas-end ac-drawer';
      el.tabIndex = -1;
      el.id = 'ac-drawer';
      el.setAttribute('aria-labelledby', 'ac-drawer-title');
      el.setAttribute('style', `--bs-offcanvas-width:min(${opts.wide ? '760px' : '560px'},100vw)`);
      el.innerHTML = `<div class="offcanvas-header"><div class="min-w-0"><h2 class="offcanvas-title h5" id="ac-drawer-title">${opts.titleHtml || esc(opts.title)}</h2>${opts.subtitle ? `<p class="ac-modal-sub mb-0">${esc(opts.subtitle)}</p>` : ''}</div><button type="button" class="btn-close" data-bs-dismiss="offcanvas" aria-label="Cerrar panel"></button></div><div class="offcanvas-body p-0"><div class="ac-drawer-content">${opts.body}</div></div>${opts.footer ? `<div class="ac-drawer-footer">${opts.footer}</div>` : ''}`;
      root.appendChild(el);

      const onClose = opts.onClose;
      el.addEventListener('hidden.bs.offcanvas', () => {
        const silent = el.dataset.acSilent === '1';
        el.remove();
        if (drawerEl === el) { drawerEl = null; drawerInstance = null; }
        if (!silent && onClose) onClose();
      });

      drawerEl = el;
      drawerInstance = new bootstrap.Offcanvas(el, { scroll: true, backdrop: true, keyboard: true });
      drawerInstance.show();
      if (opts.onMount) opts.onMount(el);
      return el;
    }

    /** Cierra el drawer actual. */
    export function closeDrawer(silent = false): void {
      if (!drawerEl || !drawerInstance) return;
      if (silent) drawerEl.dataset.acSilent = '1';
      const inst = drawerInstance;
      drawerInstance = null;
      inst.hide();
    }

    /** ¿Hay un drawer abierto? */
    export function drawerOpen(): boolean { return !!drawerEl; }

    /* ----------------------------------------------------------------- toast */
    export function toast(message: string, tone?: string): void {
      const root = document.getElementById('toast-root');
      if (!root) return;
      const el = document.createElement('div');
      el.className = 'toast ac-toast ac-toast--' + (tone || 'success');
      el.setAttribute('role', 'status');
      el.setAttribute('aria-live', 'polite');
      el.setAttribute('aria-atomic', 'true');
      el.innerHTML = `<div class="d-flex align-items-start"><div class="toast-body d-flex gap-2">${icon(tone === 'error' || tone === 'warning' ? 'alert' : 'check-circle', 17)}<span>${esc(message)}</span></div><button type="button" class="btn-close me-2 mt-2" data-bs-dismiss="toast" aria-label="Cerrar aviso"></button></div>`;
      root.appendChild(el);
      const t = new bootstrap.Toast(el, { delay: 4200, autohide: true });
      el.addEventListener('hidden.bs.toast', () => el.remove());
      t.show();
    }

    /* ------------------------------------------------------------------- csv */
    export function downloadCSV(filename: string, columns: { label: string; key?: string; value?: (row: any) => any }[], rows: any[]): void {
      const head = columns.map((c) => '"' + String(c.label).replace(/"/g, '""') + '"').join(',');
      const lines = rows.map((row) => columns.map((c) => {
        let v = c.value ? c.value(row) : row[c.key as string];
        if (v === null || v === undefined) v = '';
        return '"' + String(v).replace(/"/g, '""') + '"';
      }).join(','));
      const csv = '\ufeff' + [head].concat(lines).join('\r\n');
      downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    }

    /** Descarga un objeto como JSON. */
    export function downloadJSON(filename: string, data: any): void {
      downloadBlob(filename, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    }

    function downloadBlob(filename: string, blob: Blob): void {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    }

    /* ------------------------------------------------------------- fragments */
    export function table(head: string[], rows: string[][], opts?: { empty?: string; rowAttrs?: (i: number) => string; minWidth?: number }): string {
      const o = opts || {};
      if (!rows.length) return o.empty || empty({ title: 'Sin registros' });
      const minWidth = o.minWidth ? ` style="min-width:${o.minWidth}px"` : '';
      const thead = head.map((h) => `<th scope="col">${h}</th>`).join('');
      const tbody = rows
        .map((cells, i) => `<tr${o.rowAttrs ? ` ${o.rowAttrs(i)}` : ''}>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`)
        .join('');
      return `<div class="table-responsive"><table class="table table-striped table-hover align-middle ac-table"${minWidth}><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`;
    }

    /** Paginador con ventana de cinco páginas. */
    export function pager(page: number, pages: number, total: number): string {
      if (pages <= 1) return `<div class="ac-pager"><span class="small text-secondary">${fmtNum(total)} registros</span><span></span></div>`;
      const buttons: string[] = [];
      const start = Math.max(1, Math.min(page - 2, pages - 4));
      const end = Math.min(pages, start + 4);
      for (let p = start; p <= end; p++) {
        buttons.push(`<li class="page-item${p === page ? ' active' : ''}"><button type="button" class="page-link" data-page="${p}"${p === page ? ' aria-current="page"' : ''}>${p}</button></li>`);
      }
      const prev = `<li class="page-item${page <= 1 ? ' disabled' : ''}"><button type="button" class="page-link" data-page="${page - 1}" aria-label="Anterior">&laquo;</button></li>`;
      const next = `<li class="page-item${page >= pages ? ' disabled' : ''}"><button type="button" class="page-link" data-page="${page + 1}" aria-label="Siguiente">&raquo;</button></li>`;
      return `<div class="ac-pager"><span class="small text-secondary">${fmtNum(total)} registros · página ${page} de ${pages}</span><nav aria-label="Paginación"><ul class="pagination pagination-sm mb-0">${prev}${buttons.join('')}${next}</ul></nav></div>`;
    }

    /** Retrasa una función hasta que pasen ms sin llamadas. */
    export function debounce(fn: (...args: any[]) => void, ms = 220): (...args: any[]) => void {
      let timer: any = null;
      return function (this: any, ...args: any[]) {
        clearTimeout(timer);
        timer = setTimeout(() => fn.apply(this, args), ms);
      };
    }
  }
}
