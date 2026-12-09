"use strict";
/* Aula Control — gráficas SVG sin dependencias.
 *
 * Cada función es pura: mismo input → mismo markup, sin tocar DOM ni Store.
 * Devuelve un string SVG listo para insertar en una tarjeta.
 * La accesibilidad va dentro del SVG: role="img" + aria-label, y <title> en los
 * puntos de la línea para el detalle por valor.
 */
var AC;
(function (AC) {
    let Charts;
    (function (Charts) {
        function esc(s) {
            return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
        }
        /** Barras horizontales con etiqueta, barra de progreso y valor formateado. */
        function bars(items, opts) {
            const o = opts || {};
            const max = o.max || Math.max(...items.map((i) => Number(i.value) || 0), 1);
            const fmt = o.format || ((v) => String(v));
            if (!items.length)
                return '<p class="text-secondary small mb-0">Sin datos para mostrar.</p>';
            const filas = items.map((item) => {
                const pct = max ? Math.max(0, Math.min(100, (Number(item.value) / max) * 100)) : 0;
                const tone = item.tone === 'warn' ? ' is-warn' : item.tone === 'error' ? ' is-err' : item.tone === 'alt' ? ' is-alt' : '';
                return `<div class="ac-bar-row"><span class="ac-bar-label" title="${esc(item.label)}">${esc(item.label)}</span><span class="progress ac-bar-track" role="progressbar" aria-label="${esc(item.label)}" aria-valuenow="${Math.round(pct)}" aria-valuemin="0" aria-valuemax="100"><span class="progress-bar${tone}" style="width:${pct.toFixed(1)}%"></span></span><span class="ac-bar-value">${esc(fmt(item.value))}</span></div>`;
            }).join('');
            return `<div class="ac-bars">${filas}</div>`;
        }
        Charts.bars = bars;
        /** Serie de líneas con rejilla, umbral opcional y área tenue. */
        function line(opts) {
            const labels = opts.labels;
            const series = opts.series;
            const min = opts.min !== undefined ? opts.min : 0;
            const max = opts.max !== undefined ? opts.max : 100;
            const W = 660, H = 250;
            const padL = 38, padR = 10, padT = 14, padB = 30;
            const plotW = W - padL - padR;
            const plotH = H - padT - padB;
            const n = labels.length;
            const span = max - min || 1;
            const x = (i) => padL + (n <= 1 ? plotW / 2 : (i * plotW) / (n - 1));
            const y = (v) => padT + plotH - ((v - min) / span) * plotH;
            let grid = '';
            for (let t = 0; t <= 4; t++) {
                const val = min + (span * t) / 4;
                const gy = y(val);
                grid += `<line x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}" stroke="#e0e0e0" stroke-width="1"/><text x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="9" fill="#525252">${esc(String(Math.round(val)))}</text>`;
            }
            let xLabels = '';
            const step = n > 8 ? Math.ceil(n / 7) : 1;
            labels.forEach((lab, i) => {
                if (i % step !== 0 && i !== n - 1)
                    return;
                xLabels += `<text x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="middle" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="#525252">${esc(lab)}</text>`;
            });
            let threshold = '';
            if (opts.threshold && opts.threshold.value >= min && opts.threshold.value <= max) {
                const ty = y(opts.threshold.value);
                threshold = `<line x1="${padL}" y1="${ty.toFixed(1)}" x2="${W - padR}" y2="${ty.toFixed(1)}" stroke="#8d8d8d" stroke-width="1" stroke-dasharray="4 4"/><text x="${W - padR}" y="${(ty - 5).toFixed(1)}" text-anchor="end" font-family="IBM Plex Mono, monospace" font-size="8.5" fill="#525252">${esc(opts.threshold.label)}</text>`;
            }
            const paths = series.map((s, si) => {
                const pts = s.values
                    .map((v, i) => (v === null || v === undefined ? null : { x: x(i), y: y(v), v }))
                    .filter((p) => p !== null);
                if (!pts.length)
                    return '';
                const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
                let area = '';
                if (si === 0 && opts.area !== false) {
                    area = `<path d="${d} L${pts[pts.length - 1].x.toFixed(1)} ${padT + plotH} L${pts[0].x.toFixed(1)} ${padT + plotH} Z" fill="${s.color}" opacity="0.07"/>`;
                }
                const dots = pts
                    .map((p) => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6" fill="#fff" stroke="${s.color}" stroke-width="1.6"><title>${esc(`${s.name}: ${p.v}`)}</title></circle>`)
                    .join('');
                return `${area}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>${dots}`;
            }).join('');
            return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(opts.ariaLabel || 'Gráfico de líneas')}" preserveAspectRatio="xMidYMid meet">${grid}${threshold}${paths}${xLabels}</svg>`;
        }
        Charts.line = line;
        /** Dona de un valor de 0 a 100 con etiqueta central. */
        function ring(opts) {
            const pct = Math.max(0, Math.min(100, Number(opts.value) || 0));
            const color = opts.color || '#0f62fe';
            const r = 46;
            const c = 2 * Math.PI * r;
            const dash = (pct / 100) * c;
            const label = opts.label !== undefined ? opts.label : `${pct}%`;
            return `<div class="ac-donut-wrap"><svg class="ac-donut" viewBox="0 0 120 120" role="img" aria-label="${esc(`${opts.ariaLabel || 'Indicador'}: ${pct}%`)}"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#e0e0e0" stroke-width="10"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${color}" stroke-width="10" stroke-dasharray="${dash.toFixed(1)} ${(c - dash).toFixed(1)}" stroke-linecap="butt" transform="rotate(-90 60 60)"/><text x="60" y="58" text-anchor="middle" class="ac-donut-center" fill="#161616">${esc(label)}</text><text x="60" y="74" text-anchor="middle" class="ac-donut-sub">${esc(opts.sub || '')}</text></svg></div>`;
        }
        Charts.ring = ring;
        /** Barra segmentada de una distribución. */
        function stacked(segments, ariaLabel) {
            const total = segments.reduce((a, s) => a + s.value, 0) || 1;
            const bar = segments
                .map((s) => `<span title="${esc(`${s.label}: ${s.value}`)}" style="width:${((s.value / total) * 100).toFixed(1)}%;background:${s.color}"></span>`)
                .join('');
            return `<div class="ac-stacked" role="img" aria-label="${esc(ariaLabel || 'Distribución')}">${bar}</div>`;
        }
        Charts.stacked = stacked;
    })(Charts = AC.Charts || (AC.Charts = {}));
})(AC || (AC = {}));
