# BoltGuard AI operator guide

## Choose the right console

| Goal | Open | Data source |
|---|---|---|
| Simulate a moving load | [Load study](LOAD-STUDY.md) | Assumed dynamic model and synthetic displacement samples |
| Compare bridges | [Command centre](https://boltguard-ai.prosperousolm128.chatgpt.site/#operations) | Simulated network in this tab |
| Follow a vehicle | [Overview](https://boltguard-ai.prosperousolm128.chatgpt.site/#overview) | A relative, animated response at six model stations |
| Examine frequencies | [Signal lab](https://boltguard-ai.prosperousolm128.chatgpt.site/#lab) | Synthetic example, imported acceleration file or an optional receiver burst |
| Check wiring or estimate cost | [Components](https://boltguard-ai.prosperousolm128.chatgpt.site/#components) | Manual reviews and quotations saved on this browser |
| Record a device or assign an incident | [Private console](http://127.0.0.1:8765/#team) | Run the Python receiver first. Equipment and incidents live in local SQLite. |
| Present the project | [Presentation](https://boltguard-ai.prosperousolm128.chatgpt.site/presentation.html) | Use arrow keys or Next. Print / PDF includes all six slides. |

A location is a teaching example. The display combines a station model with a landscape, paint finish, sensor position and scale. Geometry and loading are illustrative. No live feeds, photographs of installed equipment, weather service or survey data are implied. A satellite link opens the approximate map location in an external service. Keep private coordinates out of public demonstrations.

The public host serves only the web folder. Keep receiver software and keys on a trusted computer. Hardware testing belongs on an unloaded, isolated bench fixture. Operational deployment would require authorization by the infrastructure owner, an independent structural engineer, qualified instrumentation, site-specific validation and an appropriate inspection programme.

## Start a private receiver

Extract the archive, open the inner boltguard folder in VS Code and select Python 3.12. The receiver uses the standard library. In PowerShell run the following commands. If you already started Start-Windows.bat, omit the second command.

```powershell
py -3.12 -m backend.operations
py -3.12 -m backend.server
```

1. Create an administrator using a new username of 3–32 letters, digits, dots, underscores or hyphens. Enter a unique password of 12–128 characters in the hidden prompt. There are no default passwords. Anyone with OS access to the project and database can create an administrator. Restrict that access.
2. On the **same computer**, open Receiver team at the private console. Sign in, then select **Register device**. The default collector sends as uno-q-01. Record the fixture, station, gateway, owner and inspection date. Assign a verified reference value or set baseline to zero to disable the receiver's contact rule. Save edits to the same device ID. Use separate IDs for separate instruments.
3. Choose **Monitor** to inspect the latest available windows. The collector setup is in the [README](../README.md). If running on the board, create the account in that installation with its Python interpreter and connect via the documented SSH tunnel. A Windows database and the board's database are independent.
4. Viewers can read the registry, windows and incidents. Engineers can also create or update equipment and change incidents. Administrators can add users and view recent audit events. The monitored device can use a team read session. Posting data always needs a separate writer key.
5. Sign out on the team page. Tokens expire after one hour or a server restart. A receiver restart invalidates all sessions. Browser alert notes, threshold preferences, quotations and manual reviews can remain on that browser profile. Use a private profile on shared computers and protect exported data. The prototype has no hosted identity provider, password recovery or remote account revocation service.

## Handle signal flags

- The browser alert centre supports acknowledgment, owner, work note and follow-up date. These are local annotations. Browser notifications require permission and an active tab. They do not change the shared receiver records.
- For a registered device the receiver compares two successive sequence numbers in the same session, up to 16 seconds apart. A repeated quality issue, contact deviation or high switch activity opens one pending incident per category. Quality gets first priority and contact deviation gets second. The thresholds belong to the equipment record. Adjusting the browser calibration does not update that record.
- The team view refreshes every 15 seconds while open. An overdue inspection or a previously seen stream silent for more than 16 seconds is checked on a team refresh or dispatch run. Verify wiring, mounting, sample timing and test conditions. Record a work note when assigning, escalating, reviewing or resolving a case. A persistent condition may open another incident after resolution.
- Run `python -m backend.dispatch` after receiver initialization to check the pending delivery count. This updates reminders but sends no mail. Optional delivery requires the environment variables BG_SMTP_HOST, BG_SMTP_USER, BG_SMTP_PASSWORD and BG_SMTP_TO, plus BG_SMTP_PORT if different from 465. Use an authorized mailbox, recipient and implicit TLS service. Only the explicit `python -m backend.dispatch --send` command attempts mail. Use one worker. Delivery can repeat after interruption. No credentials, active scheduler or third-party messaging service is included.

## Optional acceleration experiment

The [separate capture sketch](../firmware/Acceleration/Acceleration.ino) reads a 3.3 V compatible ADXL345 I²C breakout. It replaces the monitor sketch when flashed. Stop the collector before changing sketches. Use a second board for independent recording if the monitor must keep running. This experiment does not synchronize two boards.

1. With power off, verify the exact breakout, supply and pull-ups against its documentation, the [ADXL345 data sheet](https://www.analog.com/media/en/technical-documentation/data-sheets/adxl345.pdf) and [UNO Q pinout](https://docs.arduino.cc/resources/pinouts/ABX00162-full-pinout.pdf). Use compatible 3.3 V logic, common ground, Wire SDA/SCL, CS high at VDD I/O and ALT ADDRESS low for 0x53. Do not use a breakout that pulls the bus to 5 V. Do not connect the breakout until its interface is confirmed.
2. Verify and upload in Arduino IDE. Open the monitor at 115200 and send lowercase c. The sketch checks device identity, uses FIFO mode, nominal 100 Hz and ±2 g range. It rejects failed reads, a full FIFO, timeouts and clipped samples. Copy one successful block, including its header and exactly 128 rows, to a plain CSV file without monitor timestamps.
3. Time is reconstructed at the nominal 10 ms interval. The scale is nominally 0.0039 g per count. Validate zero, orientation, timebase and sensitivity against independent references before interpreting results. Reflash the standard monitoring sketch and restart the collector to resume A0 and D2 monitoring.
4. In Signal lab choose **Import acceleration**. The file must have the exact header `time_ms,x_g,y_g,z_g`, uniform timestamps within 2% of the mean interval and a power-of-two sample count from 32 to 4096. No extra units or blank columns. Choose X, Y or Z. Clear the import to restore the current source. A file changes only the waveform and spectrum.
5. The display removes the mean, calculates AC RMS and applies a Hann window to the FFT. Resolution is sample rate divided by sample count. A switch edge count alone cannot supply this spectrum. Disturbances, mounting resonance and aliasing can affect peaks. No frequency is mapped directly to bolt condition.

## Train and evaluate on labelled trials

1. Use **Run example** for a synthetic eight-trial exercise. The downloadable training sample shows the input layout. This does not train a model on real joints.
2. For bench trials, use a single identified fixture. Obtain a stable baseline under Calibration. Before each independent trial, select **History → Label next trial**, give it a unique ID and set **Reference** or **Adjusted**. Record at least five good windows. Mark intervening setup periods Unlabelled. Do not adjust a load-bearing connection. Record repeatability and independent reference measurements separately.
3. Collect at least three independent trials per class. Under Signal lab select **Labelled trials CSV**. This includes retained calibrated good windows with those two labels. Use one export per non-overlapping batch. Exports from successive overlapping time ranges contain duplicates.
4. Select **Train from files** and choose the CSV batch. The input must have a single device and source, no replay, no duplicate timestamps and one baseline and condition per trial. Up to 200 trials and 5 MB total are supported with the normal per-file limits.
5. The classifier compares median relative ADC change, edge count and ADC spread. It fits feature scales and class centroids again for each leave-one-trial-out split. Review missed changes and false alarms alongside sensitivity. Save the JSON evaluation before closing the tab. The comparison uses the last five consecutive good windows from a matching source and device. The distance margin is a separation measure. It is not a calibrated probability.
6. A label reflects what the operator entered. An exported source column cannot independently verify origin. Blind repeat trials across different mountings, temperatures and devices are still needed. The software does not infer remaining life or certify structural condition.

## Reports and cost

Use **Reports** to choose a retained range, download a three-sheet Excel workbook or print the inspection summary to PDF. The range ends at the latest retained window. Day and 30-day views can contain less data if the browser has a shorter history. Archive SQLite separately for long runs. Use **Components → Fixture budget** for quantities and local INR prices. A blank price is an unknown cost. Only priced items contribute to the quoted subtotal. Export Budget CSV and retain supplier quotations separately.
