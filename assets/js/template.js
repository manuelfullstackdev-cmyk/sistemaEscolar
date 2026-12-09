"use strict";
/* Aula Control — motor de plantillas HTML mínimo, sin dependencias.
 *
 * Sintaxis:
 *   {{campo}}              valor escapado (seguro por defecto)
 *   {{{campo}}}            HTML de confianza (iconos, badges ya escapados)
 *   {{#if campo}}…{{else}}…{{/if}}
 *   {{#each lista}}…{{/each}}   con {{@index}}, {{@first}}, {{@last}}, {{this}}, {{../campo}}
 *
 * Las plantillas viven en src/views/*.html y build/templates.mjs las inlinea
 * en assets/js/templates.js. No hay fetch: la app abre con doble clic.
 */
var AC;
(function (AC) {
    /* Escape mínimo de HTML: una sola pasada por carácter especial. */
    const TPL_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    function escTpl(value) {
        if (value === null || value === undefined)
            return '';
        return String(value).replace(/[&<>"']/g, (c) => TPL_ESC[c]);
    }
    function parseTpl(src) {
        const root = [];
        const stack = [];
        let buf = '';
        let i = 0;
        const target = () => {
            if (!stack.length)
                return root;
            const top = stack[stack.length - 1];
            return top.inAlt ? top.node.alt : top.node.body;
        };
        const flush = () => {
            if (buf) {
                target().push({ kind: 'text', text: buf });
                buf = '';
            }
        };
        const variable = (expr, raw) => {
            const parts = expr.split('|').map((p) => p.trim());
            return { kind: 'var', path: parts[0], raw, filters: parts.slice(1).filter((p) => !!p) };
        };
        while (i < src.length) {
            const open = src.indexOf('{{', i);
            if (open === -1) {
                buf += src.slice(i);
                break;
            }
            buf += src.slice(i, open);
            if (src.charAt(open + 2) === '{') {
                const close = src.indexOf('}}}', open + 3);
                if (close === -1)
                    throw new Error('Plantilla: "{{{" sin cerrar');
                flush();
                target().push(variable(src.slice(open + 3, close).trim(), true));
                i = close + 3;
                continue;
            }
            const close = src.indexOf('}}', open + 2);
            if (close === -1)
                throw new Error('Plantilla: "{{" sin cerrar');
            const tag = src.slice(open + 2, close).trim();
            flush();
            if (tag.charAt(0) === '#') {
                const match = /^#(if|each)\s+(.+)$/.exec(tag);
                if (!match)
                    throw new Error('Plantilla: bloque no reconocido "' + tag + '"');
                const node = { kind: match[1], path: match[2].trim(), body: [], alt: [] };
                target().push(node);
                stack.push({ kind: node.kind, node, inAlt: false });
            }
            else if (tag === 'else') {
                if (!stack.length)
                    throw new Error('Plantilla: "{{else}}" fuera de un bloque');
                stack[stack.length - 1].inAlt = true;
            }
            else if (tag === '/if' || tag === '/each') {
                const top = stack.pop();
                if (!top || '/' + top.kind !== tag)
                    throw new Error('Plantilla: cierre "' + tag + '" no coincide');
            }
            else {
                target().push(variable(tag, false));
            }
            i = close + 2;
        }
        flush();
        if (stack.length)
            throw new Error('Plantilla: bloque "{{#' + stack[stack.length - 1].kind + '}}" sin cerrar');
        return root;
    }
    function lookupTpl(stack, path) {
        let idx = stack.length - 1;
        let p = path;
        while (p.indexOf('../') === 0) {
            idx -= 1;
            p = p.slice(3);
        }
        if (idx < 0)
            return undefined;
        let cur = stack[idx];
        if (p === '' || p === '.' || p === 'this') {
            return (cur && typeof cur === 'object' && '__value' in cur) ? cur.__value : cur;
        }
        const parts = p.split('.');
        for (let k = 0; k < parts.length; k++) {
            if (cur === null || cur === undefined)
                return undefined;
            cur = cur[parts[k]];
        }
        return cur;
    }
    function truthyTpl(value) {
        if (Array.isArray(value))
            return value.length > 0;
        return !!value;
    }
    function renderTpl(nodes, stack, out) {
        for (let n = 0; n < nodes.length; n++) {
            const node = nodes[n];
            if (node.kind === 'text') {
                out.push(node.text);
                continue;
            }
            if (node.kind === 'var') {
                let value = lookupTpl(stack, node.path);
                for (let f = 0; f < node.filters.length; f++) {
                    const name = node.filters[f];
                    const filter = Tpl.filters[name];
                    if (!filter)
                        throw new Error('Plantilla: filtro desconocido "' + name + '"');
                    value = filter(value);
                }
                out.push(node.raw ? (value === null || value === undefined ? '' : String(value)) : escTpl(value));
                continue;
            }
            if (node.kind === 'if') {
                renderTpl(truthyTpl(lookupTpl(stack, node.path)) ? node.body : node.alt, stack, out);
                continue;
            }
            const list = lookupTpl(stack, node.path);
            if (Array.isArray(list) && list.length) {
                for (let k = 0; k < list.length; k++) {
                    stack.push(eachScope(list[k], k, list.length));
                    renderTpl(node.body, stack, out);
                    stack.pop();
                }
            }
            else {
                renderTpl(node.alt, stack, out);
            }
        }
    }
    function eachScope(item, index, total) {
        const scope = (item !== null && typeof item === 'object') ? Object.create(item) : {};
        scope['@index'] = index;
        scope['@first'] = index === 0;
        scope['@last'] = index === total - 1;
        if (item === null || typeof item !== 'object')
            scope.__value = item;
        return scope;
    }
    let Tpl;
    (function (Tpl) {
        const cache = {};
        /** Filtros disponibles: {{monto | money}}, {{vencimiento | date}}, {{{estatus | badge}}}. */
        Tpl.filters = {
            money: (v) => AC.UI.fmtMoney(Number(v)),
            num: (v) => AC.UI.fmtNum(Number(v)),
            date: (v) => AC.UI.fmtDate(v === null || v === undefined ? '' : String(v)),
            dateShort: (v) => AC.UI.fmtDateShort(v === null || v === undefined ? '' : String(v)),
            badge: (v) => AC.UI.estatusBadge(v === null || v === undefined ? '' : String(v)),
            decimal: (v) => {
                if (v === null || v === undefined || v === '' || isNaN(Number(v)))
                    return '—';
                return Number(v).toFixed(1);
            },
            upper: (v) => (v === null || v === undefined ? '' : String(v)).toUpperCase()
        };
        /** Registra un filtro propio (p. ej. desde una vista de dominio). */
        function filter(name, fn) {
            Tpl.filters[name] = fn;
        }
        Tpl.filter = filter;
        /** ¿Existe la plantilla generada? */
        function has(name) {
            return !!AC.Templates && Object.prototype.hasOwnProperty.call(AC.Templates, name);
        }
        Tpl.has = has;
        /** Renderiza una plantilla por nombre con un modelo. */
        function render(name, data) {
            if (!has(name))
                throw new Error('Plantilla no encontrada: "' + name + '". Ejecuta "npm run templates".');
            const source = AC.Templates[name];
            if (!cache[name])
                cache[name] = parseTpl(source);
            const out = [];
            renderTpl(cache[name], [data || {}], out);
            return out.join('');
        }
        Tpl.render = render;
        /** Escape HTML para valores interpolados. */
        function esc(value) { return escTpl(value); }
        Tpl.esc = esc;
        /** Nombres de plantillas disponibles, ordenados. */
        function names() {
            return AC.Templates ? Object.keys(AC.Templates).sort() : [];
        }
        Tpl.names = names;
    })(Tpl = AC.Tpl || (AC.Tpl = {}));
    /** Atajo: `tpl('finanzas', datos)` dentro de cualquier vista. */
    function tpl(name, data) {
        return Tpl.render(name, data);
    }
    AC.tpl = tpl;
})(AC || (AC = {}));
