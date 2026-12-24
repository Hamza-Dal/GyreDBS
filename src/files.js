/* Finds Percept exports in files or folders, checks them, and spots duplicates. Also reads patient lists (CSV or Excel). */
(function (root) {
'use strict';
const C = root.Core, skipFolders = /^(\.|node_modules$|__pycache__$|\$recycle)/i, MAX = 400e6;
const wanted = n => /\.(json|csv|xlsx)$/i.test(n) && !/^(~\$|\._)/.test(n);
/* cyrb53: a fast 53-bit hash, enough to spot identical exports */
function hash(s) { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); }

/* ---------- collecting ---------- */
async function walkHandle(dir, path, out, stop) { for await (const [name, h] of dir.entries()) { if (stop.now) return; if (h.kind === 'directory') { if (!skipFolders.test(name)) await walkHandle(h, path + name + '/', out, stop).catch(() => out.unreadable++); } else if (wanted(name)) { try { out.push({ name, path, file: await h.getFile() }); } catch { out.unreadable++; } } } }
async function walkEntry(e, path, out) { if (e.isFile) { if (wanted(e.name)) out.push({ name: e.name, path, file: await new Promise((y, n) => e.file(y, n)) }); return; } if (skipFolders.test(e.name)) return; const r = e.createReader(); for (;;) { const part = await new Promise((y, n) => r.readEntries(y, n)); if (!part.length) break; for (const x of part) await walkEntry(x, path + e.name + '/', out); } }
const fromInput = files => [...files].filter(f => wanted(f.name) && !(f.webkitRelativePath || '').split('/').slice(0, -1).some(p => skipFolders.test(p))).map(f => ({ name: f.name, path: (f.webkitRelativePath || '').split('/').slice(0, -1).join('/') + (f.webkitRelativePath ? '/' : ''), file: f }));
/* Resolves to a list, null if cancelled, or 'fallback' where the browser has no folder picker. */
async function pickFolder(stop) { if (!root.showDirectoryPicker) return 'fallback'; let dir; try { dir = await root.showDirectoryPicker({ mode: 'read' }); } catch (e) { return e.name === 'AbortError' ? null : 'fallback'; } const out = []; out.unreadable = 0; await walkHandle(dir, dir.name + '/', out, stop); return out; }
async function fromDrop(transfer) { const entries = [...transfer.items].map(i => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), out = []; if (!entries.length) return fromInput(transfer.files); for (const e of entries) await walkEntry(e, '', out); return out; }

/* ---------- Excel patient list ---------- */
async function unzip(buffer) {
  const v = new DataView(buffer), out = {}; let e = buffer.byteLength - 22; while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--; if (e < 0) throw new Error('Not a readable Excel file.');
  let p = v.getUint32(e + 16, true); for (let i = v.getUint16(e + 10, true); i > 0; i--) { const method = v.getUint16(p + 10, true), size = v.getUint32(p + 20, true), n = v.getUint16(p + 28, true), at = v.getUint32(p + 42, true), name = new TextDecoder().decode(new Uint8Array(buffer, p + 46, n)); p += 46 + n + v.getUint16(p + 30, true) + v.getUint16(p + 32, true); if (!/sharedStrings\.xml$|worksheets\/sheet\d+\.xml$/.test(name)) continue; const start = at + 30 + v.getUint16(at + 26, true) + v.getUint16(at + 28, true), bytes = new Uint8Array(buffer, start, size); out[name] = await new Response(method ? new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw')) : bytes).text(); }
  return out;
}
async function excelRows(file) {
  const z = await unzip(await file.arrayBuffer()), xml = t => new DOMParser().parseFromString(t, 'text/xml'), shared = z['xl/sharedStrings.xml'] ? [...xml(z['xl/sharedStrings.xml']).getElementsByTagName('si')].map(s => [...s.getElementsByTagName('t')].map(t => t.textContent).join('')) : [], sheets = [];
  for (const k of Object.keys(z).filter(k => k.includes('worksheets/')).sort()) sheets.push([...xml(z[k]).getElementsByTagName('row')].map(r => { const o = {}; for (const c of r.getElementsByTagName('c')) { const col = c.getAttribute('r').replace(/\d/g, ''), v = c.getElementsByTagName('v')[0], t = c.getAttribute('t'); o[col] = t === 's' ? shared[+v?.textContent] : t === 'inlineStr' ? c.textContent : v?.textContent; } return o; }));
  return sheets;
}
async function patientList(item) {
  if (/\.csv$/i.test(item.name)) { const text = await item.file.text(); return /^\ufeff?[^\n]*RecordingID/.test(text) ? C.parsePatientMap(text) : null; }
  for (const rows of await excelRows(item.file)) { const h = rows.findIndex(r => Object.values(r).includes('RecordingID') && Object.values(r).includes('PatientID')); if (h < 0) continue; const col = n => Object.keys(rows[h]).find(k => rows[h][k] === n), a = col('RecordingID'), b = col('PatientID'); return C.parsePatientMap('RecordingID,PatientID\n' + rows.slice(h + 1).filter(r => r[a] && r[b]).map(r => `${r[a]},${String(r[b]).replace(/\.0$/, '')}`).join('\n')); }
  return null;
}

/* ---------- checking ---------- */
async function inspect(items, progress, stop, known = new Map()) {
  const rows = [], seen = new Map(known), map = new Map(), problems = []; let done = 0;
  for (const it of items.filter(i => !/\.json$/i.test(i.name))) { try { const m = await patientList(it); if (m) for (const [k, v] of m) map.set(k, v); } catch (e) { problems.push(`${it.name}: ${e.message}`); } }
  const named = i => +/\d{8}T\d{6}/.test(i.name), json = items.filter(i => /\.json$/i.test(i.name)).sort((a, b) => named(b) - named(a) || a.path.length - b.path.length || a.name.localeCompare(b.name));
  for (const it of json) {
    if (stop.now) break; progress(++done, json.length, it.name); await new Promise(r => setTimeout(r));
    const row = { ...it, include: false }; rows.push(row);
    if (it.file.size > MAX) { row.state = 'too-large'; continue; }
    let text, raw; try { text = await it.file.text(); } catch { row.state = 'unreadable'; continue; }
    if (!/"(DiagnosticData|BrainSenseTimeDomain|LeadConfiguration)"/.test(text)) { row.state = 'other'; try { JSON.parse(text.replace(/^\ufeff/, '')); } catch { if (/Report_Json|percept/i.test(it.name)) row.state = 'damaged'; } continue; }
    try { raw = C.readJson(text); row.rec = C.parseExport(raw, it.name); } catch { row.state = 'damaged'; continue; }
    row.info = C.summary(raw); row.key = C.identityKey(raw); row.rec.id = hash(JSON.stringify(raw)); row.rec._key = row.key;
    const twin = seen.get(row.rec.id); if (twin) { row.state = 'duplicate'; row.twin = twin; row.renamed = twin.name.replace(/_?anon_?/ig, '') !== it.name.replace(/_?anon_?/ig, ''); if (twin.copies) twin.copies.push(row); continue; }
    row.state = 'ready'; row.include = true; row.copies = []; seen.set(row.rec.id, row);
  }
  for (const r of rows) if (r.rec) r.patient = map.get(r.rec.stamp) || map.get(r.rec.recordingId) || '';
  return { rows, map, problems };
}
root.Files = { pickFolder, fromInput, fromDrop, inspect, hash };
})(window);
