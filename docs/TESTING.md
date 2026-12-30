# Validation record

Build checks on 26 and 27 December 2026. All measurements below are software test results. No UNO Q or mechanical bench was connected.

| Check | Observed result |
|---|---|
| C++17 host executable | Passed all assertions for 500 samples, arithmetic mean, extrema, cooldown, both edges, rest, sparse and empty windows, and rollover |
| Python unittest | 16 passed, including MP4 range requests. Includes the C++ sampler through a simulated Router reply, real loopback HTTP, SQLite readback, malformed buffers, stale sequence fallback and summary validation. Covers role restrictions, account creation, session revocation, extended telemetry, dry-run delivery, deduplicated incidents and a synthetic RPC record through the real loopback HTTP server, write failure and retry, role checks, SQLite persistence, duplicate conflict, rate limit, static boundary, malformed data and legacy decoding |
| Node signal suite | 44 passed, including safety film chapters, queued playback on a static host and media cleanup. Includes independent numerical comparisons across 113 locations and 678 station traces, custom location checks, link validation, worker fallback equivalence, strict calibration text parsing, sample file round trips, cooldown, persistence, coverage gaps, load conservation, time step refinement, response scaling, inverse estimation, study CSV separation, budget arithmetic, Excel cell types, known-tone FFT, input timestamp validation, trial separation, gap detection, connection profiles, projected marker bounds, custom templates, 102 named locations and 11 virtual labs, 678 distinct simulated sequences, timing, light and 3D geometry, station coordinates, crossing order, traffic profiles, vehicle influence, quality, calibration, exact thresholds, persistence, recovery, scenarios, stale timestamps, CSV and novelty score |
| In-browser test harness | 360 checks passed on the final preview with one additional test location, including the six synchronized traces for each location, trial pin isolation, location filtering, Excel content checks, simulated worker failure, sharing, the 360 px comparison dialog, the 500-sample export, workbook content, reference and trial comparison, rejected partial logs, raw cursor, event suppression, selected trial evidence, bench widths and expanded joint switching and two CSV content checks. All 678 built-in stations plus six custom stations, map search, site isolation, manual component review and persistence, offline light, lighting, crossing start and stop, sensor detail, joint comparison, five scenarios, turntable, dark theme, widths 360/390/768/1024/1280, fifteen mobile pages, acknowledgment, cleared and captured baseline, replay, pause and export controls |
| Earlier network exports | Inspected a CSV with 66 unique site and joint pairs and a ten-entry parts CSV. A Sydney test pass completed across a lighting and joint change and produced six SYD rows. |
| Earlier bridge export | Downloaded the crossing CSV and inspected all six DEMO rows from 0 to 120 m. J-03 had the largest relative peak at 2.409 in that preview run. |
| Earlier bench downloads | CSV downloaded and parsed back into 131 synthetic windows. Text summary downloaded with 131 valid readings. A subsequent change freezes the export selection when the dialog opens. The UI harness passed again after that change. |
| Earlier single-site dashboard | The earlier public site loaded all six controls. J-05 selected the east diagonal at 96 m. Ask AI identified J-03 at 48 m with 15 transitions. The 21-second crossing completed with six peaks and J-03 highest at 2.39 on that run. No errors from the site appeared in the browser log. |
| Earlier public bench checks | Dashboard and 790-pixel turntable image loaded. High vibration showed warning, pressure drop showed critical, offline hid values, normal recovered, and a 24-window sample replay displayed the model result. |
| Synthetic model exercise | 2/84 held-out nominal windows flagged, 84/84 large negative shifts and 84/84 high-activity windows flagged. Six trials per group with 14 correlated windows each. This deliberately separated simulation does not estimate real-world accuracy. |

A separate playback check confirmed the [film](SAFETY-FILM.md) duration of 33 seconds, pause at 8 seconds, earlier closure at 25 seconds and direct jump to the vehicle scene at 17 seconds.

The browser checks covered the load study at five widths, elevation, station selection, zero-loss equality, playback, study export, blind fitting and inspection of the revealed case. The browser checks also covered heatmap filtering, opening a specific connection, the response map, alert ownership, synthetic model fitting, budget edits, spreadsheet controls and zero uncaught runtime errors. All six presentation slides opened in a separate navigation check. A generated workbook was opened with an independent spreadsheet reader. Browser print output and physical sensor behavior still require review.

The second C++17 host executable tested the standalone accelerometer logic with a simulated register bus, including signed values, rollover, sensor identity, a full queue, timeout and clipping. It does not exercise the board Wire or Serial implementations.

See the [moving load calculations](LOAD-STUDY.md) and [sensitivity results](STUDY-RESULTS.md). The projected study view uses Canvas 2D for drawing a three-dimensional frame. It runs independently of the optional WebGL renderer on Overview.

## Reproduce

From the project root on Linux, with Python 3.12, Node 22 or newer and a C++17 compiler, run

```bash
g++ -std=c++17 -Wall -Wextra -Werror tests/window.cpp -o /tmp/bg-window
/tmp/bg-window
g++ -std=c++17 -Wall -Wextra -Werror tests/capture.cpp -o /tmp/bg-capture
/tmp/bg-capture
python -m unittest discover -s tests -v
node --test tests/core.test.mjs
node tools/load_study.mjs
python tools/model.py
```

To run the dashboard checks in a browser, copy tests/panel.html beside web/index.html in a **temporary copy** of web. Serve only that copy, for example with `python -m http.server 8080 --bind 127.0.0.1 --directory COPY`. Open /panel.html in a fresh private profile. The count varies by one per saved custom site. The harness changes demo settings and needs a fresh state. Do not deploy the harness.

The browser provided no WebGL 2 context. The fallback was checked visually and interactively. The Node suite constructs all 339 location and lighting combinations using the real Three.js geometry, scene graph, water and camera with a non-rendering test sink. GPU rendering, shader compilation, frame rate and visual quality on a WebGL 2 device remain unverified.

The separate Playwright suite starts an isolated local server with a temporary database and tests authentication, stale signal suppression and the mocked notification API. Run in a virtual environment with

```bash
python -m pip install -r requirements-test.txt
python -m playwright install chromium
python tests/ui.py
```

This suite could not run here because the local Chromium launcher pointed to a missing executable. The separate browser checks above ran in the hosted browser. Actual OS notification delivery, denial behavior, the Windows launcher and the GitHub Actions workflow have not been verified. The workflow targets Ubuntu 24.04. No board toolchain was installed. After installing the core and libraries listed in HARDWARE.md, use Arduino IDE Verify or the CLI steps in .github/workflows/check.yml for both display settings.

## Physical checks still required

- [ ] Confirm the exact board revision, power, shared ground and module output voltage before connecting GPIO. Check divider output with a meter.
- [ ] Compile and flash the UNO Q sketch, verify one JSON frame per cycle and compare sample count and elapsed time against a reference clock.
- [ ] Compare monitored ADC against a known input. Test flat, rail and disconnected cases without applying an out-of-range voltage.
- [ ] Observe SW-420 idle and response, rising/falling transitions and 100 ms filtering. Test missed short pulses.
- [ ] Verify the optional OLED address, contrast and refresh. Keep LEDs off pending electrical validation.
- [ ] Verify the Arduino Router callback, Linux collector, credentials, unplug behavior, reconnection and persistence on a real board.
- [ ] Collect independent, labeled unloaded fixture trials. Recheck sensor positioning and drift after remounting. Use an independent reference before claiming a mechanical diagnosis.
