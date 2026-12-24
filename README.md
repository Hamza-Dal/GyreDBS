# Gyre

Gyre reads JSON session reports from Medtronic Percept neurostimulators and plots their contents. It is a single HTML page that runs locally in the browser.

To use it, open `docs/viewer.html`. It loads ten simulated recordings from six invented patients.

## Input

Gyre accepts files or folders. It lists the session reports it finds and marks duplicates and damaged files. Recordings can be assigned to patients by hand, or from a CSV or Excel file with the columns `RecordingID` (the six-digit time in the file name) and `PatientID`.

## Processing

**Time.** Timestamps are converted from UTC to the time zone given in the file. The difference between the device and programmer clocks at the session is subtracted when it is 2 minutes or more. Drift before the session is not modelled.

**Band power.** The 10-minute trend is plotted for each hemisphere. Values more than 10 interquartile ranges outside the quartiles are hidden from the timeline.

**Daily rhythm.** Trend samples are averaged by time of day in 10-minute bins (mean ± SD). The polar plot uses 20-minute bins, scaled from minimum to maximum. Values more than 20 median absolute deviations above the median are excluded. Days with and without a selected event can be compared.

**Events.** Each event spectrum is divided by its total power, then averaged by event type and hemisphere. Median power frequency is the frequency that divides the power in half. Band power before an event is the mean of the six preceding trend samples.

**Streaming.** Missing packets are identified from the packet times and left blank. Signals are filtered at 1–45 Hz. Spectrograms use 2-second Hamming windows with 90% overlap.

**Settings.** Stimulation parameters, active contacts, sensing contacts and impedance are read from the report.

## Output

Figures are shown on screen. A report for each patient can be saved as PDF or Word.

## Code

- `src/core.js`: parsing and calculations
- `src/plots.js`: figures
- `src/files.js`: file import
- `src/report.js`: patient reports
- `src/app.js`: interface
- `synthetic_data/`: simulated recordings
- `art/`: scripts for the home page drawings

`python build.py` builds the pages in `docs/`. `node test/core.test.js` runs the tests.

## Limitations

Survey, calibration and indefinite streaming data have not been tested on real files. Gyre is for research and is not a medical device. It is not affiliated with Medtronic.

## Licence

© 2026 Hamza Imtiaz. Non-commercial use is permitted with credit. Other uses require permission; see [LICENSE](LICENSE).

Contact: hamza@dal.ca
