<img src="images/home.png" alt="GyreDBS, a viewer for Medtronic Percept neurostimulator recordings, with a screenshot of one synthetic recording. GyreDBS reads and plots exported session reports. Runs completely locally.">

**[Open GyreDBS](https://hamza-dal.github.io/GyreDBS/viewer.html)** | [Home page](https://hamza-dal.github.io/GyreDBS/) | [Instructions](#instructions) | [About](#about) | [License](#license)

## Instructions

<table>
<tr><td width="26%" valign="top"><b>1. Open your files</b><br><br>Choose Scan folder or Add files, and pick the JSON session reports. To try GyreDBS first, use the synthetic recordings already there.</td><td><img src="src/steps/1-open.webp" width="620" alt="Open your files"></td></tr>
<tr><td width="26%" valign="top"><b>2. Select recordings</b><br><br>Tick the ones to include, check the patient for each, then choose Load.</td><td><img src="src/steps/2-select.webp" width="620" alt="Select recordings"></td></tr>
<tr><td width="26%" valign="top"><b>3. Look through the views</b><br><br>Pick a recording on the left, then switch views with the tabs.</td><td><img src="src/steps/3-explore.webp" width="620" alt="Look through the views"></td></tr>
<tr><td width="26%" valign="top"><b>4. Adjust the settings</b><br><br>Set the time zone and night hours, and show or hide extreme values.</td><td><img src="src/steps/4-settings.webp" width="620" alt="Adjust the settings"></td></tr>
<tr><td width="26%" valign="top"><b>5. Save figures or a report</b><br><br>Save figures saves the ticked figures as images. Patient report saves as PDF or Word.</td><td><img src="src/steps/5-report.webp" width="620" alt="Save figures or a report"></td></tr>
</table>

GyreDBS accepts files or folders. It lists the session reports it finds and marks duplicates and damaged files. Recordings can be assigned to patients by hand, or from a CSV or Excel file with the columns `RecordingID` (the six-digit time in the file name) and `PatientID`.

## About

GyreDBS is made by Hamza Imtiaz.<br>
hamza@dal.ca

Files are read on your own computer. Nothing is kept after the page closes.

All data provided is synthetic. Prototype, research-grade scripts consolidated into a GUI with the assistance of Claude Opus 5.6 and Codex Sol 6.1.

## Processing

![Block diagram: session reports are imported and converted to local time, then band power, event spectra, streamed signals and device settings are processed separately and shown as figures and a patient report](images/processing.svg)

IQR: interquartile range. MAD: median absolute deviation. Drift of the device clock before the session is not modelled.

## Figures

**Timeline.** Band power, from one day at a time to the whole recording. Shading marks night; vertical lines mark events (blue: normal, red: seizure).

![Timeline of band power](images/timeline.png)

**Daily rhythm.** Average day and polar plot. Days with and without a selected event can be compared.

![Average day and polar plots](images/daily.png)

**Events.** Spectra by event type and hemisphere. The dashed line is the median power frequency (MPF).

![Event spectra](images/events.png)

**Streaming.** Voltage, spectrum and spectrogram. Gaps are missing packets.

![Streamed signal](images/streaming.png)

## Code

- `src/core.js`: parsing and calculations
- `src/plots.js`: figures
- `src/files.js`: file import
- `src/report.js`: patient reports
- `src/app.js`: interface
- `src/home.html`: home page
- `synthetic_data/`: synthetic recordings
- `art/`: scripts for the logo and screenshots
- `images/`: figures in this file

`python build.py` builds the pages in `docs/`. `node test/core.test.js` runs the tests.

## License

© 2026 Hamza Imtiaz. Non-commercial use is permitted with credit. Other uses require permission; see [LICENSE](LICENSE).
