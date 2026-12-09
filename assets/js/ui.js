"use strict";
/* Aula Control — capa de UI sobre Bootstrap 5: átomos, formularios, tablas,
 * modales, offcanvas y toasts.
 *
 * Contrato de escape: los helpers que reciben texto lo escapan con esc(); los
 * parámetros que terminan en Html (actions, footer, body) son HTML de confianza
 * y se insertan tal cual. En plantillas, `{{campo}}` escapa y `{{{campo}}}` es
 * esa misma confianza.
 * Sin dependencias: solo el bundle de Bootstrap (global) y el DOM.
 */
var AC;
(function (AC) {
    let UI;
    (function (UI) {
        /* ------------------------------------------------------------------ text */
        /* Mapa de escape que usa esc(); mantenerlo alineado con Tpl.esc. */
        const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
        /** Escapa texto para insertarlo en HTML. */
        function esc(value) {
            if (value === null || value === undefined)
                return '';
            return String(value).replace(/[&<>"']/g, (c) => ESC_MAP[c]);
        }
        UI.esc = esc;
        /** Número con separador de miles es-MX. */
        function fmtNum(n) {
            if (n === null || n === undefined || isNaN(Number(n)))
                return '—';
            return new Intl.NumberFormat('es-MX').format(Number(n));
        }
        UI.fmtNum = fmtNum;
        /** Moneda MXN sin decimales. */
        function fmtMoney(n) {
            if (n === null || n === undefined || isNaN(Number(n)))
                return '—';
            return new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 }).format(Number(n));
        }
        UI.fmtMoney = fmtMoney;
        /** Fecha larga es-MX (10 dic 2026). */
        function fmtDate(iso) {
            if (!iso)
                return '—';
            const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
            if (isNaN(d.getTime()))
                return '—';
            return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
        }
        UI.fmtDate = fmtDate;
        /** Fecha corta (10 dic). */
        function fmtDateShort(iso) {
            if (!iso)
                return '—';
            const d = new Date(String(iso).length === 10 ? iso + 'T12:00:00' : iso);
            if (isNaN(d.getTime()))
                return '—';
            return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' });
        }
        UI.fmtDateShort = fmtDateShort;
        /** Fecha y hora. */
        function fmtDateTime(iso) {
            if (!iso)
                return '—';
            const d = new Date(iso);
            if (isNaN(d.getTime()))
                return '—';
            return d.toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }) + ' · ' +
                d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' });
        }
        UI.fmtDateTime = fmtDateTime;
        /** Fecha de hoy en ISO (YYYY-MM-DD). */
        function hoyISO() {
            const d = new Date();
            return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
        }
        UI.hoyISO = hoyISO;
        /** Iniciales para el avatar. */
        function initials(nombre) {
            if (!nombre)
                return '?';
            const parts = String(nombre).trim().split(/\s+/);
            return (parts[0].charAt(0) + (parts.length > 1 ? parts[1].charAt(0) : '')).toUpperCase();
        }
        UI.initials = initials;
        /* ----------------------------------------------------------------- icons */
        function icon(name, size = 18, extraStyle) {
            const style = extraStyle ? ` style="${extraStyle}"` : '';
            return `<svg class="ac-icon" width="${size}" height="${size}" aria-hidden="true" focusable="false"${style}><use href="#i-${name}"></use></svg>`;
        }
        UI.icon = icon;
        /** Círculo con iniciales. */
        function avatar(nombre, cls = '') {
            return `<span class="ac-avatar ${cls}" aria-hidden="true">${esc(initials(nombre))}</span>`;
        }
        UI.avatar = avatar;
        /* ---------------------------------------------------------------- atoms */
        function badge(text, tone) {
            return `<span class="badge rounded-pill ac-badge ac-badge--${tone || 'gray'}">${esc(text)}</span>`;
        }
        UI.badge = badge;
        /** Badge con el tono que corresponde al estatus. */
        function estatusBadge(estatus) {
            const map = {
                'Activa': 'green', 'Activo': 'green', 'Confirmada': 'green', 'Pagado': 'green', 'Enviado': 'green',
                'Pendiente': 'amber', 'En revisión': 'blue', 'Baja temporal': 'amber',
                'Vencido': 'red', 'Suspendida': 'red', 'Inactivo': 'gray', 'Egresado': 'gray'
            };
            return badge(estatus || '—', map[estatus] || 'gray');
        }
        UI.estatusBadge = estatusBadge;
        /** Tarjeta KPI: etiqueta, valor, sub y delta. */
        function kpi(opts) {
            const clave = opts.key ? ' ac-kpi--key' : '';
            const texto = opts.text ? ' ac-kpi-value--text' : '';
            const delta = opts.delta ? `<span class="${opts.deltaClass || 'text-success'}">${esc(opts.delta)}</span>` : '';
            return `<div class="card ac-kpi${clave}"><div class="card-body"><span class="ac-eyebrow">${esc(opts.label)}</span><div class="ac-kpi-value${texto}">${opts.value}</div><div class="ac-kpi-meta"><span>${esc(opts.sub || '')}</span>${delta}</div></div></div>`;
        }
        UI.kpi = kpi;
        /** Medidor de porcentaje con tono automático. */
        function meter(pct, tone, width = 64) {
            if (pct === null || pct === undefined)
                return '<span class="text-secondary small">Sin registro</span>';
            const p = Math.max(0, Math.min(100, Number(pct)));
            const cls = tone || (p < 86 ? 'is-err' : p < 92 ? 'is-warn' : 'is-pos');
            return `<span class="text-nowrap"><span class="ac-mono small">${p.toFixed(1)}%</span><span class="progress ac-meter ${cls}" style="width:${width}px" role="progressbar" aria-valuenow="${Math.round(p)}" aria-valuemin="0" aria-valuemax="100"><span class="progress-bar" style="width:${p}%"></span></span></span>`;
        }
        UI.meter = meter;
        /** Cabecera de página: eyebrow, título, helper y acciones. */
        function pageHead(opts) {
            const helper = opts.helper ? `<p class="ac-helper">${esc(opts.helper)}</p>` : '';
            const actions = opts.actions ? `<div class="ac-page-actions">${opts.actions}</div>` : '';
            return `<div class="ac-page-head"><div class="ac-page-head-copy"><span class="ac-eyebrow">${esc(opts.eyebrow)}</span><h1 class="ac-page-title">${opts.title}</h1>${helper}</div>${actions}</div>`;
        }
        UI.pageHead = pageHead;
        /** Estado vacío con icono, título, mensaje y acción. */
        function empty(opts) {
            const message = opts.message ? `<p class="ac-helper mb-0 mt-1">${esc(opts.message)}</p>` : '';
            return `<div class="ac-empty">${icon(opts.icon || 'file', 22)}<div><strong>${esc(opts.title)}</strong>${message}</div>${opts.action || ''}</div>`;
        }
        UI.empty = empty;
        /** Alerta con icono según el tono. */
        function alert(text, tone) {
            const iconName = tone === 'success' ? 'check-circle' : 'alert';
            return `<div class="alert ac-alert ac-alert--${tone || 'info'}" role="alert">${icon(iconName, 16)}<div>${text}</div></div>`;
        }
        UI.alert = alert;
        /* ---------------------------------------------------------------- forms */
        function spanClass(span) {
            const s = span || 3;
            return 'col-12 col-md-' + Math.min(12, Math.max(2, s * 2));
        }
        UI.spanClass = spanClass;
        /** Campo de formulario: input, select, textarea, checkbox, checks o sección. */
        function field(f, value) {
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
        UI.field = field;
        /** Rejilla de campos a partir de FieldOpt[]. */
        function formGrid(fields, values) {
            const v = values || {};
            return `<div class="row g-3">${fields.map((f) => field(f, v[f.name])).join('')}</div>`;
        }
        UI.formGrid = formGrid;
        /** Lee un formulario nativo a un objeto plano (números, checks, radios). */
        function readForm(form) {
            const data = {};
            const fd = new FormData(form);
            Array.prototype.forEach.call(form.elements, (el) => {
                if (!el.name)
                    return;
                const sameName = form.querySelectorAll(`[name="${el.name.replace(/"/g, '')}"]`);
                if (el.type === 'checkbox') {
                    if (sameName.length > 1)
                        data[el.name] = fd.getAll(el.name);
                    else
                        data[el.name] = el.checked;
                }
                else if (el.type === 'number') {
                    data[el.name] = el.value === '' ? null : Number(el.value);
                }
                else if (el.type === 'radio') {
                    if (el.checked)
                        data[el.name] = el.value;
                }
                else {
                    data[el.name] = String(fd.get(el.name) || '').trim();
                }
            });
            return data;
        }
        UI.readForm = readForm;
        /* ---------------------------------------------------------------- modal */
        let modalEl = null;
        let modalInstance = null;
        /** Abre un modal Bootstrap y devuelve el elemento. */
        function openModal(opts) {
            closeModal(true);
            const root = document.getElementById('modal-root');
            if (!root)
                throw new Error('modal-root no encontrado');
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
                if (modalEl === el) {
                    modalEl = null;
                    modalInstance = null;
                }
                if (!silent && onClose)
                    onClose();
            });
            el.addEventListener('shown.bs.modal', () => {
                const focusable = el.querySelector('input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), button.btn-primary');
                if (focusable)
                    focusable.focus();
            }, { once: true });
            modalEl = el;
            modalInstance = new bootstrap.Modal(el, { backdrop: true, keyboard: true });
            modalInstance.show();
            if (opts.onMount)
                opts.onMount(el);
            return el;
        }
        UI.openModal = openModal;
        /** Cierra el modal actual; silencioso omite onClose. */
        function closeModal(silent = false) {
            if (!modalEl || !modalInstance)
                return;
            if (silent)
                modalEl.dataset.acSilent = '1';
            const inst = modalInstance;
            modalInstance = null;
            inst.hide();
        }
        UI.closeModal = closeModal;
        /** Confirmación modal; resuelve true o false. */
        function confirm(opts) {
            return new Promise((resolve) => {
                let settled = false;
                const finish = (value) => {
                    if (settled)
                        return;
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
                const ok = el.querySelector('#ac-confirm-ok');
                if (ok)
                    ok.addEventListener('click', () => { finish(true); closeModal(); });
            });
        }
        UI.confirm = confirm;
        /** Modal con formulario, validación nativa y submit. */
        function formModal(opts) {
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
                    const form = modal.querySelector('#ac-form');
                    if (!form)
                        return;
                    const error = modal.querySelector('#' + errorId);
                    form.addEventListener('submit', (e) => {
                        e.preventDefault();
                        if (error) {
                            error.textContent = '';
                            error.classList.add('d-none');
                        }
                        form.querySelectorAll('.is-invalid').forEach((n) => n.classList.remove('is-invalid'));
                        if (!form.checkValidity()) {
                            form.querySelectorAll(':invalid').forEach((n) => n.classList.add('is-invalid'));
                            const first = form.querySelector(':invalid');
                            if (first)
                                first.focus();
                            if (error) {
                                error.textContent = 'Revisa los campos marcados: hay datos obligatorios o con formato inválido.';
                                error.classList.remove('d-none');
                            }
                            return;
                        }
                        const data = readForm(form);
                        const result = opts.onSubmit ? opts.onSubmit(data, form) : true;
                        if (result === false)
                            return;
                        if (typeof result === 'string') {
                            if (error) {
                                error.textContent = result;
                                error.classList.remove('d-none');
                            }
                            return;
                        }
                        closeModal();
                    });
                    form.querySelectorAll('input, select, textarea').forEach((input) => {
                        input.addEventListener('input', () => {
                            if (input.classList.contains('is-invalid') && input.checkValidity())
                                input.classList.remove('is-invalid');
                        });
                    });
                    if (opts.onMount)
                        opts.onMount(modal, form);
                }
            });
            return el;
        }
        UI.formModal = formModal;
        /* -------------------------------------------------------------- offcanvas */
        let drawerEl = null;
        let drawerInstance = null;
        /** Abre un offcanvas lateral. */
        function openDrawer(opts) {
            closeDrawer(true);
            const root = document.getElementById('drawer-root');
            if (!root)
                throw new Error('drawer-root no encontrado');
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
                if (drawerEl === el) {
                    drawerEl = null;
                    drawerInstance = null;
                }
                if (!silent && onClose)
                    onClose();
            });
            drawerEl = el;
            drawerInstance = new bootstrap.Offcanvas(el, { scroll: true, backdrop: true, keyboard: true });
            drawerInstance.show();
            if (opts.onMount)
                opts.onMount(el);
            return el;
        }
        UI.openDrawer = openDrawer;
        /** Cierra el drawer actual. */
        function closeDrawer(silent = false) {
            if (!drawerEl || !drawerInstance)
                return;
            if (silent)
                drawerEl.dataset.acSilent = '1';
            const inst = drawerInstance;
            drawerInstance = null;
            inst.hide();
        }
        UI.closeDrawer = closeDrawer;
        /** ¿Hay un drawer abierto? */
        function drawerOpen() { return !!drawerEl; }
        UI.drawerOpen = drawerOpen;
        /* ----------------------------------------------------------------- toast */
        function toast(message, tone) {
            const root = document.getElementById('toast-root');
            if (!root)
                return;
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
        UI.toast = toast;
        /* ------------------------------------------------------------------- csv */
        function downloadCSV(filename, columns, rows) {
            const head = columns.map((c) => '"' + String(c.label).replace(/"/g, '""') + '"').join(',');
            const lines = rows.map((row) => columns.map((c) => {
                let v = c.value ? c.value(row) : row[c.key];
                if (v === null || v === undefined)
                    v = '';
                return '"' + String(v).replace(/"/g, '""') + '"';
            }).join(','));
            const csv = '\ufeff' + [head].concat(lines).join('\r\n');
            downloadBlob(filename, new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
        }
        UI.downloadCSV = downloadCSV;
        /** Descarga un objeto como JSON. */
        function downloadJSON(filename, data) {
            downloadBlob(filename, new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
        }
        UI.downloadJSON = downloadJSON;
        function downloadBlob(filename, blob) {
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
        function table(head, rows, opts) {
            const o = opts || {};
            if (!rows.length)
                return o.empty || empty({ title: 'Sin registros' });
            const minWidth = o.minWidth ? ` style="min-width:${o.minWidth}px"` : '';
            const thead = head.map((h) => `<th scope="col">${h}</th>`).join('');
            const tbody = rows
                .map((cells, i) => `<tr${o.rowAttrs ? ` ${o.rowAttrs(i)}` : ''}>${cells.map((c) => `<td>${c}</td>`).join('')}</tr>`)
                .join('');
            return `<div class="table-responsive"><table class="table table-striped table-hover align-middle ac-table"${minWidth}><thead><tr>${thead}</tr></thead><tbody>${tbody}</tbody></table></div>`;
        }
        UI.table = table;
        /** Paginador con ventana de cinco páginas. */
        function pager(page, pages, total) {
            if (pages <= 1)
                return `<div class="ac-pager"><span class="small text-secondary">${fmtNum(total)} registros</span><span></span></div>`;
            const buttons = [];
            const start = Math.max(1, Math.min(page - 2, pages - 4));
            const end = Math.min(pages, start + 4);
            for (let p = start; p <= end; p++) {
                buttons.push(`<li class="page-item${p === page ? ' active' : ''}"><button type="button" class="page-link" data-page="${p}"${p === page ? ' aria-current="page"' : ''}>${p}</button></li>`);
            }
            const prev = `<li class="page-item${page <= 1 ? ' disabled' : ''}"><button type="button" class="page-link" data-page="${page - 1}" aria-label="Anterior">&laquo;</button></li>`;
            const next = `<li class="page-item${page >= pages ? ' disabled' : ''}"><button type="button" class="page-link" data-page="${page + 1}" aria-label="Siguiente">&raquo;</button></li>`;
            return `<div class="ac-pager"><span class="small text-secondary">${fmtNum(total)} registros · página ${page} de ${pages}</span><nav aria-label="Paginación"><ul class="pagination pagination-sm mb-0">${prev}${buttons.join('')}${next}</ul></nav></div>`;
        }
        UI.pager = pager;
        /** Retrasa una función hasta que pasen ms sin llamadas. */
        function debounce(fn, ms = 220) {
            let timer = null;
            return function (...args) {
                clearTimeout(timer);
                timer = setTimeout(() => fn.apply(this, args), ms);
            };
        }
        UI.debounce = debounce;
    })(UI = AC.UI || (AC.UI = {}));
})(AC || (AC = {}));
