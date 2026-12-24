/* Reads Medtronic Percept JSON session reports and computes the numbers behind each figure.
   No network, no storage: everything runs on the data passed in. */
(function (root) {
'use strict';
const SIDES = ['Left', 'Right'];
const tail = v => typeof v === 'string' ? v.split('.').pop() : v;
const list = v => v == null ? [] : Array.isArray(v) ? v : [v];
const finite = a => a.filter(Number.isFinite);
const mean = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : NaN;
const sd = a => { if (a.length < 2) return NaN; const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1)); };
function quantile(a, q) { const s = finite(a).sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * q, l = Math.floor(i); return s[l] + (s[Math.min(l + 1, s.length - 1)] - s[l]) * (i - l); }
const median = a => quantile(a, .5);
const extent = a => { let lo = Infinity, hi = -Infinity; for (const v of a) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } return [lo, hi]; };

/* ---------- time ---------- */
function parseTime(v) { if (!v) return NaN; return Date.parse(/[Zz]|[+-]\d\d:\d\d$/.test(v) ? v : v + 'Z'); }
function parseOffset(text) { const m = /^([+-]?)(\d{1,2}):(\d{2})/.exec(text || ''); return m ? (m[1] === '-' ? -1 : 1) * (+m[2] * 60 + +m[3]) : null; }
const WINDOWS_ZONES = { Atlantic: 'America/Halifax', Eastern: 'America/New_York', Central: 'America/Chicago', Mountain: 'America/Denver', 'US Mountain': 'America/Phoenix', Pacific: 'America/Los_Angeles', Alaskan: 'America/Anchorage', Hawaiian: 'Pacific/Honolulu', Newfoundland: 'America/St_Johns', 'Canada Central': 'America/Regina', GMT: 'Europe/London', Greenwich: 'Atlantic/Reykjavik', 'W. Europe': 'Europe/Berlin', Romance: 'Europe/Paris', 'Central Europe': 'Europe/Budapest', 'Central European': 'Europe/Warsaw', 'E. Europe': 'Europe/Chisinau', FLE: 'Europe/Kiev', GTB: 'Europe/Bucharest', Israel: 'Asia/Jerusalem', Jerusalem: 'Asia/Jerusalem', Turkey: 'Europe/Istanbul', Russian: 'Europe/Moscow', Arab: 'Asia/Riyadh', Arabian: 'Asia/Dubai', India: 'Asia/Kolkata', China: 'Asia/Shanghai', Tokyo: 'Asia/Tokyo', Korea: 'Asia/Seoul', Taipei: 'Asia/Taipei', Singapore: 'Asia/Singapore', 'E. South America': 'America/Sao_Paulo', Argentina: 'America/Buenos_Aires', 'South Africa': 'Africa/Johannesburg', 'AUS Eastern': 'Australia/Sydney', 'E. Australia': 'Australia/Brisbane', 'W. Australia': 'Australia/Perth', 'New Zealand': 'Pacific/Auckland' };
function zoneOffset(zone) {
  const format = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }), cache = new Map();
  return t => { const key = Math.floor(t / 9e5); if (!cache.has(key)) { const p = {}; for (const x of format.formatToParts(key * 9e5)) p[x.type] = +x.value; cache.set(key, Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - key * 9e5); } return cache.get(key); };
}
/* Time zone and device-clock error, from the file itself. */
function readClock(raw) {
  const session = parseTime(raw.SessionDate), minutes = parseOffset(raw.ProgrammerUtcOffset), device = parseTime(((raw.DeviceInformation || {}).Initial || {}).DeviceDateTime);
  const named = raw.ProgrammerTimezoneId || WINDOWS_ZONES[String(raw.ProgrammerTimezone || '').replace(/ (Daylight|Standard|Summer) Time$/, '')]; let zone = null;
  try { if (named && (minutes == null || !Number.isFinite(session) || zoneOffset(named)(session) === minutes * 6e4)) zone = named; } catch { zone = null; }
  const gap = device - session, fast = Number.isFinite(gap) && Math.abs(gap) >= 12e4 && Math.abs(gap) <= 864e5 ? gap : 0;   /* under 2 min is reading delay */
  return { zone, minutes, fast, checked: Number.isFinite(gap) };
}
/* Returns f(device ms) -> corrected local wall-clock ms. options.zone: 'auto' or an IANA name; options.fast: 'auto' or minutes. */
function localClock(rec, options = {}) {
  const c = rec.clock || {}, fast = options.fast == null || options.fast === 'auto' ? c.fast || 0 : options.fast * 6e4, zone = !options.zone || options.zone === 'auto' ? c.zone : options.zone;
  const offset = zone ? zoneOffset(zone) : () => (c.minutes || 0) * 6e4; return t => t - fast + offset(t - fast);
}

/* ---------- import ---------- */
/* Some de-identified exports hold numbers such as 0000, which strict JSON does not allow. */
function readJson(text) { text = text.replace(/^\ufeff/, ''); try { return JSON.parse(text); } catch (e) { const fixed = text.replace(/("\s*:\s*-?)0+(?=\d)/g, '$1'); if (fixed === text) throw e; return JSON.parse(fixed); } }
const TIME_DOMAIN = { BrainSenseTimeDomain: 'Streaming', IndefiniteStreaming: 'Indefinite streaming', LfpMontageTimeDomain: 'Survey', SenseChannelTests: 'Sense channel test', CalibrationTests: 'Calibration test' };
const KNOWN = new Set(['PatientInformation', 'DeviceInformation', 'BatteryInformation', 'GroupUsagePercentage', 'LeadConfiguration', 'Stimulation', 'Groups', 'Impedance', 'GroupHistory', 'BrainSenseLfp', 'PatientEvents', 'EventSummary', 'DiagnosticData', 'SessionDate', 'SessionEndDate', 'ProgrammerTimezone', 'ProgrammerTimezoneId', 'ProgrammerUtcOffset', 'ProgrammerVersion', 'ProgrammerLocale', 'AbnormalEnd', 'FullyReadForSession', 'ReadAllStatus', 'FeatureInformationCode', 'BatteryReminder', ...Object.keys(TIME_DOMAIN)]);
const sideOf = c => /LEFT/i.test(c || '') ? 'Left' : /RIGHT/i.test(c || '') ? 'Right' : null;
const numbers = v => typeof v === 'string' ? v.split(',').filter(x => x.trim()).map(Number) : list(v).map(Number);

function packetGaps(ticks, sizes, fs) {
  if (ticks.length < 3 || ticks.length !== sizes.length) return [];
  const steps = ticks.slice(1).map((t, i) => t - ticks[i]), usual = median(steps), gaps = []; let index = 0;
  steps.forEach((d, i) => { index += sizes[i]; if (d > 1.5 * usual) gaps.push([index, Math.round((d - usual) * fs / 1000)]); });
  return gaps;
}
function fillGaps(data, gaps) {
  const missing = gaps.reduce((s, g) => s + g[1], 0), out = new Float64Array(data.length + missing); let from = 0, to = 0;
  for (const [index, n] of gaps) { for (; from < index; from++) out[to++] = data[from]; out.fill(NaN, to, to + n); to += n; }
  for (; from < data.length; from++) out[to++] = data[from];
  return out;
}

function parseExport(raw, fileName) {
  if (!raw || typeof raw !== 'object' || !(raw.DiagnosticData || raw.Groups || raw.BrainSenseTimeDomain)) throw new Error('This is not a Percept session report.');
  const stamp = /(\d{8})T(\d{6})/.exec(fileName || ''), diagnostic = raw.DiagnosticData || {}, notes = [];
  const rec = { file: fileName, recordingId: stamp ? stamp[2] : null, stamp: stamp ? stamp[1] + stamp[2] : null, date: parseTime(raw.SessionDate), clock: readClock(raw), notes };

  rec.trend = {};
  for (const side of SIDES) {
    const rows = [];
    for (const day of Object.values((diagnostic.LFPTrendLogs || {})['HemisphereLocationDef.' + side] || {})) for (const r of list(day)) { const t = parseTime(r.DateTime); if (Number.isFinite(t) && Number.isFinite(r.LFP)) rows.push([t, r.LFP, r.AmplitudeInMilliAmps ?? NaN]); }
    rows.sort((a, b) => a[0] - b[0]);
    if (rows.length) rec.trend[side] = { t: rows.map(r => r[0]), lfp: rows.map(r => r[1]), mA: rows.map(r => r[2]) };
  }
  rec.events = list(diagnostic.LfpFrequencySnapshotEvents).map(e => {
    const spectra = {};
    for (const [key, s] of Object.entries(e.LfpFrequencySnapshotEvents || {})) if (list(s.Frequency).length && s.Frequency.length === list(s.FFTBinData).length) spectra[tail(key)] = { f: s.Frequency, p: s.FFTBinData };
    return { t: parseTime(e.DateTime), name: String(e.EventName || 'Unnamed'), spectra };
  });

  rec.streams = [];
  for (const [section, kind] of Object.entries(TIME_DOMAIN)) {
    const runs = new Map();
    for (const c of list(raw[section])) {
      if (!list(c.TimeDomainData).length) continue;
      const key = c.FirstPacketDateTime || section, fs = c.SampleRateInHz || 250, gaps = packetGaps(numbers(c.TicksInMses), numbers(c.GlobalPacketSizes), fs);
      if (!runs.has(key)) runs.set(key, { kind, start: parseTime(c.FirstPacketDateTime), channels: [] });
      runs.get(key).channels.push({ name: String(c.Channel || 'Channel'), side: sideOf(c.Channel), fs, gaps, missing: gaps.reduce((s, g) => s + g[1], 0), data: fillGaps(c.TimeDomainData, gaps) });
    }
    rec.streams.push(...runs.values());
  }
  rec.power = list(raw.BrainSenseLfp).filter(r => list(r.LfpData).length).map(run => {
    const out = { start: parseTime(run.FirstPacketDateTime), sides: {} };
    for (const side of SIDES) { const rows = run.LfpData.filter(r => r[side]); if (rows.length) { const s = (run.TherapySnapshot || {})[side] || {}; out.sides[side] = { s: rows.map(r => (r.TicksInMs - rows[0].TicksInMs) / 1000), lfp: rows.map(r => r[side].LFP), mA: rows.map(r => r[side].mA), hz: s.FrequencyInHertz }; } }
    return out;
  });

  /* settings: take sensing from the active group when it has any, otherwise the first group that does */
  const groups = list((raw.Groups || {}).Initial).length ? raw.Groups.Initial : list((raw.Groups || {}).Final);
  const sensingGroups = [...groups].sort((a, b) => !!b.ActiveGroup - !!a.ActiveGroup).filter(g => list((g.ProgramSettings || {}).SensingChannel).length);
  rec.sensing = {};
  for (const c of list((sensingGroups[0] || { ProgramSettings: {} }).ProgramSettings.SensingChannel)) rec.sensing[tail(c.HemisphereLocation)] = { hz: (c.SensingSetup || {}).FrequencyInHertz, channel: tail(c.Channel) };
  const contact = e => { const m = /(\d)([abc])?$/i.exec(tail(e.Electrode) || ''); return m ? m[1] + (m[2] || '').toLowerCase() : 'case'; }, digits = { ZERO: 0, ONE: 1, TWO: 2, THREE: 3 };
  rec.therapy = list((raw.Groups || {}).Final).map(g => {
    const p = g.ProgramSettings || {}, cyc = (g.GroupSettings || {}).Cycling || {}, out = { id: (tail(g.GroupId) || '').replace('GROUP_', ''), active: !!g.ActiveGroup, cycle: cyc.Enabled ? [(cyc.OnDurationInMilliSeconds || 0) / 1000, (cyc.OffDurationInMilliSeconds || 0) / 1000] : null, sides: {} };
    for (const side of SIDES) {
      const program = list((p[side + 'Hemisphere'] || {}).Programs)[0], sense = list(p.SensingChannel).find(c => tail(c.HemisphereLocation) === side), x = program || sense; if (!x) continue;
      const state = list(x.ElectrodeState), negative = state.filter(e => /negative/i.test(e.ElectrodeStateResult)), total = negative.reduce((s, e) => s + (e.ElectrodeAmplitudeInMilliAmps || 0), 0);
      out.sides[side] = { amplitude: program ? x.AmplitudeInMilliAmps : total ? Math.round(total * 10) / 10 : x.SuspendAmplitudeInMilliAmps, width: x.PulseWidthInMicroSecond, rate: x.RateInHertz ?? p.RateInHertz, negative: negative.map(contact), positive: state.filter(e => /positive/i.test(e.ElectrodeStateResult)).map(contact),
        sensing: sense ? { hz: (sense.SensingSetup || {}).FrequencyInHertz, levels: String(tail(sense.Channel) || '').split('_').filter(w => w in digits).map(w => digits[w]) } : null };
    }
    return out;
  }).filter(g => Object.keys(g.sides).length);
  const info = (raw.DeviceInformation || {}).Final || {}, battery = raw.BatteryInformation || {}, leads = list((raw.LeadConfiguration || {}).Final);
  rec.device = { name: info.Neurostimulator, model: info.NeurostimulatorModel, battery: battery.BatteryPercentage, months: battery.EstimatedBatteryLifeMonths, leads: leads.map(l => ({ side: tail(l.Hemisphere), target: (t => t && t.length < 5 ? t.toUpperCase() : t)(tail(l.LeadLocation)) })) };
  rec.impedance = [];
  for (const t of list(raw.Impedance)) for (const h of list(t.Hemisphere)) for (const r of list((h.SessionImpedance || {}).Monopolar)) rec.impedance.push({ side: tail(h.Hemisphere), contact: contact({ Electrode: r.Electrode2 }), ohms: r.ResultValue });

  for (const k of Object.keys(raw)) if (!KNOWN.has(k) && list(raw[k]).length && JSON.stringify(raw[k]) !== '{}') notes.push(`Section not shown: ${k}.`);
  const empty = rec.events.filter(e => !Object.keys(e.spectra).length).length;
  if (empty) notes.push(`${empty} of ${rec.events.length} events have no spectrum.`);
  for (const run of rec.streams) { const lost = Math.max(...run.channels.map(c => c.missing)); if (lost) notes.push(`${run.kind}: ${(lost / run.channels[0].fs).toFixed(1)} s of signal lost in transmission.`); }
  const ends = SIDES.filter(s => rec.trend[s]).map(s => rec.trend[s].t.at(-1)), idle = (rec.date + rec.clock.fast - Math.max(...ends)) / 864e5;
  if (ends.length && idle > 1.5) notes.push(`The timeline stops ${Math.round(idle)} days before this session.`);
  return rec;
}

/* In-memory key used only to group files from one patient. It is never displayed. */
function identityKey(raw) {
  const real = v => { const s = String(v ?? '').trim(); return s && new Set(s.toLowerCase()).size > 1 && !/anon|redact|removed|unknown|^n\/?a$|^none$/i.test(s) ? s : null; };
  for (const [block, field] of [['PatientInformation', 'PatientId'], ['DeviceInformation', 'NeurostimulatorSerialNumber']]) for (const part of ['Final', 'Initial']) { const v = real(((raw[block] || {})[part] || {})[field]); if (v) return field + ':' + v; }
  return null;
}

/* ---------- long-term band power ---------- */
const settings = { outliers: false };
function timeline(rec, side) {
  const d = rec.trend[side]; if (!d) return null; if (settings.outliers) return { t: d.t, lfp: d.lfp, hidden: 0 };
  const q1 = quantile(d.lfp, .25), q3 = quantile(d.lfp, .75), w = 10 * (q3 - q1); let hidden = 0;
  return { t: d.t, lfp: d.lfp.map(v => v < q1 - w || v > q3 + w ? (hidden++, NaN) : v), hidden };
}
function daily(rec, side, clock, dayFilter) {
  const d = rec.trend[side]; if (!d) return null;
  const days = new Map();
  d.t.forEach((t, i) => { const l = clock(t), day = Math.floor(l / 864e5); if (dayFilter && !dayFilter(day)) return; if (!days.has(day)) days.set(day, new Float64Array(144).fill(NaN)); days.get(day)[Math.min(143, Math.round((l - day * 864e5) / 6e5))] = d.lfp[i]; });
  const all = finite([].concat(...[...days.values()].map(a => Array.from(a)))), m = median(all), limit = m + 20 * median(all.map(v => Math.abs(v - m)));
  const out = { minutes: [], mean: [], sd: [], days: days.size };
  for (let b = 0; b < 144; b++) { const v = [...days.values()].map(a => a[b]).filter(x => Number.isFinite(x) && x <= limit); if (v.length) { out.minutes.push(b * 10); out.mean.push(mean(v)); out.sd.push(sd(v)); } }
  return out;
}
function rose(rec, side, clock, bins = 72, dayFilter) {
  const d = rec.trend[side]; if (!d) return null;
  const m = median(d.lfp), limit = m + 20 * median(d.lfp.map(v => Math.abs(v - m))), b = Array.from({ length: bins }, () => []);
  d.t.forEach((t, i) => { if (d.lfp[i] <= limit) { const l = clock(t); if (dayFilter && !dayFilter(Math.floor(l / 864e5))) return; b[Math.floor((l - Math.floor(l / 864e5) * 864e5) / 864e5 * bins)].push(d.lfp[i]); } });
  const v = b.map(mean), [lo, hi] = extent(v), covered = v.filter(Number.isFinite).length;
  let peak = -1; v.forEach((x, i) => { if (Number.isFinite(x) && (peak < 0 || x > v[peak])) peak = i; });
  return { mean: v, norm: v.map(x => (x - lo) / (hi - lo)), covered: covered / bins, peakHour: (peak + .5) * 24 / bins };
}
/* Six trend samples (1 h) up to each event, as in the original analysis; events closer than that to the previous one are skipped. */
function summary(raw) {
  const d = (raw && raw.DiagnosticData) || {}, days = Object.values((d.LFPTrendLogs || {})['HemisphereLocationDef.Left'] || (d.LFPTrendLogs || {})['HemisphereLocationDef.Right'] || {});
  return { hours: days.reduce((s, x) => s + list(x).length, 0) / 6, events: list(d.LfpFrequencySnapshotEvents).length, streams: Object.keys(TIME_DOMAIN).reduce((s, k) => s + new Set(list(raw[k]).map(c => c.FirstPacketDateTime)).size, 0) };
}
function beforeEvents(rec, side, n = 6) {
  const d = rec.trend[side], out = {}; if (!d) return out; let last = -Infinity;
  for (const e of [...rec.events].filter(e => Object.keys(e.spectra).length).sort((a, b) => a.t - b.t)) {
    let j = -1; for (let lo = 0, hi = d.t.length - 1; lo <= hi;) { const k = (lo + hi) >> 1; if (d.t[k] < e.t) { j = k; lo = k + 1; } else hi = k - 1; }
    if (j < n - 1 || j >= d.t.length - 1 || e.t - d.t[j - n + 1] > (n + 2) * 6e5 || j - n + 1 <= last) continue;
    last = j; (out[e.name] ||= []).push(mean(d.lfp.slice(j - n + 1, j + 1)));
  }
  return out;
}

/* ---------- event spectra ---------- */
function medianFrequency(f, p) {
  const k = f.map((x, i) => [x, p[i]]).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b) && b >= 0); const total = k.reduce((s, r) => s + r[1], 0);
  if (k.length < 2 || total <= 0) return NaN; let sum = 0;
  for (let i = 0; i < k.length; i++) { const next = sum + k[i][1]; if (next >= total / 2) { const lo = i ? (k[i][0] + k[i - 1][0]) / 2 : k[0][0] - (k[1][0] - k[0][0]) / 2, hi = i < k.length - 1 ? (k[i][0] + k[i + 1][0]) / 2 : k[i][0] + (k[i][0] - k[i - 1][0]) / 2; return lo + (hi - lo) * (total / 2 - sum) / k[i][1]; } sum = next; }
  return NaN;
}
function eventSpectra(rec) {
  const out = {};
  for (const e of rec.events) for (const side of SIDES) { const s = e.spectra[side]; if (!s) continue; const total = s.p.reduce((a, b) => a + b, 0); if (total <= 0) continue; const g = ((out[e.name] ||= {})[side] ||= { f: s.f, all: [], mpf: [] }); if (s.f.length !== g.f.length) continue; g.all.push(s.p.map(v => v / total)); g.mpf.push(medianFrequency(s.f, s.p)); }
  for (const e of Object.values(out)) for (const g of Object.values(e)) { g.n = g.all.length; g.mean = g.f.map((_, i) => Math.max(0, mean(g.all.map(a => a[i])))); g.sd = g.f.map((_, i) => sd(g.all.map(a => a[i]))); g.mpfOfMean = medianFrequency(g.f, g.mean); }
  return out;
}

/* ---------- streamed signal ---------- */
function fft(re, im, inverse) {
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
  for (let len = 2; len <= n; len <<= 1) { const a = (inverse ? 2 : -2) * Math.PI / len, h = len / 2, cr = new Float64Array(h), ci = new Float64Array(h); for (let k = 0; k < h; k++) { cr[k] = Math.cos(a * k); ci[k] = Math.sin(a * k); }
    for (let i = 0; i < n; i += len) for (let k = 0; k < h; k++) { const u = i + k, v = u + h, xr = re[v] * cr[k] - im[v] * ci[k], xi = re[v] * ci[k] + im[v] * cr[k]; re[v] = re[u] - xr; im[v] = im[u] - xi; re[u] += xr; im[u] += xi; } }
  if (inverse) for (let i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
}
function bandpass(x, fs, low = 1, high = 45) {
  const good = finite(Array.from(x)), m = mean(good), pad = 2 * fs, n = 2 ** Math.ceil(Math.log2(x.length + 2 * pad)), re = new Float64Array(n), im = new Float64Array(n);
  for (let i = 0; i < x.length; i++) re[i + pad] = Number.isFinite(x[i]) ? x[i] - m : 0;
  for (let i = 0; i < pad; i++) { re[pad - 1 - i] = re[pad + i]; re[pad + x.length + i] = re[pad + x.length - 1 - i]; }
  fft(re, im); for (let k = 0; k < n; k++) { const f = Math.min(k, n - k) * fs / n, gain = f < low ? 1 / (1 + ((low - f) / .1) ** 4) : f > high ? 1 / (1 + ((f - high) / .5) ** 4) : 1; re[k] *= gain; im[k] *= gain; }
  re[0] = im[0] = 0; fft(re, im, true);
  return Float64Array.from(x, (v, i) => Number.isFinite(v) ? re[i + pad] : NaN);
}
/* 2-s Hamming windows, 90% overlap, one-sided power density. Windows that touch a gap are left blank. */
function spectrogram(x, fs, maxHz = 45) {
  const w = Math.round(2 * fs), step = Math.max(1, Math.round(w * .1)), n = 2 ** Math.ceil(Math.log2(4 * fs)), win = Float64Array.from({ length: w }, (_, i) => .54 - .46 * Math.cos(2 * Math.PI * i / (w - 1))), norm = fs * win.reduce((s, v) => s + v * v, 0), bins = Math.floor(maxHz * n / fs) + 1;
  const times = [], cols = [], f = Array.from({ length: bins }, (_, k) => k * fs / n);
  for (let s = 0; s + w <= x.length; s += step) {
    times.push((s + w / 2) / fs); let ok = true; const re = new Float64Array(n), im = new Float64Array(n);
    for (let i = 0; i < w; i++) { const v = x[s + i]; if (!Number.isFinite(v)) { ok = false; break; } re[i] = v * win[i]; }
    if (!ok) { cols.push(null); continue; } fft(re, im); const p = new Float64Array(bins); for (let k = 0; k < bins; k++) p[k] = (k ? 2 : 1) * (re[k] ** 2 + im[k] ** 2) / norm; cols.push(p);
  }
  const good = cols.filter(Boolean), welch = f.map((_, k) => mean(good.map(c => c[k])));
  return { times, f, cols, welch };
}

function parsePatientMap(text) {
  const rows = text.replace(/^\ufeff/, '').split(/\r?\n/).filter(r => r.trim()).map(r => r.split(',').map(c => c.trim().replace(/^"|"$/g, ''))), head = rows.shift() || [], a = head.indexOf('RecordingID'), b = head.indexOf('PatientID');
  if (a < 0 || b < 0) throw new Error('The patient list needs the columns RecordingID and PatientID.');
  const map = new Map(); for (const r of rows) { if (!r[a] || !r[b]) continue; let k = r[a]; const m = /(\d{8})T?(\d{6})/.exec(k); if (m) k = m[1] + m[2]; else if (/^\d{1,5}$/.test(k)) k = k.padStart(6, '0'); if (map.has(k) && map.get(k) !== r[b]) throw new Error(`Recording ${k} is listed under two patients.`); map.set(k, r[b]); }
  return map;
}

const eventNames = rec => [...new Set(rec.events.map(e => e.name))].sort();

const api = { SIDES, settings, readJson, eventNames, summary, readClock, parseExport, identityKey, parsePatientMap, localClock, timeline, daily, rose, beforeEvents, eventSpectra, medianFrequency, bandpass, spectrogram, quantile, median, mean, sd, extent, finite };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Core = api;
})(typeof window !== 'undefined' ? window : globalThis);
