# Gyre

A viewer for Medtronic Percept JSON session reports that runs in the browser. A gyre is the circle a bird of prey makes as it rises.

Open it at https://hamza-dal.github.io/Gyre/, or download this repository and open `docs/viewer.html`. There is nothing to install. It starts with ten synthetic recordings from six invented patients.

## Opening recordings

**Scan folder** searches a folder and its subfolders. **Add files** takes single files, and you can also drop files or folders on the page. A list then shows what was found, with duplicates and damaged files marked, so you can choose what to load and name the patient for each recording.

Percept files that have been de-identified no longer say who the patient is. If the folder holds a CSV or Excel file with the columns `RecordingID` and `PatientID`, the patients are filled in from it. `RecordingID` is the six-digit time in the file name:

```
RecordingID,PatientID
093015,1
141530,2
```

## Views

- **Overview:** contacts, impedance, stimulation, sensing, band power and events at a glance
- **Timeline:** band power over the whole recording with events and nights marked; drag to zoom
- **Daily rhythm:** the average day as a chart and a 24-hour polar plot, for all days or with and without a chosen event
- **Events:** spectra by event and side, median power frequency, and band power in the hour before
- **Streaming:** voltage, spectrum, spectrogram, and band power against stimulation

**Patient report** collects all recordings of one patient, or of every patient, as PDF or Word. Patient details and clinical history start blank and are typed in on the page.

The three-dot menu holds two more options. **Night** switches to dark colours. **Record screen** makes a video of the screen and saves it on your computer. It captures whatever is shown, so treat a recording of patient files as patient data.

## Clock

Percept files store times in UTC on the stimulator's own clock. The viewer finds the time zone in each file, including daylight saving, and checks it against the file's own UTC offset. It also compares the device's time with the clinic programmer's time at the session. A difference of 2 minutes or more is removed; a smaller one is treated as reading delay. Under **Settings** you can choose another time zone, adjust the time of a recording by a number of minutes, or use the device clock as recorded.

The device clock drifts slowly, and one file shows its error only at the session. Times months earlier are therefore less exact.

## Privacy

Files are read in the browser. The page has no server, blocks all network connections with a content security policy, and saves nothing. It never shows names, dates of birth, patient IDs or serial numbers from the files. Reports contain recording dates and whatever you type in, so treat them as patient data.

## Good to know

- Extreme band power values are hidden from the timeline and counted above it. **Settings** can show them. It also sets the hours shaded as night.
- Tested with Percept PC exports that contain timeline, event and streaming data. Survey, calibration and indefinite streaming sections are supported but have not been tested on real files.

## For developers

Edit the files in `src`, then run `python build.py` to rebuild `docs/viewer.html` and the home page `docs/index.html`. Run the tests with `node test/core.test.js`. The scripts in `art` draw the logo and the home page drawings. There are no dependencies.

## Limits of use

For research and teaching only. This is not a medical device and must not be used to make treatment decisions. It is independent and not affiliated with Medtronic.

## Licence and credit

© 2026 Hamza Imtiaz. All rights reserved. The source is on display but is not open source. You may run the viewer for non-commercial research, teaching and evaluation, with this credit:

> Imtiaz H. Gyre: a viewer for deep brain recordings (2026).

Commercial use, modified versions and redistribution need written permission. See [LICENSE](LICENSE). Contact: hamza@dal.ca

The home page uses the Instrument Sans font under the SIL Open Font License ([src/font-LICENSE.txt](src/font-LICENSE.txt)).

Built by Hamza Imtiaz.
