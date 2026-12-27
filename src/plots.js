/* Figures as standalone SVG, so what is on screen is what gets saved. */
(function (root) {
'use strict';
const C = root.Core, FONT = 'Helvetica, Arial, sans-serif';
/* One colour per event and per side, everywhere. Seizures are always red. theme() swaps the day and night sets. */
const DAY = { INK: '#202532', SOFT: '#4a5363', AXIS: '#5b6474', PAPER: '#ffffff', TRACK: '#eff2f7', NIGHT: '#e3e7ef', WEDGE: '#c9d1d9', MARK: '#12395b', GRID: '#9aa3b2', REST: '#8a93a3', STIM: '#c58a1c', SEIZURE: '#c0392b', LEFT: '#2b4a8b', RIGHT: '#2f8f6b', EVENT: ['#3d6fa5', '#d39b2f', '#7b5ea7', '#5b8f3f', '#3a9b98', '#8a6d5b'] };
const DARK = { INK: '#f1f2ef', SOFT: '#c3c9d6', AXIS: '#8f99ab', PAPER: '#1b1d26', TRACK: '#262a37', NIGHT: '#2e3343', WEDGE: '#434a5e', MARK: '#a9c4ff', GRID: '#667080', REST: '#9aa3b4', STIM: '#e3ad45', SEIZURE: '#ee6c5e', LEFT: '#86a9f0', RIGHT: '#5fcb9e', EVENT: ['#6fa8e0', '#e6b650', '#b195e0', '#8fc56f', '#5fc7c3', '#c2a08c'] };
let INK, SOFT, AXIS, PAPER, TRACK, NIGHT, WEDGE, MARK, GRID, REST, STIM, SEIZURE, EVENT; const SIDE = {};
function theme(dark) { const t = dark ? DARK : DAY; ({ INK, SOFT, AXIS, PAPER, TRACK, NIGHT, WEDGE, MARK, GRID, REST, STIM, SEIZURE, EVENT } = t); SIDE.Left = t.LEFT; SIDE.Right = t.RIGHT; } theme(false);
const PARULA = [[62, 38, 168], [71, 82, 244], [46, 135, 247], [18, 177, 214], [55, 200, 151], [170, 199, 57], [254, 195, 56], [249, 251, 21]];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const r1 = v => Math.round(v * 10) / 10;
function ticks(lo, hi, n = 5) { const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(m => m * p).find(s => s >= raw) || raw, out = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(Math.abs(v) < step / 1e6 ? 0 : v); return out; }
const label = v => Math.abs(v) >= 1e4 ? (v / 1e3).toFixed(0) + 'k' : String(+v.toPrecision(4));
const text = (x, y, s, o = {}) => `<text x="${r1(x)}" y="${r1(y)}" font-size="${o.size || 14}" text-anchor="${o.anchor || 'middle'}" fill="${o.fill || INK}"${o.weight ? ` font-weight="${o.weight}"` : ''}${o.rotate ? ` transform="rotate(${o.rotate} ${r1(x)} ${r1(y)})"` : ''}>${esc(s)}</text>`;
const wrap = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${Math.round(w)} ${Math.round(h)}" width="${Math.round(w)}" height="${Math.round(h)}" font-family="${FONT}"><rect width="100%" height="100%" fill="${PAPER}"/>${body}</svg>`;
let ids = 0;
function axes(b, o) {
  const [x0, x1] = o.xlim, [y0, y1] = o.ylim, X = v => b.x + (v - x0) / (x1 - x0) * b.w, Y = v => b.y + b.h - (v - y0) / (y1 - y0) * b.h, id = 'c' + (++ids); let under = '', over = '';
  const xt = o.xticks || ticks(x0, x1, Math.max(3, Math.min(8, b.w / 80))).map(v => [v, label(v)]), yt = o.yticks || ticks(y0, y1, Math.max(b.h / 40, Math.min(5, b.h / 26))).map(v => [v, label(v)]);
  over += `<rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}" fill="none" stroke="${AXIS}" stroke-width=".8"/>`;
  for (const [v, s] of xt) over += `<path d="M${r1(X(v))} ${r1(b.y + b.h)}v-4" stroke="${AXIS}" stroke-width=".8"/>` + text(X(v), b.y + b.h + 19, s);
  if (!o.noY) for (const [v, s] of yt) over += `<path d="M${r1(b.x)} ${r1(Y(v))}h4" stroke="${AXIS}" stroke-width=".8"/>` + text(b.x - 7, Y(v) + 5, s, { anchor: 'end' });
  if (o.title) over += text(b.x + b.w / 2, b.y - 10, o.title);
  if (o.xlabel) over += text(b.x + b.w / 2, b.y + b.h + 40, o.xlabel, { fill: SOFT });
  if (o.ylabel) over += text(b.x - 56, b.y + b.h / 2, o.ylabel, { fill: SOFT, rotate: -90 });
  return { X, Y, b, add: s => { under += s; }, top: s => { over += s; }, out: () => `<defs><clipPath id="${id}"><rect x="${r1(b.x)}" y="${r1(b.y)}" width="${r1(b.w)}" height="${r1(b.h)}"/></clipPath></defs><g clip-path="url(#${id})">${under}</g>${over}` };
}
function path(a, xs, ys, style, maxGap = Infinity) { let d = '', pen = false, prev = 0; for (let i = 0; i < xs.length; i++) { if (!Number.isFinite(ys[i])) { pen = false; continue; } if (pen && xs[i] - prev > maxGap) pen = false; d += `${pen ? 'L' : 'M'}${r1(a.X(xs[i]))} ${r1(a.Y(ys[i]))}`; pen = true; prev = xs[i]; } return `<path d="${d}" fill="none" ${style}/>`; }
function band(a, xs, m, s, style, maxGap = Infinity) { let out = '', seg = []; const flush = () => { if (seg.length > 1) out += `<path d="M${seg.map(i => `${r1(a.X(xs[i]))} ${r1(a.Y(m[i] + s[i]))}`).join('L')}L${[...seg].reverse().map(i => `${r1(a.X(xs[i]))} ${r1(a.Y(m[i] - s[i]))}`).join('L')}Z" ${style}/>`; seg = []; }; xs.forEach((x, i) => { if (!Number.isFinite(s[i]) || !Number.isFinite(m[i])) return flush(); if (seg.length && x - xs[seg[seg.length - 1]] > maxGap) flush(); seg.push(i); }); flush(); return out; }
function key(a, entries, right = true) {
  const w = Math.max(...entries.map(e => e[0].length)) * 7.3 + 38, h = entries.length * 19 + 8, x = right ? a.b.x + a.b.w - w - 6 : a.b.x + 6, y = a.b.y + 6;
  a.top(`<rect x="${r1(x)}" y="${y}" width="${r1(w)}" height="${h}" fill="${PAPER}" fill-opacity=".9"/>` + entries.map(([s, c, kind], i) => (kind === 'box' ? `<rect x="${r1(x + 5)}" y="${y + 9 + i * 19}" width="18" height="10" fill="${c}" stroke="#000" stroke-width=".6"/>` : `<path d="M${r1(x + 5)} ${y + 14 + i * 19}h18" stroke="${c}" stroke-width="2.4"/>`) + text(x + 28, y + 19 + i * 19, s, { anchor: 'start' })).join(''));
}
const empty = (w, message) => wrap(w, 90, text(w / 2, 48, message, { fill: SOFT }));
const sides = rec => C.SIDES.filter(s => rec.trend[s]);
const colorOf = names => { let i = 0; return new Map(names.map(n => [n, /seiz|gtc|ictal/i.test(n) && !/after|post|pre|no\b/i.test(n) ? SEIZURE : EVENT[i++ % EVENT.length]])); };

/* Clock times, with the date at midnight. */
function clockTicks(lim, start, clock, at, W) {
  const a = clock(start + lim[0] * 864e5), b = clock(start + lim[1] * 864e5), step = [1 / 6, .5, 1, 3, 6, 12, 24, 48, 72, 168].find(h => (b - a) / 36e5 / h <= (W - 86) / 70) * 36e5 || 864e5, out = [];
  for (let l = Math.ceil(a / step) * step; l <= b; l += step) { const d = new Date(l); out.push([at(l), l % 864e5 ? d.toISOString().slice(11, 16) : d.toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric' })]); }
  return out.filter(t => t[0] >= lim[0] && t[0] <= lim[1]);
}
function timeline(rec, W, o) {
  const S = sides(rec); if (!S.length) return { svg: empty(W, 'No long-term band power') };
  const H = o.height || 262, start = Math.min(...S.map(s => rec.trend[s].t[0])), end = Math.max(...S.map(s => rec.trend[s].t.at(-1))), lim = o.zoom || [0, (end - start) / 864e5], short = lim[1] - lim[0] <= 3 || !!o.zoom && lim[1] - lim[0] < (end - start) / 864e5 - 1e-6, names = C.eventNames(rec), col = colorOf(names), inside = rec.events.filter(e => e.t >= start && e.t <= end && !o.hide.has(e.name)); let body = '';
  const at = local => { const guess = local - (o.clock(start) - start); return (local - (o.clock(guess) - guess) - start) / 864e5; };
  S.forEach((s, i) => {
    const d = C.timeline(rec, s), x = d.t.map(t => (t - start) / 864e5), seen = d.lfp.filter((_, j) => x[j] >= lim[0] && x[j] <= lim[1]), [lo, hi] = C.extent(seen.some(Number.isFinite) ? seen : d.lfp), pad = (hi - lo) * .04 || 1, hz = (rec.sensing[s] || {}).hz, last = i === S.length - 1;
    const a = axes({ x: 74, y: 28 + i * H, w: W - 86, h: H - 62 }, { xlim: lim, ylim: [Math.max(0, lo - pad), hi + pad], xlabel: last ? (short ? (lim[1] - lim[0] <= 3 ? 'Local time' : 'Date') : 'Days from start') : '', xticks: short ? clockTicks(lim, start, o.clock, at, W) : null, ylabel: 'Band power', title: `${s}${hz ? `, ${hz.toFixed(1)} ± 2.5 Hz` : ''}` }), span = (lim[1] - lim[0]) * 864e5, y0 = a.b.y, y1 = r1(a.b.y + a.b.h);
    if (span < 90 * 864e5) for (let day = Math.floor(o.clock(start + lim[0] * 864e5) / 864e5); ; day++) { const hour = h => at(day * 864e5 + h * 36e5), p = hour(N0 > N1 ? N0 - 24 : N0), q = hour(N1), v = hour(0); if (p > lim[1]) break; const l = Math.max(p, lim[0]), m = Math.min(q, lim[1]); if (m > l) a.add(`<rect x="${r1(a.X(l))}" y="${y0}" width="${r1(a.X(m) - a.X(l))}" height="${r1(a.b.h)}" fill="${NIGHT}"/>`); if (v >= lim[0] && v <= lim[1]) a.add(`<path d="M${r1(a.X(v))} ${y0}V${y1}" stroke="${GRID}" stroke-dasharray="4 4"/>`); }
    for (const e of inside) { const v = (e.t - start) / 864e5; if (v >= lim[0] && v <= lim[1]) a.add(`<path d="M${r1(a.X(v))} ${y0}V${y1}" stroke="${col.get(e.name)}" stroke-width="1.4" stroke-opacity=".8"/>`); }
    a.add(path(a, x, d.lfp, `stroke="${INK}" stroke-opacity=".82" stroke-width="1.3" stroke-linejoin="round"`, 1.5 / 24)); body += a.out();
  });
  let h = S.length * H + 12; if (o.legend) { h += 10; let lx = 74; for (const n of names.filter(n => inside.some(e => e.name === n))) { body += `<path d="M${lx} ${h + 4}h18" stroke="${col.get(n)}" stroke-width="2.4"/>` + text(lx + 24, h + 8, n, { anchor: 'start' }); lx += 46 + n.length * 8; } body += `<rect x="${lx}" y="${h - 1}" width="18" height="10" fill="${NIGHT}" stroke="${GRID}" stroke-width=".6"/>` + text(lx + 24, h + 8, `Night (${hourName(N0)} to ${hourName(N1)})`, { anchor: 'start' }); h += 18; }
  return { svg: wrap(W, h, body), scale: { x: 74, w: W - 86, lim, start } };
}
const HOURS = (w) => (w > 480 ? [0, 3, 6, 9, 12, 15, 18, 21, 24] : [0, 6, 12, 18, 24]).map(h => [h * 60, String(h).padStart(2, '0') + ':00']);
let N0 = 21, N1 = 9; const hourName = h => `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
function night(a) { for (const [p, q] of N0 > N1 ? [[0, N1 * 60], [N0 * 60, 1440]] : [[N0 * 60, N1 * 60]]) a.add(`<rect x="${r1(a.X(p))}" y="${a.b.y}" width="${r1(a.X(q) - a.X(p))}" height="${r1(a.b.h)}" fill="${NIGHT}"/>`); }
function panels(W, S, H, draw, stack) { const two = !stack && W >= 640 && S.length > 1, w = two ? W / 2 : W; return { w: W, h: two ? H : H * S.length, body: S.map((s, i) => draw(s, two ? { x: i * w, y: 0, w } : { x: 0, y: i * H, w })).join('') }; }
const low = n => /^[A-Z][a-z]/.test(n) ? n[0].toLowerCase() + n.slice(1) : n;
const legend = (W, y, L) => { const w = L.reduce((n, l) => n + l[0].length * 7.6 + 42, -22); let x = (W - w) / 2, b = ''; for (const [n, c] of L) { b += `<rect x="${r1(x)}" y="${y}" width="13" height="13" fill="${c}"/>` + text(x + 20, y + 12, n, { anchor: 'start' }); x += n.length * 7.6 + 42; } return b; };
const track = (x, y, w, h) => `<rect x="${r1(x)}" y="${r1(y)}" width="${r1(w)}" height="${r1(h)}" fill="${TRACK}" stroke="${GRID}" stroke-width=".8"/>`;
const split = (o, own, col) => o.compare ? [['Without', REST, d => !o.compare.has(d)], ['With', col.get(o.name), d => o.compare.has(d)]] : [['Mean', own, null]];
/* Average day per side, with a labelled row underneath for each event showing when it was marked. */
const gutter = names => Math.max(74, Math.min(118, Math.max(0, ...names.map(n => n.length)) * 7.4 + 12)), fit = (s, w) => s.length * 7.4 > w ? s.slice(0, Math.floor(w / 7.4) - 1) + '…' : s;
function daily(rec, W, o) {
  const S = sides(rec); if (!S.length) return empty(W, 'No long-term band power');
  const names = C.eventNames(rec), col = colorOf(names), H = o.stack ? Math.floor((o.height - (C.eventNames(rec).length ? 6 + C.eventNames(rec).length * 20 : 0)) / S.length) : o.height || 300, G = gutter(names), rug = names.length ? 6 + names.length * 20 : 0, bar = 24 + (o.stack ? 0 : rug), times = names.map(n => [n, rec.events.filter(e => e.name === n).map(e => { const l = o.clock(e.t); return (l - Math.floor(l / 864e5) * 864e5) / 6e4; })]);
  const p = panels(W, S, H, (s, q) => {
    const groups = split(o, SIDE[s], col), data = groups.map(g => C.daily(rec, s, o.clock, g[2])); let hi = 0; for (const d of data) d.mean.forEach((m, i) => { hi = Math.max(hi, m + (d.sd[i] || 0)); });
    const a = axes({ x: q.x + G, y: q.y + 28, w: q.w - G - 24, h: H - 34 - bar }, { xlim: [0, 1440], ylim: [0, hi * (o.compare ? 1.32 : 1.2) || 1], xticks: HOURS(q.w), ylabel: 'Band power', title: s }); night(a);
    data.forEach((d, i) => a.add(band(a, d.minutes, d.mean, d.sd, `fill="${groups[i][1]}" fill-opacity=".2"`, 60))); data.forEach((d, i) => a.add(path(a, d.minutes, d.mean, `stroke="${groups[i][1]}" stroke-width="2"`, 60)));
    const n = d => `${d.days} day${d.days === 1 ? '' : 's'}`; key(a, o.compare ? data.map((d, i) => [`${groups[i][0]} ${low(o.name)} (${n(d)})`, groups[i][1]]) : [[`Mean ± SD, ${n(data[0])}`, SIDE[s]]]);
    if (!names.length || o.stack && s !== S.at(-1)) return a.out(); let marks = '';
    times.forEach(([k, v], i) => { const y = a.b.y + a.b.h + 28 + i * 20; marks += track(a.b.x, y, a.b.w, 18) + text(a.b.x - 7, y + 14, fit(k, G - 10), { anchor: 'end', fill: SOFT }); for (const m of v) marks += `<path d="M${r1(a.X(m))} ${y + 1}v16" stroke="${col.get(k)}" stroke-width="2"/>`; }); return a.out() + marks;
  }, o.stack);
  return wrap(p.w, p.h + (o.stack ? rug : 0), p.body);
}
function roseShape(d, cx, cy, R, color, stroke) { const n = d.norm.length; return d.norm.map((v, k) => { if (!(v > 0)) return ''; const A = k / n * 2 * Math.PI, B = (k + 1) / n * 2 * Math.PI, r = v * R; return `<path d="M${r1(cx)} ${r1(cy)}L${r1(cx + r * Math.cos(A))} ${r1(cy - r * Math.sin(A))}A${r1(r)} ${r1(r)} 0 0 0 ${r1(cx + r * Math.cos(B))} ${r1(cy - r * Math.sin(B))}Z" fill="${color}"${stroke ? ' stroke="${PAPER}" stroke-width=".5"' : ''}/>`; }).join(''); }
const nightSector = (cx, cy, R, fill) => { const p = h => { const A = h / 24 * 2 * Math.PI; return `${r1(cx + R * Math.cos(A))} ${r1(cy - R * Math.sin(A))}`; }; return `<path d="M${cx} ${cy}L${p(N0)}A${R} ${R} 0 ${(N1 - N0 + 24) % 24 > 12 ? 1 : 0} 0 ${p(N1)}Z" fill="${fill}"/>`; };
/* Polar day per side. When comparing, both groups share one scale: grey bars without the event, coloured outline with it. */
function rose(rec, W, o) {
  const S = sides(rec).filter(s => C.rose(rec, s, o.clock).covered > .9); if (!S.length) return empty(W, 'Polar plot needs a full day of data');
  const names = C.eventNames(rec), col = colorOf(names), G = gutter(names), HH = o.height || 350, p = panels(W, S, HH, (s, q) => {
    const D = split(o, SIDE[s], col).map(g => [g, C.rose(rec, s, o.clock, 72, g[2])]).filter(x => x[1] && x[1].covered > 0), [lo, hi] = C.extent(D.flatMap(x => x[1].mean)), side = o.untitled || o.stack, cx = Math.round(o.stack ? q.w / 2 : q.x + G + (q.w - G - 24) / 2), cy = Math.round(q.y + HH / 2 + (side ? 0 : 12)), R = Math.round(Math.min(HH / 2 - (o.stack ? 33 : side ? 28 : 46), q.w / 2 - (o.stack ? 74 : G / 2 + 60))); let out = (o.stack ? text(0, q.y + 16, s, { anchor: 'start' }) : o.untitled ? '' : text(cx, q.y + 16, s)) + nightSector(cx, cy, R, NIGHT);
    for (const f of [.25, .5, .75, 1]) out += `<circle cx="${cx}" cy="${cy}" r="${r1(R * f)}" fill="none" stroke="${AXIS}" stroke-opacity="${f === 1 ? .9 : .25}" stroke-width=".8"/>`;
    for (let h = 0; h < 24; h += 2) { const A = h / 24 * 2 * Math.PI, c = Math.cos(A), n = Math.sin(A), name = h === 0 ? 'Midnight' : h === 12 ? 'Noon' : `${h % 12} ${h < 12 ? 'AM' : 'PM'}`; out += `<path d="M${cx} ${cy}L${r1(cx + R * c)} ${r1(cy - R * n)}" stroke="${AXIS}" stroke-opacity=".18"/>` + text(cx + (R + 10) * c, cy - (R + 15) * n + 5, name, { fill: SOFT, anchor: c > .2 ? 'start' : c < -.2 ? 'end' : 'middle' }); }
    D.forEach(([g, d]) => { const shape = { norm: d.mean.map(v => (v - lo) / (hi - lo)) }; out += g[0] === 'With' ? outline(shape, cx, cy, R, g[1]) : roseShape(shape, cx, cy, R, g[1], true); }); return out;
  }, o.stack);
  return wrap(p.w, p.h, p.body);
}
function outline(d, cx, cy, R, color) { const n = d.norm.length, at = (r, k) => { const A = k / n * 2 * Math.PI; return `${r1(cx + r * Math.cos(A))} ${r1(cy - r * Math.sin(A))}`; }; let p = ''; d.norm.forEach((v, k) => { const r = Math.max(0, v || 0) * R; p += `${k ? 'L' : 'M'}${at(r, k)}L${at(r, k + 1)}`; }); return `<path d="${p}Z" fill="${color}" fill-opacity=".18" stroke="${color}" stroke-width="2" stroke-linejoin="round"/>`; }
/* Small polar plot for the recordings list: hourly petals in one solid shape, so it stays sharp at this size. */
function petals(d, cx, cy, R, color) { const m = Array.from({ length: 24 }, (_, h) => C.mean(C.finite(d.mean.slice(h * 3, h * 3 + 3)))), [lo, hi] = C.extent(m), at = (r, a) => `${r1(cx + r * Math.cos(a))} ${r1(cy - r * Math.sin(a))}`; return `<path fill="${color}" d="${m.map((v, h) => { const r = R * (.14 + .86 * ((v - lo) / (hi - lo) || 0)), a = (h + .1) / 24 * 2 * Math.PI, b = (h + .9) / 24 * 2 * Math.PI; return `M${cx} ${cy}L${at(r, a)}A${r1(r)} ${r1(r)} 0 0 0 ${at(r, b)}Z`; }).join('')}"/>`; }
function glyph(rec, clock) { const s = sides(rec)[0], d = s && C.rose(rec, s, clock); const ok = d && d.covered > .9; return `<svg viewBox="0 0 40 40" width="40" height="40" aria-hidden="true">${nightSector(20, 20, 18, WEDGE)}<circle cx="20" cy="20" r="18" fill="none" stroke="${GRID}"/>${ok ? petals(d, 20, 20, 17, MARK) : ''}</svg>`; }

function psd(rec, W, o) {
  const E = C.eventSpectra(rec), names = Object.keys(E).sort(); if (!names.length) return empty(W, 'No event spectra');
  let top = 0; for (const e of Object.values(E)) for (const g of Object.values(e)) g.mean.forEach((m, i) => { if (g.f[i] >= .9 && g.f[i] <= 30) top = Math.max(top, m + (g.sd[i] || 0)); });
  const H = o && o.height || 214, w = W / 2, col = colorOf(C.eventNames(rec)); let body = '';
  names.forEach((n, i) => C.SIDES.forEach((s, j) => { const g = E[n][s]; if (!g) return; const c = col.get(n), last = i === names.length - 1, a = axes({ x: j * w + 74, y: i * H + 28, w: w - 90, h: H - 62 }, { xlim: [1, 30], ylim: [0, top * 1.1], xticks: [1, 5, 10, 15, 20, 25, 30].map(v => [v, String(v)]), xlabel: last ? 'Frequency (Hz)' : '', ylabel: 'Normalized PSD', title: `${n}, ${s.toLowerCase()} (n = ${g.n})` });
    a.add(band(a, g.f, g.mean, g.sd, `fill="${c}" fill-opacity=".2"`) + path(a, g.f, g.mean, `stroke="${c}" stroke-width="1.6"`) + `<path d="M${r1(a.X(g.mpfOfMean))} ${a.b.y}V${a.b.y + a.b.h}" stroke="${INK}" stroke-width="1.4" stroke-dasharray="5 3"/>`); a.top(text(a.b.x + a.b.w - 8, a.b.y + 20, `MPF ${g.mpfOfMean.toFixed(1)} Hz`, { anchor: 'end' })); body += a.out(); }));
  return wrap(W, names.length * H + 14, body);
}
function boxes(groups, W, ylabel, zero = true, H = 292) {
  const names = Object.keys(groups).sort().filter(n => C.SIDES.some(s => (groups[n][s] || []).length)); if (!names.length) return empty(W, 'Not enough events');
  const stat = v => { const q1 = C.quantile(v, .25), q3 = C.quantile(v, .75), w = 1.5 * (q3 - q1), k = v.filter(x => x >= q1 - w && x <= q3 + w); return { q1, q3, m: C.median(v), lo: Math.min(...k), hi: Math.max(...k) }; };
  const all = names.flatMap(n => C.SIDES.flatMap(s => groups[n][s] || [])), [lo, hi] = C.extent(all), w = W, a = axes({ x: 74, y: 12, w: w - 90, h: H - 58 }, { xlim: [.5, names.length + .5], ylim: [zero ? 0 : Math.max(0, lo - (hi - lo) * .1), hi + (hi - (zero ? 0 : lo)) * .3], xticks: names.map((n, i) => [i + 1, n]), ylabel }); let counts = '';
  names.forEach((n, i) => { C.SIDES.forEach((s, j) => { const v = groups[n][s] || []; if (!v.length) return; const x = i + 1 + (j ? .18 : -.18), c = a.X(x), half = (a.X(1.14) - a.X(1)), S = stat(v);
      if (v.length >= 5) a.add(`<path d="M${r1(c)} ${r1(a.Y(S.lo))}V${r1(a.Y(S.q1))}M${r1(c)} ${r1(a.Y(S.q3))}V${r1(a.Y(S.hi))}" stroke="${SIDE[s]}"/><path d="M${r1(c - half / 2)} ${r1(a.Y(S.lo))}h${r1(half)}M${r1(c - half / 2)} ${r1(a.Y(S.hi))}h${r1(half)}" stroke="${SIDE[s]}"/><rect x="${r1(c - half)}" y="${r1(a.Y(S.q3))}" width="${r1(half * 2)}" height="${r1(Math.max(1, a.Y(S.q1) - a.Y(S.q3)))}" fill="${SIDE[s]}" fill-opacity=".3" stroke="${SIDE[s]}" stroke-width="1.3"/><path d="M${r1(c - half)} ${r1(a.Y(S.m))}h${r1(half * 2)}" stroke="${SIDE[s]}" stroke-width="2.6"/>`);
      if (v.length < 25) v.forEach((y, k) => a.add(`<circle cx="${r1(c + ((k % 5) - 2) * half * .28)}" cy="${r1(a.Y(y))}" r="2.6" fill="${SIDE[s]}" fill-opacity=".6"/>`)); });
    counts += text(a.X(i + 1), H - 9, `n = ${(groups[n].Left || []).length}, ${(groups[n].Right || []).length}`, { fill: SOFT }); });
  key(a, [['Left', SIDE.Left], ['Right', SIDE.Right]]); return wrap(w, H, a.out() + counts);
}
const mpf = (rec, W, H) => { const E = C.eventSpectra(rec), g = {}; for (const n in E) g[n] = { Left: (E[n].Left || {}).mpf, Right: (E[n].Right || {}).mpf }; return boxes(g, W, 'Frequency (Hz)', true, H); };
const before = (rec, W, H) => { const g = {}; for (const s of C.SIDES) for (const [n, v] of Object.entries(C.beforeEvents(rec, s))) (g[n] ||= {})[s] = v; return boxes(g, W, 'Band power', false, H); };

function decimate(x, fs, px) { const out = { t: [], v: [] }, step = Math.max(1, x.length / px); for (let i = 0; i < px && i * step < x.length; i++) { const seg = x.subarray(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step))); if (seg.some(v => !Number.isFinite(v))) { out.t.push(i * step / fs); out.v.push(NaN); continue; } const [a, b] = C.extent(seg); out.t.push(i * step / fs, (i + .5) * step / fs); out.v.push(a, b); } return out; }
function color(v) { const x = Math.max(0, Math.min(1, v)) * (PARULA.length - 1), i = Math.min(PARULA.length - 2, Math.floor(x)); return PARULA[i].map((c, k) => c + (PARULA[i + 1][k] - c) * (x - i)); }
function stream(chosen, W, cache, height = 520) {
  const w = W / chosen.length, H = [.3, .33, .37].map(f => Math.round(Math.max(420, height) * f)), fs = chosen[0].fs; let body = '';
  chosen.forEach((ch, j) => {
    let d = cache.get(ch); if (!d) { const x = C.bandpass(ch.data, ch.fs); d = { x, g: C.spectrogram(x, ch.fs) }; cache.set(ch, d); }
    const name = ch.side || ch.name, X0 = j * w + 74, PW = w - 130, dur = d.x.length / fs, wave = decimate(d.x, fs, Math.round(PW)), [lo, hi] = C.extent(wave.v), a = axes({ x: X0, y: 28, w: PW, h: H[0] - 80 }, { xlim: [0, dur], ylim: [lo * 1.05, hi * 1.05], xlabel: 'Time (s)', ylabel: 'µV', title: `${name}, voltage` });
    a.add(path(a, wave.t, wave.v, `stroke="${SIDE[ch.side]||INK}" stroke-width=".7"`)); body += a.out();
    const k = d.g.f.map((f, i) => i).filter(i => d.g.f[i] >= 1 && d.g.f[i] <= 20), total = d.g.welch.reduce((s, v) => s + v, 0), y = k.map(i => d.g.welch[i] / total), b = axes({ x: X0, y: H[0] + 30, w: PW, h: H[1] - 80 }, { xlim: [1, 20], ylim: [0, Math.max(...y) * 1.1], xticks: [1, 5, 10, 15, 20].map(v => [v, String(v)]), xlabel: 'Frequency (Hz)', ylabel: 'Normalized PSD', title: `${name}, spectrum` });
    b.add(path(b, k.map(i => d.g.f[i]), y, `stroke="${SIDE[ch.side]||INK}" stroke-width="1.6"`)); body += b.out();
    const dB = d.g.cols.map(c => c && k.map(i => 10 * Math.log10(c[i] + 1e-12))), flat = [].concat(...dB.filter(Boolean)), m = C.mean(flat), s = C.sd(flat), cl = [m - 2 * s, m + 2 * s], cv = document.createElement('canvas'); cv.width = dB.length; cv.height = k.length; const cx = cv.getContext('2d'), blank = [1, 3, 5].map(i => parseInt(PAPER.slice(i, i + 2), 16)), im = cx.createImageData(cv.width, cv.height);
    dB.forEach((c, i) => k.forEach((_, r) => { const q = ((k.length - 1 - r) * cv.width + i) * 4, rgb = c ? color((c[r] - cl[0]) / (cl[1] - cl[0])) : blank; im.data[q] = rgb[0]; im.data[q + 1] = rgb[1]; im.data[q + 2] = rgb[2]; im.data[q + 3] = 255; })); cx.putImageData(im, 0, 0);
    const top = H[0] + H[1] + 30, e = axes({ x: X0, y: top, w: PW, h: H[2] - 80 }, { xlim: [0, dur], ylim: [1, 20], yticks: [1, 5, 10, 15, 20].map(v => [v, String(v)]), xlabel: 'Time (s)', ylabel: 'Frequency (Hz)', title: `${name}, spectrogram (dB)` }), t0 = d.g.times[0] || 0, t1 = d.g.times.at(-1) || dur;
    e.add(`<image x="${r1(e.X(t0))}" y="${top}" width="${r1(e.X(t1) - e.X(t0))}" height="${H[2] - 80}" preserveAspectRatio="none" href="${cv.toDataURL()}"/>`); body += e.out();
    const gx = X0 + PW + 10, gid = 'g' + (++ids), gh = H[2] - 80; body += `<defs><linearGradient id="${gid}" x1="0" y1="1" x2="0" y2="0">${PARULA.map((c, i) => `<stop offset="${i / (PARULA.length - 1)}" stop-color="rgb(${c})"/>`).join('')}</linearGradient></defs><rect x="${gx}" y="${top}" width="12" height="${gh}" fill="url(#${gid})" stroke="${AXIS}" stroke-width=".6"/>` + ticks(cl[0], cl[1], 3).map(v => text(gx + 17, top + gh - (v - cl[0]) / (cl[1] - cl[0]) * gh + 4, label(v), { anchor: 'start' })).join('');
  });
  return wrap(W, H[0] + H[1] + H[2] + 4, body);
}
function power(run, W, H = 236) {
  const S = Object.keys(run.sides), p = panels(W, S, H, (s, q) => { const d = run.sides[s], [, hi] = C.extent(d.lfp), mx = Math.max(1, C.extent(d.mA)[1]) * 1.25, a = axes({ x: q.x + 74, y: q.y + 30, w: q.w - 138, h: H - 78 }, { xlim: [0, d.s.at(-1)], ylim: [0, hi * 1.15], xlabel: 'Time (s)', ylabel: 'Band power', title: `${s}${d.hz ? `, ${d.hz.toFixed(1)} ± 2.5 Hz` : ''}` }), m = v => a.b.y + a.b.h - v / mx * a.b.h;
    a.add(path(a, d.s, d.lfp, `stroke="${SIDE[s]}" stroke-width="1.3"`)); let dd = ''; d.s.forEach((x, i) => { dd += (i ? `H${r1(a.X(x))}V` : `M${r1(a.X(x))} `) + r1(m(d.mA[i])); }); a.add(`<path d="${dd}" fill="none" stroke="${STIM}" stroke-width="2"/>`);
    for (const v of ticks(0, mx, 4)) a.top(`<path d="M${r1(a.b.x + a.b.w)} ${r1(m(v))}h-5" stroke="${STIM}"/>` + text(a.b.x + a.b.w + 6, m(v) + 4, label(v), { anchor: 'start', fill: STIM })); a.top(text(a.b.x + a.b.w + 42, a.b.y + a.b.h / 2, 'Stimulation (mA)', { rotate: 90, fill: STIM })); return a.out(); });
  return wrap(p.w, p.h, p.body);
}
/* ---------- overview ---------- */
/* The lead as implanted: contact 0 at the tip. Filled = stimulating, bracket = sensing pair, impedance on the left. */
function lead(rec, side, group, named, tall = 254) {
  const t = group && group.sides[side], z = rec.impedance.filter(x => x.side === side), c = SIDE[side], segments = z.some(x => /[abc]/.test(x.contact)) || (t && [...t.negative, ...t.positive].some(x => /[abc]/.test(x))), H = 26, X = 116, gap = (tall - 122) / 3, y = [3, 2, 1, 0].map(k => r1(72 + k * gap)), end = tall - 24, ohm = k => { const v = (z.find(x => x.contact === k) || {}).ohms; return v ? (v / 1000).toFixed(1) : ''; };
  let b = (named ? text(4, 20, side, { anchor: 'start', weight: 'bold' }) : '') + `<path d="M${X} 40V${end}a18 18 0 0 0 36 0V40" fill="${TRACK}" stroke="${AXIS}"/>`;
  const pad = (k, x, w, yy) => { const on = t && t.negative.includes(k), plus = t && t.positive.includes(k); return `<rect x="${x}" y="${yy}" width="${w}" height="${H}" fill="${on ? c : PAPER}" stroke="${on || plus ? c : GRID}" stroke-width="${plus ? 2 : 1}"/>` + (on || plus ? text(x + w / 2, yy + 18, on ? '−' : '+', { fill: on ? PAPER : c }) : ''); };
  y.forEach((yy, i) => { const parts = segments && (i === 1 || i === 2); b += parts ? ['a', 'b', 'c'].map((p, j) => pad(i + p, X + 1 + j * 11.6, 10.8, yy)).join('') : pad(String(i), X + 1, 34, yy); b += text(X + 48, yy + 18, String(i)); const o = parts ? ['a', 'b', 'c'].map(p => ohm(i + p)).filter(Boolean).join(' / ') : ohm(String(i)); if (o) b += text(X - 10, yy + 18, o, { anchor: 'end' }); });
  if (z.length) b += text(X - 10, 54, 'Impedance (kΩ)', { anchor: 'end', fill: SOFT });
  const caseOn = t && t.positive.includes('case'); b += `<rect x="${X - 12}" y="6" width="60" height="24" fill="${PAPER}" stroke="${caseOn ? c : GRID}" stroke-width="${caseOn ? 2 : 1}"/><path d="M${X + 18} 30v10" stroke="${AXIS}"/>` + text(X + 18, 23, caseOn ? 'Case +' : 'Case', { fill: caseOn ? c : SOFT });
  const s = t && t.sensing; if (s && s.levels.length === 2) { const [p, q] = s.levels.map(l => y[l] + H / 2); b += `<path d="M${X + 60} ${p}h12V${q}h-12" fill="none" stroke="${INK}" stroke-width="1.6"/>` + text(X + 80, (p + q) / 2, 'Sensing', { rotate: 90, fill: SOFT }); }
  return `<svg viewBox="0 0 214 ${tall}" width="214" height="${tall}" font-family="${FONT}" role="img" aria-label="${side} lead">${b}</svg>`;
}
function cycle(c, w = 150) { if (!c) return ''; const [on, off] = c, total = on + off || 1; return `<svg viewBox="0 0 ${w} 14" width="${w}" height="14" aria-hidden="true"><rect width="${w}" height="14" fill="${NIGHT}"/><rect width="${r1(on / total * w)}" height="14" fill="${INK}"/></svg>`; }
/* The whole recording in one look: a track per side and a bar of events. */
function strip(rec, W, o) {
  const S = sides(rec); if (!S.length) return empty(W, 'No long-term band power'); const names = C.eventNames(rec), start = Math.min(...S.map(s => rec.trend[s].t[0])), end = Math.max(...S.map(s => rec.trend[s].t.at(-1))), shown = names.filter(n => rec.events.some(e => e.name === n && e.t >= start && e.t <= end)), foot = shown.length ? 52 : 28, H = (Math.max(110, o.height || 170) - foot) / S.length, col = colorOf(names), L = 58, X = t => L + (t - start) / (end - start || 1) * (W - L - 1); let b = '';
  S.forEach((s, i) => { const d = C.timeline(rec, s), [lo, hi] = C.extent(d.lfp), y = i * H + 1, h = H - 10, a = { X, Y: v => y + h - 5 - (v - lo) / (hi - lo || 1) * (h - 10) }; b += track(L, y, W - L - 1, h) + path(a, d.t, d.lfp, `stroke="${SIDE[s]}" stroke-width="1.4"`, 54e5) + text(0, y + h / 2 + 5, s, { anchor: 'start' }); });
  let y = S.length * H; if (shown.length) { b += track(L, y, W - L - 1, 24) + text(0, y + 17, 'Events', { anchor: 'start' }); for (const e of rec.events) if (e.t >= start && e.t <= end) b += `<path d="M${r1(X(e.t))} ${y + 1}v22" stroke="${col.get(e.name)}" stroke-width="2"/>`; y += 24; }
  const f = t => new Date(o.clock(t)).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric' }); b += text(L, y + 20, f(start), { anchor: 'start', fill: SOFT }) + text(W - 1, y + 20, f(end), { anchor: 'end', fill: SOFT }); if (shown.length) b += legend(W + L, y + 8, shown.map(n => [n, col.get(n)])); return wrap(W, y + 28, b);
}
/* Events: how many, and the median frequency on each side. */
function eventStrip(rec, W, o) {
  const names = C.eventNames(rec), E = C.eventSpectra(rec), col = colorOf(names), n = names.map(k => rec.events.filter(e => e.name === k).length), L = Math.min(110, Math.max(...names.map(k => k.length)) * 7.6 + 12), fw = W - L - 36, all = o.height && o.height < 122 + names.length * 44 ? [] : Object.values(E).flatMap(e => Object.values(e).map(g => C.median(g.mpf))).filter(Number.isFinite), hi = Math.max(10, ...all) * 1.08, rows = all.length ? 2 : 1, rh = Math.max(22, Math.min(58, ((o.height || 0) - (all.length ? 122 : 24)) / names.length / rows)), t = Math.min(26, rh - 8), X = v => L + v / hi * fw; const short = k => k.length * 7.6 > L ? k.slice(0, Math.floor(L / 7.6) - 1) + '…' : k; let y = 24, b = text(L, 13, 'Count', { anchor: 'start', fill: SOFT });
  names.forEach((k, i) => { b += text(0, y + t / 2 + 5, short(k), { anchor: 'start' }) + track(L, y, fw, t) + `<rect x="${L}" y="${y}" width="${r1(n[i] / Math.max(...n) * fw)}" height="${r1(t)}" fill="${col.get(k)}"/>` + text(L + fw + 7, y + t / 2 + 5, n[i], { anchor: 'start' }); y += rh; });
  if (!all.length) return wrap(W, y, b); y += 24; b += text(L, y, 'Median frequency (Hz)', { anchor: 'start', fill: SOFT }); y += 11;
  names.forEach(k => { b += text(0, y + t / 2 + 5, short(k), { anchor: 'start' }) + track(L, y, fw, t); for (const s of C.SIDES) { const g = (E[k] || {})[s]; if (g) b += `<circle cx="${r1(X(C.median(g.mpf)))}" cy="${r1(y + t / 2)}" r="6" fill="${SIDE[s]}" stroke="${PAPER}"/>`; } y += rh; });
  for (const v of ticks(0, hi, 3)) b += text(X(v), y + 10, label(v), { fill: SOFT }); b += legend(W + L - 36, y + 26, [['Left', SIDE.Left], ['Right', SIDE.Right]]); return wrap(W, y + 44, b);
}
root.Plots = { theme, night: (a, b) => { N0 = a; N1 = b; }, low, timeline, daily, rose, glyph, psd, mpf, before, stream, power, lead, cycle, strip, eventStrip, colorOf, esc, ink: () => INK };
})(window);
