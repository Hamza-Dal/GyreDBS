# Gyre

Gyre reads JSON session reports from Medtronic Percept neurostimulators and plots their contents. It is a single HTML page that runs locally in the browser.

To use it, open `docs/viewer.html`. It loads ten simulated recordings from six invented patients.

![Overview of one simulated recording](images/overview.png)

## Input

Gyre accepts files or folders. It lists the session reports it finds and marks duplicates and damaged files. Recordings can be assigned to patients by hand, or from a CSV or Excel file with the columns `RecordingID` (the six-digit time in the file name) and `PatientID`.

## Processing

![Block diagram: session reports are imported and converted to local time, then band power, event spectra, streamed signals and device settings are processed separately and shown as figures and a patient report](images/processing.svg)

IQR: interquartile range. MAD: median absolute deviation. Drift of the device clock before the session is not modelled.

## Output

All examples use the simulated recordings. The figures for each patient can be saved as a PDF or Word report.

**Timeline.** Band power over 21 days. Shading marks night; vertical lines mark events (blue: normal, red: seizure).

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
- `synthetic_data/`: simulated recordings
- `art/`: scripts for the home page drawings
- `images/`: figures in this file

`python build.py` builds the pages in `docs/`. `node test/core.test.js` runs the tests.

## Limitations

Survey, calibration and indefinite streaming data have not been tested on real files. Gyre is for research and is not a medical device. It is not affiliated with Medtronic.

## Licence

© 2026 Hamza Imtiaz. Non-commercial use is permitted with credit. Other uses require permission; see [LICENSE](LICENSE).

Contact: hamza@dal.ca
