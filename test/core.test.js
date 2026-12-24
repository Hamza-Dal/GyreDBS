const assert = require('assert'), fs = require('fs'), path = require('path'), Core = require('../src/core.js');
const folder = path.join(__dirname, '..', 'synthetic_data'), files = fs.readdirSync(folder).filter(f => f.endsWith('.json'));
assert.strictEqual(files.length, 10);
for (const f of files) { const r = Core.parseExport(JSON.parse(fs.readFileSync(path.join(folder, f), 'utf8')), f); assert(r.trend.Left.t.length === r.trend.Right.t.length && r.sensing.Left.hz > 0); }
// a 10 Hz sine has its spectral peak at 10 Hz
const x = Float64Array.from({ length: 5000 }, (_, i) => Math.sin(2 * Math.PI * 10 * i / 250)), s = Core.spectrogram(Core.bandpass(x, 250), 250);
assert(Math.abs(s.f[s.welch.indexOf(Math.max(...s.welch))] - 10) < .25);
// half of the power lies below the middle of a symmetric spectrum
assert(Math.abs(Core.medianFrequency([1, 2, 3], [1, 2, 1]) - 2) < 1e-9);
// daylight saving is applied by zone name
const clock = Core.localClock({}, { zone: 'America/Halifax' }); assert.strictEqual(clock(Date.UTC(2024, 0, 15, 12)) - Date.UTC(2024, 0, 15, 12), -4 * 36e5); assert.strictEqual(clock(Date.UTC(2024, 6, 15, 12)) - Date.UTC(2024, 6, 15, 12), -3 * 36e5);
// the clock is read from the file: a device 14 minutes ahead is corrected, a 1-minute difference is reading delay
const file = m => ({ SessionDate: '2024-07-15T12:00:00Z', ProgrammerUtcOffset: '-03:00', ProgrammerTimezone: 'Atlantic Daylight Time', DeviceInformation: { Initial: { DeviceDateTime: new Date(Date.UTC(2024, 6, 15, 12, m)).toISOString() } } });
const c14 = Core.readClock(file(14)); assert.strictEqual(c14.zone, 'America/Halifax'); assert.strictEqual(Core.localClock({ clock: c14 })(Date.UTC(2024, 6, 15, 12, 14)), Date.UTC(2024, 6, 15, 9)); assert.strictEqual(Core.readClock(file(1)).fast, 0);
// a zone name that contradicts the file's own offset is not trusted
assert.strictEqual(Core.readClock({ ...file(0), ProgrammerUtcOffset: '+02:00' }).zone, null);
// redacted identifiers never group files
assert.strictEqual(Core.identityKey({ PatientInformation: { Final: { PatientId: 'XXXXXXX' } } }), null);
assert.throws(() => Core.parseExport({ a: 1 }, 'x.json')); assert.throws(() => Core.parsePatientMap('RecordingID,PatientID\n093015,1\n093015,2'));
assert.deepStrictEqual(Core.readJson('{"a": 0012, "b": 0.5, "c": 0}'), { a: 12, b: .5, c: 0 }); assert.throws(() => Core.readJson('{"a": '));
console.log('All tests pass.');
