'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], C = Core, P = Plots, F = Files, esc = P.esc;
const state = { recs: [], groups: [], pick: 0, tab: 'overview', zone: 'auto', device: 'auto', zoom: null, hide: new Set(), skip: new Set(), compare: '', run: 0, set: 0, night: false, demo: true, fields: new Map(), cache: new WeakMap() };
const rec = () => state.recs[state.pick], plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- words ---------- */
const clock = r => { const k = [state.zone, state.device, r._shift || 0].join('|'); if (!r._clock || r._clock.k !== k) r._clock = { k, f: C.localClock(r, { zone: state.zone, fast: fastOf(r) / 6e4 }) }; return r._clock.f; };
const day = (r, t) => Number.isFinite(t) ? new Date(clock(r)(t)).toLocaleDateString('en-CA', { timeZone: 'UTC', year: 'numeric', month: 'short', day: 'numeric' }) : 'No date';
const sessionDay = r => day(r, r.date + fastOf(r));   /* session time is on the programmer's clock */
const moment = (r, t) => new Date(clock(r)(t)).toLocaleString('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
function span(r) { const d = r.trend.Left || r.trend.Right; if (!d) return 'No timeline'; const h = (d.t.at(-1) - d.t[0]) / 36e5; return h >= 48 ? plural(Math.round(h / 24), 'day') : `${h.toFixed(1)} hours`; }
const target = r => [...new Set(r.device.leads.map(l => l.target))].filter(Boolean).join(', ') || 'Not given';
const place = z => z.split('/').pop().replace(/_/g, ' '), utc = m => m == null ? 'UTC' : `UTC${m < 0 ? '−' : '+'}${Math.floor(Math.abs(m) / 60)}${m % 60 ? ':' + String(Math.abs(m % 60)).padStart(2, '0') : ''}`;
const fastOf = r => (state.device === 'raw' ? 0 : r.clock.fast) - (r._shift || 0) * 6e4;
const time = s => s >= 60 && s % 60 === 0 ? `${s / 60} min` : `${s} s`;
const num = v => v == null || !Number.isFinite(+v) ? null : String(+(+v).toFixed(1));
const dose = t => [num(t.amplitude) && `${num(t.amplitude)} mA`, num(t.width) && `${num(t.width)} µs`, num(t.rate) && `${num(t.rate)} Hz`].filter(Boolean).join(', ') || 'Not given';
const helpers = { clock, day: sessionDay, span, target, time, dose, cache: state.cache };

/* ---------- recordings ---------- */
function arrange() {
  const groups = new Map(); let letters = 0;
  for (const r of state.recs) { const k = r._patient ? 'm:' + r._patient : r._key ? 'k:' + r._key : 'f:' + r.id; if (!groups.has(k)) groups.set(k, { label: r._patient ? (/^\d+$/.test(r._patient) ? `Patient ${r._patient}` : r._patient) : r._key ? `Patient ${String.fromCharCode(65 + letters++ % 26)}` : 'Unlinked', recs: [] }); groups.get(k).recs.push(r); }
  const G = [...groups.values()].sort((a, b) => a.label.localeCompare(b.label, 'en', { numeric: true }));
  G.forEach((g, i) => { if (g.label === 'Unlinked') g.label = `Unlinked ${i + 1}`; if (!state.fields.has(g.label)) state.fields.set(g.label, { id: g.label }); g.fields = state.fields.get(g.label); g.recs.sort((a, b) => a.date - b.date).forEach((r, j) => { r._group = g; r._n = j + 1; }); });
  state.groups = G; state.recs = G.flatMap(g => g.recs);
}
function say(text) { const n = $('#message'); n.textContent = text; n.hidden = !text; }
async function loadDemo() {
  const bytes = Uint8Array.from(atob($('#demo').textContent.trim()), c => c.charCodeAt(0)), demo = JSON.parse(await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).text()), map = C.parsePatientMap(demo.map);
  state.demo = true; state.fields = new Map(); state.recs = demo.files.map(([n, raw]) => { const r = C.parseExport(raw, n); return Object.assign(r, { id: F.hash(JSON.stringify(raw)), _key: C.identityKey(raw), _patient: map.get(r.stamp) || map.get(r.recordingId) || '' }); }); arrange(); say(''); const rich = r => C.eventNames(r).length * 1e3 + (r.trend.Left ? r.trend.Left.t.length : 0); select(state.recs.indexOf([...state.recs].sort((a, b) => rich(b) - rich(a))[0]));
}

/* ---------- import ---------- */
const STATUS = { ready: 'Ready', duplicate: 'Duplicate', damaged: 'Damaged', 'too-large': 'Too large', unreadable: 'Cannot be read' }; let found = null, stop = { now: false }, busy = false;
async function receive(items) {
  if (!items) return; if (!items.length) return say('No JSON files found there.');
  if (busy) return; busy = true; stop = { now: false }; const known = new Map(state.demo ? [] : state.recs.map(r => [r.id, { name: r.file, open: true }]));
  try { found = await F.inspect(items, (i, n) => say(`Checking ${i} of ${n}`), stop, known); } catch (e) { say(`The files could not be checked: ${e.message}`); return; } finally { busy = false; }
  const shown = found.rows.filter(r => r.state !== 'other'), other = found.rows.length - shown.length; found.shown = shown; say(found.problems.concat(items.unreadable ? [`${plural(items.unreadable, 'file')} could not be read.`] : []).join('\n'));
  if (!shown.length) { if (found.map.size && !state.demo) { for (const r of state.recs) r._patient = found.map.get(r.stamp) || found.map.get(r.recordingId) || r._patient; const keep = rec(); arrange(); select(state.recs.indexOf(keep)); return say(`Patient list applied: ${plural(state.groups.length, 'patient')}.`); } return say(other ? `${plural(other, 'JSON file')} checked. None is a Percept session report.` : found.problems.join('\n') || 'No Percept session reports found.'); }
  $('#skipped').textContent = [other && `${plural(other, 'other JSON file')} skipped.`, found.map.size && `Patient list found with ${plural(found.map.size, 'recording')}.`].filter(Boolean).join(' '); $('#mode').hidden = state.demo; $('#find').value = ''; rows(); $('#select').showModal();
}
function rows() {
  const q = $('#find').value.toLowerCase(), S = found.shown.map((r, i) => [r, i]).filter(([r]) => (r.path + r.name + (r.patient || '')).toLowerCase().includes(q)); found.view = S.map(x => x[0]);
  $('#rows').innerHTML = S.map(([r, i]) => { const ok = r.state === 'ready', c = r.info; return `<tr class="${ok ? '' : 'off'}"><td><input type="checkbox" data-row="${i}" ${r.include ? 'checked' : ''} ${ok ? '' : 'disabled'} aria-label="Include ${esc(r.name)}"></td><td title="${esc(r.name)}">${esc(r.name)}</td><td title="${esc(r.path)}">${esc(r.path.replace(/\/$/, ''))}</td><td>${r.rec ? esc(sessionDay(r.rec)) : ''}</td><td>${c ? [c.hours && `${c.hours >= 48 ? plural(Math.round(c.hours / 24), 'day') : Math.round(c.hours) + ' h'}`, c.events && plural(c.events, 'event'), c.streams && plural(c.streams, 'stream')].filter(Boolean).join(', ') || 'Settings only' : ''}</td><td>${ok ? `<input type="text" data-patient="${i}" value="${esc(r.patient)}" aria-label="Patient for ${esc(r.name)}">` : ''}</td><td title="${r.twin ? esc('Same data as ' + r.twin.name) : ''}">${r.twin && r.twin.open ? 'Already open' : r.renamed ? `Same as ${esc((/T\d{6}/.exec(r.twin.name) || [r.twin.name])[0].replace('T', ''))}` : STATUS[r.state]}</td></tr>`; }).join(''); count();
  $$('[data-row]').forEach(x => x.onchange = () => { found.shown[x.dataset.row].include = x.checked; count(); }); $$('[data-patient]').forEach(x => x.oninput = () => { found.shown[x.dataset.patient].patient = x.value.trim(); });
}
function count() { const n = found.shown.filter(r => r.include).length; $('#found').textContent = `${n} of ${found.shown.length} selected`; $('#load').textContent = n ? `Load ${plural(n, 'recording')}` : 'Load'; $('#load').disabled = !n; }
function load() {
  const add = found.shown.filter(r => r.include).map(r => Object.assign(r.rec, { _patient: r.patient || '' })), replace = state.demo || $('input[name=mode]:checked').value === 'replace'; if (replace) state.fields = new Map();
  state.recs = replace ? add : [...state.recs, ...add]; state.demo = false; found = null; $('#select').close(); arrange(); select(state.recs.indexOf(add[0]));
}

/* ---------- layout ---------- */
function select(i) { state.pick = Math.max(0, i); state.zoom = null; state.run = 0; state.compare = ''; state.hide = new Set(); const t = rec().therapy; state.set = Math.max(0, t.findIndex(g => g.active)); render(); }
function rail() {
  const at = $('#rail').scrollTop; $('#rail').innerHTML = state.groups.map(g => `<section><h2>${esc(g.label)}</h2>${g.recs.map(r => { const i = state.recs.indexOf(r); return `<button class="rec" data-i="${i}" aria-current="${i === state.pick}">${P.glyph(r, clock(r))}<span><b>${esc(sessionDay(r))}</b><small>${esc(span(r))}, ${r.events.length ? plural(r.events.length, 'event') : 'no events'}</small></span></button>`; }).join('')}</section>`).join(''); $('#rail').scrollTop = at;
  $$('.rec').forEach(b => b.onclick = () => { select(+b.dataset.i); $(`.rec[data-i="${b.dataset.i}"]`).focus({ preventScroll: true }); });
}
function render() {
  const r = rec(), g = r._group; rail(); $('#title').innerHTML = `${esc(g.label)} <span>${esc(sessionDay(r))}${state.demo ? ', synthetic' : ''}</span>`; $('#synthetic').hidden = state.demo;
  $$('[role=tab]').forEach(t => { const on = t.dataset.tab === state.tab; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; }); $('#view').setAttribute('aria-labelledby', 'tab-' + state.tab); ticked(); draw();
}
const panel = (title, body, id = '') => `<section class="panel"${id ? ` id="${id}"` : ''}>${title ? `<h2>${title}</h2>` : ''}${body}</section>`, facts = L => `<dl class="f">${L.filter(x => x[1] != null && x[1] !== '').map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
/* The timeline opens on two days: one full night-day cycle can be compared with the next, and single events stay readable. */
const WINDOW = 2;
function windowOf(r) { const T = C.SIDES.filter(s => r.trend[s]).map(s => r.trend[s].t), all = T.length ? (Math.max(...T.map(t => t.at(-1))) - Math.min(...T.map(t => t[0]))) / 864e5 : 0; return { all, lim: state.zoom === 'all' || all <= WINDOW ? [0, all] : state.zoom || [0, WINDOW] }; }
const days = d => d < 1 ? `${Math.max(1, Math.round(d * 24))} h` : `${d < 3 ? +d.toFixed(1) : Math.round(d)} day${d === 1 ? '' : 's'}`;
function dates(r, start, lim) { const l = v => new Date(clock(r)(start + v * 864e5)), d = v => l(v).toLocaleDateString('en-CA', { timeZone: 'UTC', month: 'short', day: 'numeric' }), h = v => l(v).toISOString().slice(11, 16), a = d(lim[0]), b = d(lim[1]); return lim[1] - lim[0] < .99 ? `${a}, ${h(lim[0])} to ${h(lim[1])}` : a === b ? a : `${a} to ${b}`; }
/* About five lengths, evenly spaced on a log scale: 1 day, 2 days, two in between, and the whole recording. */
function lengths(all) { const out = [1, 2].filter(d => d < all * .9); if (all > 3) for (const f of [1 / 3, 2 / 3]) { const goal = 2 * (all / 2) ** f, near = [3, 4, 5, 7, 10, 14, 30, 60, 90].filter(d => d < all * .9 && !out.includes(d)).sort((a, b) => Math.abs(Math.log(a / goal)) - Math.abs(Math.log(b / goal)))[0]; if (near) out.push(near); } return out.sort((a, b) => a - b); }
/* Back-to-back stretches of the chosen length. The last one ends with the recording. */
function stretches(w) { const d = w.lim[1] - w.lim[0], first = w.lim[0] % d, out = []; if (d >= w.all - 1e-6) return [[0, w.all]]; const preset = lengths(w.all).some(x => Math.abs(x - d) < 1e-6), phase = preset ? 0 : first; if (phase > 1e-6) out.push([0, d]); for (let a = phase; a < w.all - 1e-6; a += d) out.push(a + d > w.all ? [w.all - d, w.all] : [a, a + d]); const i = near(out, w); return out.length > 80 ? out.slice(Math.max(0, i - 40), i + 40) : out; }
const near = (L, w) => L.reduce((b, x, i) => Math.abs(x[0] - w.lim[0]) < Math.abs(L[b][0] - w.lim[0]) ? i : b, 0);
function picker(r, w, start) {
  const L = stretches(w), i = near(L, w), d = w.lim[1] - w.lim[0], whole = d >= w.all - 1e-6, opts = lengths(w.all), known = whole || opts.some(x => Math.abs(x - d) < 1e-6);
  return `<span class="dates"><button data-move="-1" ${i ? '' : 'disabled'}>‹ Earlier</button><select id="stretch" aria-label="Dates shown" ${whole ? 'disabled' : ''}>${L.map((x, k) => `<option value="${x}" ${k === i ? 'selected' : ''}>${dates(r, start, x)}</option>`).join('')}</select><button data-move="1" ${i < L.length - 1 ? '' : 'disabled'}>Later ›</button></span><select id="length" aria-label="Length of time shown">${known ? '' : `<option selected value="">${days(d)}</option>`}${opts.map(x => `<option value="${x}" ${!whole && Math.abs(x - d) < 1e-6 ? 'selected' : ''}>${days(x)}</option>`).join('')}<option value="all" ${whole ? 'selected' : ''}>All ${days(w.all)}</option></select>`;
}
function overview(r, W, room) {
  const g = r.therapy[state.set], f = clock(r), wide = innerWidth >= 1260, events = C.eventNames(r).length, side = wide ? (W - 28) / 3.7 - 34 : W - 34, main = wide && events ? (W - 28) * 2.7 / 3.7 + 14 - 34 : W - 34, free = room - (g ? 50 : 0) - 138, tall = wide && room ? Math.max(204, Math.min(254, free - 200)) : 254, height = wide && room ? Math.max(110, Math.min(620, free - tall)) : 240, sides = C.SIDES.filter(s => g && g.sides[s] || r.impedance.some(x => x.side === s) || r.trend[s]);
  const lead = s => { const t = g && g.sides[s], hz = t && t.sensing ? t.sensing.hz : null; return panel(`${s} lead`, `<div class="leadbox">${P.lead(r, s, g, false, tall)}${t ? facts([['Amplitude', num(t.amplitude) && num(t.amplitude) + ' mA'], ['Pulse width', num(t.width) && num(t.width) + ' µs'], ['Rate', num(t.rate) && num(t.rate) + ' Hz'], ['Sensing', hz ? `${hz.toFixed(1)} Hz` : 'Off']]) : ''}</div>`); };
  const battery = r.device.battery != null ? `${r.device.battery}%${r.device.months ? `, about ${r.device.months} months` : ''}` : '';
  return (g ? `<div class="groups"><span title="A group is a set of stimulation settings saved on the device">Stimulation group</span>${r.therapy.map((x, i) => `<button data-set="${i}" aria-pressed="${i === state.set}">${esc(x.id)}${x.active ? ' (in use)' : ''}</button>`).join('')}<span class="cyc">${g.cycle ? `${P.cycle(g.cycle, 110)}${time(g.cycle[0])} on, ${time(g.cycle[1])} off` : 'Continuous'}</span></div>` : '')
    + `<div class="cols three">${sides.map(lead).join('')}${panel('Recording', facts([['Target', target(r)], ['Timeline', span(r)], ['Streaming', r.streams.length ? plural(r.streams.length, 'run') : 'None'], ['Battery', battery]]) + (r.notes.length ? `<ul>${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''))}</div>`
    + `<div class="cols three"><section class="panel ${events ? 'wide' : 'full'}"><button class="jump" data-go="timeline"><h2>Band power</h2>${P.strip(r, main, { clock: f, height })}</button></section>${events ? `<section class="panel"><button class="jump" data-go="events"><h2>Events</h2>${P.eventStrip(r, side, { height })}</button></section>` : ''}</div>`;
}
/* On a computer each view is drawn to the height of the window, so nothing scrolls. Smaller screens scroll. */
function draw() {
  if (!$('#view').clientWidth) return; const m = $('main'), fits = innerWidth > 1020 && innerHeight >= 560; let room = fits ? m.clientHeight - $('.ribbon').offsetHeight - 40 : 0;
  for (let i = 0; i < 3; i++) { paint(room); const over = m.scrollHeight - m.clientHeight; if (!fits || over <= 0) break; room -= over; }
  wire();
}
function paint(room) {
  const r = rec(), v = $('#view'), pad = innerWidth <= 760 ? 24 : 40, W = Math.max(300, Math.min(1600, v.clientWidth - pad)), I = W - 34, f = clock(r), names = C.eventNames(r), col = P.colorOf(names); let html = ''; v.style.maxWidth = 1600 + pad + 'px';
  if (state.tab === 'overview') html = overview(r, W, room);
  else if (state.tab === 'timeline') {
    const w = windowOf(r), n = C.SIDES.filter(s => r.trend[s]).length || 1, t = P.timeline(r, I, { clock: f, zoom: w.lim, hide: state.hide, height: room ? Math.max(150, (room - 92) / n) : 0 }), cut = C.SIDES.reduce((s, k) => s + ((C.timeline(r, k) || {}).hidden || 0), 0); state.scale = t.scale;
    html = `<div class="controls">${names.map(n => `<button class="chip" data-event="${esc(n)}" aria-pressed="${!state.hide.has(n)}" style="--c:${col.get(n)}"><i></i>${esc(n)} ${r.events.filter(e => e.name === n).length}</button>`).join('')}${w.all > 1 ? picker(r, w, t.scale.start) : ''}<span class="readout" id="readout">${cut ? `${plural(cut, 'outlier')} hidden` : ''}</span></div>` + panel('', t.svg, 'timeline');
  } else if (state.tab === 'daily') {
    const days = state.compare ? new Set(r.events.filter(e => e.name === state.compare).map(e => Math.floor(f(e.t) / 864e5))) : null, L = names.length && Object.keys(r.trend).length, free = room - (L ? 48 : 0) - 64, polar = C.SIDES.some(s => (C.rose(r, s, f) || {}).covered > .9), n = Object.keys(r.trend).length || 1, right = Math.round(Math.max(300, Math.min((W - 14) * .38, free / n + 136))), day = { clock: f, compare: days, name: state.compare };
    html = (L ? `<div class="controls"><button class="chip" data-compare="" aria-pressed="${!state.compare}" style="--c:${P.ink()}"><i></i>All days</button>${names.map(n => `<button class="chip" data-compare="${esc(n)}" aria-pressed="${n === state.compare}" style="--c:${col.get(n)}"><i></i>With and without ${esc(P.low(n))}</button>`).join('')}</div>` : '') + (!room || !Object.keys(r.trend).length ? panel('Average day', P.daily(r, I, day) + (polar ? P.rose(r, I, { ...day, untitled: W >= 674 }) : ''))
      : polar ? `<div class="cols" style="grid-template-columns:minmax(0,1fr) ${right}px">${panel('Average day', P.daily(r, W - 14 - right - 34, { ...day, stack: true, height: free }))}${panel('Polar plot', P.rose(r, right - 34, { ...day, stack: true, height: Math.floor(free / n) }))}</div>`
      : panel('Average day', P.daily(r, I, { ...day, stack: true, height: free })));
  } else if (state.tab === 'events') {
    const half = W > 760 ? Math.floor((W - 14) / 2) - 34 : I, right = Math.floor((W - 14) * .34), k = Object.keys(C.eventSpectra(r)).length || 1;
    html = !names.length ? '<p class="none">No events in this recording</p>' : room ? `<div class="cols" style="grid-template-columns:minmax(0,1fr) ${right}px">${panel('Spectra at each event, mean ± SD', P.psd(r, W - 14 - right - 34, { height: Math.max(150, (room - 78) / k) }))}<div>${panel('Median power frequency', P.mpf(r, right - 34, Math.max(180, (room - 140) / 2)))}${panel('Band power in the hour before', P.before(r, right - 34, Math.max(180, (room - 140) / 2)))}</div></div>`
      : panel('Spectra at each event, mean ± SD', P.psd(r, I)) + `<div class="cols two" style="margin-top:14px">${panel('Median power frequency', P.mpf(r, half))}${panel('Band power in the hour before', P.before(r, half))}</div>`;
  } else {
    const n = Math.max(r.streams.length, r.power.length); if (!n) html = '<p class="none">No streamed signal in this recording</p>';
    else { const run = r.streams[state.run], pw = r.power[state.run], picks = run ? C.SIDES.map(s => run.channels.filter(c => c.side === s)) : []; let bar = n > 1 ? Array.from({ length: n }, (_, i) => `<button class="chip" data-run="${i}" aria-pressed="${i === state.run}">Run ${i + 1}${r.streams[i] ? `, ${Math.round(r.streams[i].channels[0].data.length / r.streams[i].channels[0].fs)} s` : ''}</button>`).join('') : '';
      bar += picks.map((p, i) => p.length > 1 ? `<label>${C.SIDES[i]} <select data-side="${i}">${p.map((c, j) => `<option value="${j}" ${(run._pick || [0, 0])[i] === j ? 'selected' : ''}>${esc(c.name.replace(/_/g, ' ').toLowerCase())}</option>`).join('')}</select></label>` : '').join(''); if (bar) html += `<div class="controls">${bar}</div>`;
      const beside = room && run && pw && W >= 940, right = beside ? Math.floor((W - 14) * .35) : 0, I2 = beside ? W - 14 - right - 34 : I, free = room - (bar ? 48 : 0), top = !room ? 520 : beside || !pw ? free - 66 : (free - 142) * .74, low = !room ? 236 : beside ? (free - 62) / Object.keys(pw.sides).length : run ? (free - 142) * .26 : Math.min(420, free - 62); let a = '', b = '';
      if (run) { const chosen = picks.map((p, i) => p[(run._pick || [0, 0])[i]]).filter(Boolean), show = chosen.length ? chosen : run.channels.slice(0, 2); a = panel('Streamed signal, 1 to 45 Hz', W < 700 ? show.map(c => P.stream([c], I, state.cache)).join('') : P.stream(show, I2, state.cache, top)); }
      if (pw) b = panel('Band power and stimulation', P.power(pw, beside ? right - 34 : I, Math.max(170, low))); html += beside ? `<div class="cols" style="grid-template-columns:minmax(0,1fr) ${right}px">${a}${b}</div>` : a + b; }
  }
  v.innerHTML = html;
}
function go(tab) { state.tab = tab; render(); $('main').scrollTop = 0; }
function wire() {
  const on = (s, fn) => $$('#view ' + s).forEach(b => b.onclick = () => { fn(b); });
  on('[data-event]', b => { const n = b.dataset.event; state.hide.has(n) ? state.hide.delete(n) : state.hide.add(n); draw(); $$('[data-event]').find(x => x.dataset.event === n).focus(); }); on('[data-compare]', b => { state.compare = b.dataset.compare; draw(); }); on('[data-run]', b => { state.run = +b.dataset.run; draw(); }); on('[data-set]', b => { state.set = +b.dataset.set; draw(); }); on('[data-go]', b => go(b.dataset.go)); on('[data-move]', b => { const w = windowOf(rec()), L = stretches(w), k = b.dataset.move; state.zoom = L[near(L, w) + +k]; draw(); const n = $(`[data-move="${k}"]`); (n.disabled ? $('#stretch') : n).focus(); });
  if ($('#stretch')) { $('#stretch').onchange = e => { state.zoom = e.target.value.split(',').map(Number); draw(); $('#stretch').focus(); }; $('#length').onchange = e => { const v = e.target.value; if (!v) return; const w = windowOf(rec()), d = +v, a = Math.floor((w.lim[0] + 1e-6) / d) * d; state.zoom = v === 'all' ? 'all' : a + d > w.all ? [w.all - d, w.all] : [a, a + d]; draw(); $('#length').focus(); }; }
  $$('[data-side]').forEach(s => s.onchange = () => { const run = rec().streams[state.run]; run._pick = [...(run._pick || [0, 0])]; run._pick[+s.dataset.side] = +s.value; draw(); });
  const svg = $('#timeline svg'), s = state.scale; if (!svg || !s) return; let from = null, mark, line;
  const make = (n, a) => { const e = document.createElementNS('http://www.w3.org/2000/svg', n); for (const k in a) e.setAttribute(k, a[k]); svg.append(e); return e; }, tall = svg.viewBox.baseVal.height, px = x => s.x + (x - s.lim[0]) / (s.lim[1] - s.lim[0]) * s.w, at = e => { const p = svg.getBoundingClientRect(); return Math.max(s.lim[0], Math.min(s.lim[1], s.lim[0] + ((e.clientX - p.left) * svg.viewBox.baseVal.width / p.width - s.x) / s.w * (s.lim[1] - s.lim[0]))); }, r = rec();
  svg.style.touchAction = 'pan-y'; svg.style.cursor = 'crosshair'; line = make('path', { stroke: P.ink(), 'stroke-width': .8, 'pointer-events': 'none' });
  svg.onpointerdown = e => { from = at(e); mark = make('rect', { fill: '#2b4a8b', 'fill-opacity': .15, height: tall }); svg.setPointerCapture(e.pointerId); };
  svg.onpointermove = e => { const v = at(e); line.setAttribute('d', `M${px(v)} 28V${tall - 46}`); if (from != null) { mark.setAttribute('x', px(Math.min(from, v))); mark.setAttribute('width', Math.abs(px(v) - px(from))); }
    const t = s.start + v * 864e5, near = r.events.find(x => !state.hide.has(x.name) && Math.abs(px((x.t - s.start) / 864e5) - px(v)) < 4); $('#readout').textContent = [moment(r, near ? near.t : t), near && near.name, ...C.SIDES.filter(k => r.trend[k]).map(k => { const d = r.trend[k]; let j = d.t.findIndex(x => x >= t); if (j < 0) j = d.t.length - 1; return `${k} ${Math.abs(d.t[j] - t) < 9e5 ? d.lfp[j] : 'no data'}`; })].filter(Boolean).join('   '); };
  svg.onpointercancel = () => { from = null; if (mark) mark.remove(); }; svg.onpointerup = e => { if (from == null) return; const v = at(e), a = Math.min(from, v), b = Math.max(from, v); from = null; mark.remove(); if (b - a > (s.lim[1] - s.lim[0]) * .01) { state.zoom = [a, b]; draw(); } }; svg.ondblclick = () => { state.zoom = null; draw(); };
}

/* ---------- settings ---------- */
const NIGHT = [21, 9]; let dark = [...NIGHT];
function options() { const r = rec(); $('#zone').options[0].textContent = `From the file (${r.clock.zone ? place(r.clock.zone) : utc(r.clock.minutes)})`; $('#zone').value = state.zone; $('#shift').value = r._shift || 0; $('#device').value = state.device; $('#from').value = dark[0]; $('#to').value = dark[1]; $('#outliers').value = C.settings.outliers ? 'show' : 'hide'; if (!$('#options').open) $('#options').showModal(); }
function apply() { state.zone = $('#zone').value; state.device = $('#device').value; rec()._shift = Math.max(-1440, Math.min(1440, Math.round(+$('#shift').value) || 0)); dark = [+$('#from').value, +$('#to').value]; P.night(...dark); C.settings.outliers = $('#outliers').value === 'show'; render(); }
function defaults() { $('#zone').value = $('#device').value = 'auto'; $('#shift').value = 0; [$('#from').value, $('#to').value] = NIGHT; $('#outliers').value = 'hide'; apply(); }

/* ---------- reports ---------- */
const chosen = () => $('#every').checked ? state.groups : [state.groups[$('#who').selectedIndex]];
function preview() { $('#sheets').innerHTML = bright(() => Report.pages(state.groups[$('#who').selectedIndex], helpers)); $('#sheets').scrollTop = 0; const g = state.groups[$('#who').selectedIndex]; $$('#sheets [data-field]').forEach(td => td.oninput = () => { g.fields[td.dataset.field] = td.innerText.replace(/\n$/, ''); if (td.dataset.field === 'id') $$('#sheets .band span').forEach(x => { x.textContent = g.fields.id; }); }); }
const fileName = g => `GyreDBS report ${g.fields.id || g.label}`.replace(/[^\p{L}\p{N} ._-]+/gu, ' ').trim();
function bright(make) { P.theme(false); try { return make(); } finally { P.theme(state.night); } }
function pdf() { const G = chosen(), title = document.title; $('#print').innerHTML = bright(() => G.map(g => Report.pages(g, helpers)).join('')); document.title = G.length > 1 ? 'GyreDBS reports' : fileName(G[0]); const done = () => { $('#print').innerHTML = ''; document.title = title; removeEventListener('afterprint', done); }; addEventListener('afterprint', done); print(); }
async function docx() { const b = $('#docx'), G = chosen(); b.disabled = true; b.textContent = 'Building'; P.theme(false); try { const files = [], used = new Set(); for (const g of G) { let n = fileName(g); while (used.has(n)) n += ' 2'; used.add(n); files.push([n + '.docx', await Report.word(g, helpers)]); } const many = files.length > 1, blob = many ? Report.zip(await Promise.all(files.map(async ([n, x]) => [n, new Uint8Array(await x.arrayBuffer())]))) : files[0][1], a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = many ? 'GyreDBS reports.zip' : files[0][0]; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); } catch (e) { alert(`The Word report could not be made: ${e.message}`); } P.theme(state.night); b.disabled = false; b.textContent = 'Save Word'; }

/* ---------- save figures: PNG on white, in the report colours, for the open recording ---------- */
function figures(r) {
  const f = clock(r), W = 1000, compare = state.compare ? new Set(r.events.filter(e => e.name === state.compare).map(e => Math.floor(f(e.t) / 864e5))) : null, day = { clock: f, compare, name: state.compare }, g = r.therapy[state.set], trend = Object.keys(r.trend).length, E = Object.keys(C.eventSpectra(r)).length, run = r.streams[state.run], pw = r.power[state.run], out = [];
  for (const s of C.SIDES) if (g && g.sides[s] || r.impedance.some(x => x.side === s)) out.push([`${s} lead`, () => P.lead(r, s, g)]);
  if (trend) out.push(['Timeline', () => P.timeline(r, W, { clock: f, zoom: windowOf(r).lim, hide: state.hide, legend: true }).svg], ['Average day', () => P.daily(r, W, day)]);
  if (C.SIDES.some(s => (C.rose(r, s, f) || {}).covered > .9)) out.push(['Polar plot', () => P.rose(r, W, day)]);
  if (E) out.push(['Event spectra', () => P.psd(r, W)], ['Median power frequency', () => P.mpf(r, 560)]);
  if (trend && r.events.length) out.push(['Band power before events', () => P.before(r, 560)]);
  if (run) out.push(['Streamed signal', () => { const pick = C.SIDES.map((s, i) => run.channels.filter(c => c.side === s)[(run._pick || [0, 0])[i]]).filter(Boolean); return P.stream(pick.length ? pick : run.channels.slice(0, 2), W, state.cache); }]);
  if (pw) out.push(['Band power and stimulation', () => P.power(pw, W)]); return out;
}
function ticked() { $('#save').disabled = !figures(rec()).some(([n]) => !state.skip.has(n)); }
function pick(open) { $('#figs').hidden = !open; $('#pick').setAttribute('aria-expanded', open); if (!open) return;
  $('#figs').innerHTML = figures(rec()).map(([n]) => `<label><input type="checkbox" value="${n}" ${state.skip.has(n) ? '' : 'checked'}>${n}</label>`).join('') || '<label>No figures in this recording</label>'; $$('#figs input').forEach(x => x.onchange = () => { x.checked ? state.skip.delete(x.value) : state.skip.add(x.value); ticked(); }); const first = $('#figs input'); if (first) first.focus(); }
async function saveFigures() {
  const b = $('#save'), r = rec(), base = `GyreDBS ${r._group.fields && r._group.fields.id || r._group.label} ${sessionDay(r)}`.replace(/[^\p{L}\p{N} ._-]+/gu, '').trim(); pick(false); b.disabled = true; say('');
  try { const L = bright(() => figures(r).filter(([n]) => !state.skip.has(n)).map(([n, make]) => [n, make()])), files = []; for (const [n, svg] of L) files.push([`${base} ${n}.png`, (await Report.png(svg, 3)).data]);
    const a = document.createElement('a'); a.href = URL.createObjectURL(files.length > 1 ? Report.zip(files) : new Blob([files[0][1]], { type: 'image/png' })); a.download = files.length > 1 ? `${base} figures.zip` : files[0][0]; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000);
  } catch (e) { say(`The figures could not be saved: ${e.message}`); } ticked();
}

/* ---------- day and night, screen recording ---------- */
const MOON = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M16.8 12.2A7.3 7.3 0 0 1 7.8 3.2a7.3 7.3 0 1 0 9 9Z"/></svg>', SUN = '<svg viewBox="0 0 20 20" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="10" cy="10" r="3.6"/><path d="M10 1.8v2M10 16.2v2M1.8 10h2M16.2 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"/></svg>';
function menu(open) { $('#menu').hidden = !open; $('#more').setAttribute('aria-expanded', open); if (open) $('#theme').focus(); }
function night(on) { state.night = on; document.documentElement.dataset.theme = on ? 'night' : 'day'; $('#theme').innerHTML = on ? SUN + 'Day' : MOON + 'Night'; P.theme(on); render(); }
let taping = null;
async function tape() {
  if (taping) return taping.stop(); const b = $('#stop'); if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia || !window.MediaRecorder) return say('This browser cannot record the screen.');
  let screen; try { screen = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, preferCurrentTab: true }); } catch { return say('Recording did not start. Choose a tab or window to share, and open the viewer in its own browser tab.'); }
  say(''); const type = ['video/mp4;codecs=avc1.640028', 'video/webm;codecs=vp9', 'video/webm'].find(t => MediaRecorder.isTypeSupported(t)), parts = [], from = Date.now(); taping = new MediaRecorder(screen, { mimeType: type, videoBitsPerSecond: 8e6 }); const show = () => { const s = Math.floor((Date.now() - from) / 1000); b.textContent = `Stop ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; }, timer = setInterval(show, 500); show(); b.hidden = false; $('#record').disabled = true;
  taping.ondataavailable = e => { if (e.data.size) parts.push(e.data); }; screen.getVideoTracks()[0].onended = () => { if (taping && taping.state !== 'inactive') taping.stop(); };
  taping.onstop = () => { clearInterval(timer); screen.getTracks().forEach(t => t.stop()); taping = null; b.hidden = true; $('#record').disabled = false; const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(parts, { type })); a.download = `GyreDBS recording.${type.includes('mp4') ? 'mp4' : 'webm'}`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); }; taping.start(1000);
}

/* ---------- start ---------- */
$('#theme').innerHTML = MOON + 'Night'; $('#theme').onclick = () => { menu(false); night(!state.night); $('#more').focus(); }; $('#record').onclick = () => { menu(false); tape(); }; $('#stop').onclick = tape;
$('#more').onclick = () => menu($('#menu').hidden); document.addEventListener('pointerdown', e => { if (!e.target.closest('.more')) menu(false); if (!e.target.closest('.split')) pick(false); }); $('#save').onclick = saveFigures; $('#pick').onclick = () => pick($('#figs').hidden); $('.split').onkeydown = e => { if (e.key === 'Escape' && !$('#figs').hidden) { pick(false); $('#pick').focus(); } }; $('.more').onkeydown = e => { if (e.key === 'Escape') { menu(false); $('#more').focus(); } if (/^Arrow(Up|Down)$/.test(e.key) && !$('#menu').hidden) { e.preventDefault(); (document.activeElement === $('#theme') && !$('#record').disabled ? $('#record') : $('#theme')).focus(); } };
$('#zone').add(new Option('From the file', 'auto')); for (const z of ['UTC', ...(Intl.supportedValuesOf ? Intl.supportedValuesOf('timeZone') : ['America/Halifax'])]) $('#zone').add(new Option(z.replace(/_/g, ' '), z));
for (const id of ['#from', '#to']) for (let h = 0; h < 24; h++) $(id).add(new Option(`${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`, h));
$('#scan').onclick = async () => { say(''); const x = await F.pickFolder({ now: false }); x === 'fallback' ? $('#folder').click() : receive(x); }; $('#add').onclick = () => $('#files').click();
for (const id of ['#folder', '#files']) $(id).onchange = e => { const x = F.fromInput(e.target.files), any = e.target.files.length; e.target.value = ''; if (any) receive(x); };
$('#find').oninput = rows; $$('[data-pick]').forEach(b => b.onclick = () => { for (const r of found.view) if (r.state === 'ready') r.include = b.dataset.pick === 'all' ? true : b.dataset.pick === 'none' ? false : !r.include; rows(); }); $('#load').onclick = load;
$$('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close()); $$('[data-open]').forEach(b => b.onclick = () => $('#' + b.dataset.open).showModal()); $('#gear').onclick = options; $('#synthetic').onclick = loadDemo;
for (const id of ['#zone', '#device', '#from', '#to', '#outliers']) $(id).onchange = apply; $('#shift').oninput = apply; $('#defaults').onclick = defaults;
$('#report').onclick = () => { $('#who').innerHTML = state.groups.map(g => `<option ${g === rec()._group ? 'selected' : ''}>${esc(g.label)}</option>`).join(''); $('#every').checked = false; $('#reports').showModal(); preview(); }; $('#who').onchange = preview; $('#pdf').onclick = pdf; $('#docx').onclick = docx;
$$('[role=tab]').forEach((t, i, all) => { t.onclick = () => go(t.dataset.tab); t.onkeydown = e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (k) { const n = all[(i + k + all.length) % all.length]; n.click(); n.focus(); } }; });
let depth = 0; const carries = e => e.dataTransfer && [...e.dataTransfer.types].includes('Files'), clear = () => { depth = 0; document.body.classList.remove('drop'); }; addEventListener('dragenter', e => { if (!carries(e)) return; e.preventDefault(); depth++; document.body.classList.add('drop'); }); addEventListener('dragleave', e => { if (carries(e) && --depth <= 0) clear(); }); addEventListener('dragover', e => { if (carries(e)) e.preventDefault(); }); addEventListener('drop', async e => { if (!carries(e)) return; e.preventDefault(); clear(); if ($('dialog[open]')) return; receive(await F.fromDrop(e.dataTransfer)); });
let timer, lastW = innerWidth; addEventListener('resize', () => { if (innerWidth === lastW && innerWidth <= 1020) return; lastW = innerWidth; clearTimeout(timer); timer = setTimeout(draw, 150); });
loadDemo().catch(e => say(`The synthetic recordings could not be opened (${e.message}).`));
