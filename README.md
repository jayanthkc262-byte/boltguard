# BoltGuard AI – Smart Bolt Loosening Detection System

**[Open the interactive dashboard](https://boltguard-ai.prosperousolm128.chatgpt.site/)** · [Hardware and wiring](docs/HARDWARE.md) · [Data and API](docs/TECHNICAL.md) · [Test evidence](docs/TESTING.md)

[Command centre](https://boltguard-ai.prosperousolm128.chatgpt.site/#operations) · [Signal lab](https://boltguard-ai.prosperousolm128.chatgpt.site/#lab) · [Project presentation](https://boltguard-ai.prosperousolm128.chatgpt.site/presentation.html) · [Operator guide](docs/OPERATIONS.md)

Compare 678 simulated joint signals across 102 named bridges and 11 virtual labs. Explore the [map](https://boltguard-ai.prosperousolm128.chatgpt.site/#locations), inspect [components and connections](https://boltguard-ai.prosperousolm128.chatgpt.site/#components), or read [where the software and sensors belong](docs/LOCATIONS.md). [Bridge demonstration and scoring](docs/BRIDGE.md)

BoltGuard AI tracks two signals on a bolted joint. An FSR402 captures changes in contact pressure as raw ADC counts. An SW-420 module records digital transitions during the same five-second window. The dashboard helps compare repeatable bench conditions and investigate changes in either signal.

**Scope.** This is a team prototype for education and bench testing. The public demonstration uses synthetic data. No field accuracy, torque, preload, structural safety or actual bolt loosening has been established. It does not measure acoustic emission.

## One warning, two outcomes

[Watch the safety film](https://boltguard-ai.prosperousolm128.chatgpt.site/#safety) · [Offline MP4](web/BoltGuard-Safety.mp4) · [Demonstration and rendering guide](docs/SAFETY-FILM.md)

Choose **Try decision exercise** to pause at eight seconds. Compare a fictional sequence of multiple connection failures with an earlier traffic closure. The film is independent of the sensor readings and bridge calculations.

## Compare the original calibration logs

Open [Bench trials](https://boltguard-ai.prosperousolm128.chatgpt.site/#trials) and choose **Import logs**. Paste at least five stable reference blocks from the original sketch and a separate run. Select a window to inspect the evidence, vary the thresholds and download the trial workbook. See the [hardware guide](docs/HARDWARE.md) for optional raw A0 and D2 capture on the local receiver. The public example uses synthetic inputs.

## Run a moving load experiment

[Explore six synchronized channels](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BWS&joint=J-03&at=J-03&load=120&speed=48&loss=35&t=3.766667&response=1#study). Compare all locations, inspect each joint at a common instant, pin a run per location and export filtered Excel reports. The [study guide](docs/LOAD-STUDY.md) explains how load settings and shared model assumptions affect the results.

The [opening screen](https://boltguard-ai.prosperousolm128.chatgpt.site/#study) pairs a rotatable bridge frame with a close-up of the selected connection. Compare reference and trial displacement while changing the moving load, speed or stiffness of one station. Select another joint to see how the change propagates. Save the response histories with **Study CSV**.

**Blind test** generates noisy simulated displacement data and asks an inverse solver to locate the changed spring. Reveal the input after reviewing the candidate errors. This is an experiment with an assumed six-mass model. It is separate from the hardware and the trained example classifier.

[Equations and walkthrough](docs/LOAD-STUDY.md) · [Results of 216 synthetic experiments](docs/STUDY-RESULTS.md)

## Try the sensor demonstration

1. Open the [Kaveri River Bridge virtual lab](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=KAV&joint=J-03#overview). Select J-03 at 48 m on the illustrated bridge. Press **Send truck**. Follow the rings as the truck moves across the span. Choose another marker to compare its modelled attachment, pressure reading, vibration count and trends.
2. After 21 seconds, compare the six relative peaks and download the crossing CSV. J-03 starts with a deliberately elevated vibration signal. Select **Ask AI** to compare the most recent readings.
3. Set a connection to **Baseline drift**, **Critical drop** or **Sensor offline**. Open **Alert centre** and acknowledge an event. Return to **Normal** and review **Calibration** after five stable windows.
4. Select **Bolt assembly** to rotate the laboratory fixture and explore the two sensor markers. Choose **Reports** to download readings. **Demo mode → Replay** accepts a single-joint readings CSV or the bundled synthetic recording.

### Inspect the same station on different structures

Select J-03 on [Bandra–Worli](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BWS&joint=J-03&inspect=1), [Howrah](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=HWH&joint=J-03&inspect=1) and [Kanive](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BR102&joint=J-03&inspect=1). The enlarged illustration identifies the component and location. Each bridge uses six station views drawn from 28 joint models and 16 generated scenes. No field photographs or inspection records are implied.

![BoltGuard illustrative bench assembly](web/parts/1-0.webp)

## Monitor, investigate and report

- Open **Command centre** to filter an entire network, compare two stations and inspect a joint. On Overview switch on the response map and try a wind scenario.
- In **Signal lab**, compare the three acceleration axes, FFT peak, RMS and sample coverage. Import a uniformly sampled CSV or run the labelled trial example. A separate optional ADXL345 sketch records an accelerometer CSV. The original switch reports edges only.
- Open **Components** to check mounting and connections. Add INR quotations to the budget and export it as a CSV.
- Use **Reports** for Excel, browser PDF printing and readings exports. Use **Project guide** for the six-slide walkthrough.
- Run **Receiver team** locally for password-based roles, equipment registration, assignments, inspection dates and audit events. See the [private setup and experiment guide](docs/OPERATIONS.md) for commands, optional email and validation limits.

## Explore the network

Choose **Locations** to switch between India and World, search a city, select a station or download a network snapshot. Choose **Components** for the wiring overview, review checklist and parts CSV. Drag the WebGL model to orbit. The browser can use the lightweight 2D view when WebGL 2 is unavailable.

Browse [68 major bridges](https://boltguard-ai.prosperousolm128.chatgpt.site/?group=major#locations), [34 small and local crossings](https://boltguard-ai.prosperousolm128.chatgpt.site/?group=local#locations) or [10 in Karnataka](https://boltguard-ai.prosperousolm128.chatgpt.site/?group=karnataka#locations). Use **Add bridge** to save your own location in this browser. The model lengths are illustrative. None of the landmarks has a connected BoltGuard sensor. The real hardware path is for a separate, private, unloaded test fixture.

## Run locally on Windows

Extract the single **boltguard** directory, then open the folder containing this README in VS Code. Python 3.12 is sufficient for the dashboard, local database and API. No npm install, payment or login is required for demo mode.

Double-click **Start-Windows.bat** or open the VS Code terminal and run

```powershell
py -3.12 -m backend.server
```

Visit [the local dashboard](http://127.0.0.1:8765/). Keep the terminal open. Ctrl+C stops the server. The public website and the local dashboard share the same interface. Only the loopback-hosted copy offers credential entry. The private receiver serves the web directory and keeps keys and SQLite data under ignored local/. Do not share that folder. Use the sample scenario while hardware is unavailable.

## Connect a real device

The bench uses an Arduino UNO Q, FSR402 with 10 kΩ divider, SW-420, optional SSD1306 OLED, breadboard and jumpers, washers, bolt, nut and two plates. Check the [illustration and voltage limits](docs/HARDWARE.md) before using the Arduino IDE. Leave optional LEDs disconnected pending verification.

**Data path** · MCU sampler → Arduino Router RPC → Python collector on UNO Q Linux → authenticated loopback HTTP → SQLite → local dashboard.

1. Compile and upload [the monitoring sketch](firmware/BoltGuard/BoltGuard.ino). Confirm the board's Arduino Router service is running and your Linux user has access to its socket. Copy this project to the board's Linux side.
2. Open a terminal in that directory on the board. Use Python 3.12 with the venv package and run

```bash
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
.venv/bin/python -m backend.server
```

3. In a second terminal in the same directory on the board run `.venv/bin/python -m backend.bridge`. It reads the latest completed MCU window. The initial cached reply is skipped until a new packet arrives.
4. Use the board's own browser, or forward the local port from Windows using `ssh -N -L 8765:127.0.0.1:8765 USER@BOARD` with your own board account and host. Stop any competing Windows receiver on 8765 first. Keep private keys and tokens out of chat and Git.
5. At [UNO Q monitor](http://127.0.0.1:8765/#device), use the default ID `uno-q-01` and enter the reader key from the board's local/reader.key in the local console only. Wait for five good windows before capturing a reference. Use History to label subsequent trials. The collector continues recording when the browser closes. The local API requires separate reader and writer credentials. See [protocol and limits](docs/TECHNICAL.md).

## What is implemented

- Original five-second calibration and two-second gap, plus a separate non-blocking sampler with ADC range, sample count and transition cooldown.
- A 24-frame Blender turntable, dark and light themes, responsive charts, 1/5/15-minute views and 678 independent demo joints.
- Relative deviation alerts with persistence and recovery hysteresis. A separate five-neighbor novelty model is fitted to synthetic nominal examples. Its distance is for illustration only.
- Alert acknowledgment, optional browser notifications, historical windows, replay, CSV and text reports.
- Host, API, logic and browser checks. See [verified results and pending work](docs/TESTING.md).

## Project map

| Location | Contents |
|---|---|
| BoltGuard_Calibration.ino, observations.tsv | Original GitHub calibration sketch and blank log |
| firmware/original, reference | Supplied handoff sketch, TechForge drawing, source notes and trial sheet |
| firmware/BoltGuard | UNO Q monitoring sketch and portable C++ sampling logic |
| firmware/Acceleration | Optional standalone I²C acceleration capture |
| .vscode | Local receiver and test launch configurations with the Python debugger |
| web | Public dashboard, synthetic sample, model and original turntable renders |
| backend | Local receiver, team accounts, incidents, optional email dispatch, RPC bridge and archived log adapter |
| tools | Synthetic model, held-out trial evaluation and Blender source |
| tests, .github/workflows | Desktop, browser, API, firmware and CI checks |
| docs | Hardware guide, technical notes, original README, test record and publishing instructions |

[Full file inventory](docs/FILES.md) · [Manual merge and hosting guide](docs/PUBLISHING.md) · [Original project notes](docs/ORIGINAL.md)

## Applications and next experiments

Use the system for sensor instrumentation labs, comparative bench studies and demonstrations of condition monitoring. Future work includes independent fixture trials, repeated remounting, a calibrated force reference, environmental drift characterization and evaluation on unseen devices. Do not apply these thresholds to production machinery.

## What I learned

A transition counter depends on its sampling interval and cooldown. A force-sensitive resistor also responds to mounting and contact area. Recording the baseline, trial label, window duration and sample count makes a comparison easier to interpret and repeat.

## Provenance

This package extends the [existing team project](https://github.com/jayanthkc262-byte/boltguard/tree/571b5bd0f419492ed8e8601ba0decc4541968db8). The root sketch and blank log are unchanged. The separate handoff sketch retains its original banner spelling. The TechForge diagram was supplied as a reference. The laboratory renders use tools/render.py. The valley, harbour and gusset plate images are AI-generated illustrations. The bridge profiles, 3D renderer, SVG fallback and bundled graphics credits are described in [Locations](docs/LOCATIONS.md). No license is assigned to the original project by this package. Third-party dependencies retain their upstream terms.
