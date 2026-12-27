# Bench fixture and UNO Q

Keep the fixture off machinery. Never loosen a structural, vehicle or other load-bearing joint for this experiment. Use an isolated, unloaded tabletop demonstrator. De-energize before changing wiring or the fixture. The board and module combinations have not been bench verified.

![Illustrative exploded joint](../web/parts/1-0.webp)

The rendering shows the stack and an illustrative sensor interface. The orange disk and flex tail show the offset contact sensor. An FSR402 is a solid disk. Place the active area **beside the bolt hole**, under a smooth load spreader between the plates. Do not pierce it, pinch the tail, put threads through it or concentrate the bolt load on it. Provide a mechanical stop to limit compression in accordance with the exact sensor datasheet. Keep its position fixed across trials. Mount the vibration module rigidly on the same plate with electrical insulation under its PCB. Camera rotation and layer spacing in the viewer are illustrative.

[Supplied TechForge wiring reference](../reference/TechForge-wiring-reference.webp) · [Blank original log](../observations.tsv) · [Calibration template](../reference/calibration-trials-template.csv)

The drawing is a design reference. Do not copy its depicted traces, LED wiring, labels or breadboard rail continuity without checking your parts. Verify the board revision and each module's supply, interface levels, address, current budget and polarity with its own documentation before connecting. Stop if the module cannot be identified.

| Part | Intended bench interface | Check first |
|---|---|---|
| UNO Q, USB-C power and data | Zephyr MCU + Linux MPU | Follow the board power guidance. Use one common circuit ground. |
| FSR402, 10 kΩ fixed resistor | For a verified 3.3 V divider, FSR from 3V3 to A0 and resistor from A0 to GND | Measure the node independently over the intended range. A0 must stay between GND and 3.3 V. Never apply 5 V. |
| SW-420 digital module | D2 input with common ground | Use only a confirmed 3.3 V compatible module and output. Check idle level, transitions and pull-ups. A floating D2 is invalid. |
| Optional SSD1306 128×64 I²C | Wire on SDA D20 and SCL D21, expected address 0x3C | Confirm 3.3 V-compatible supply and bus pull-ups. This is not the Wire1 Qwiic connector. |
| Breadboard, jumpers, washers, nut, bolt, two plates | Demonstration only | Check strain relief, insulation, stop and stable sensor mounting. |
| Optional green/yellow/red indicators | D8/D9/D10 in the drawing only | Outputs remain disabled. Verify each LED, resistor and board current limits separately before designing a driver. |

## Firmware

1. Use Arduino IDE with Arduino Zephyr Boards targeting Arduino UNO Q, FQBN `arduino:zephyr:unoq`. The proposed reproducible configuration is core 0.55.0 and Arduino_RouterBridge 0.4.3. Use Library Manager with dependencies. See [Arduino's core change](https://support.arduino.cc/hc/en-us/articles/27251870677916-Migrating-to-Zephyr-core-0-55-0-on-UNO-Q).
2. Open [BoltGuard.ino](../firmware/BoltGuard/BoltGuard.ino) with both Window.h and Trace.h beside it. Compile and upload using the UNO Q board selection. The optional display is off by default. After verifying wiring, install Adafruit SSD1306 2.5.17 with Adafruit GFX and BusIO dependencies and set BG_OLED to 1. A missing address suppresses screen updates.
3. Verify the monitor shows a JSON line after five seconds, then about every seven seconds. The sketch calls Serial.begin(9600) for continuity with calibration. On this core, Serial is routed to the monitor. Use Arduino Router for data collection, not a guessed USB COM port or direct access to the internal UART.
4. The archived sketch at the root stays unchanged. Copy it into a same-named directory when using Arduino IDE. The handoff spelling variant is also kept. Convert its saved monitor output with `python -m backend.legacy < capture.txt > trial.tsv` in Command Prompt or Bash. These three-value summaries lack ADC ranges and timestamps, so they are excluded from live ingest.

## Repeatable bench trial

Use a separate calibration run. Verify the FSR response changes consistently with gentle changes in contact, record SW-420 potentiometer position and count transitions under a repeatable disturbance. Keep temperature, mounting, power and timing constant. Capture five stable windows after settling, record the baseline and freeze thresholds. Label a new trial before each recording. Repeat independent reference and adjusted fixture setups in randomized order. Record window timing, counts, condition and any independent reference measurement. Do not infer bolt torque from ADC counts. A sustained change may result from contact drift, wiring movement or mounting changes. Include quiet and disconnected checks. Keep independent test trials separate from tuning.

## Inspecting a trial

Open [Bench trials](https://boltguard-ai.prosperousolm128.chatgpt.site/#trials). A generated example lets you inspect the controls without a device. The two plots have different time scales. The top plot covers samples in one five-second window. The lower plot compares successive window summaries.

1. **Original sketch** — Select **Import logs** and paste complete groups of Average Pressure, Vibration Events and Samples in that order. Use five or more stable reference groups and a separate trial. Standard separator lines and Serial Monitor timestamps are accepted. The reader keeps the values and their order. It cannot detect missing whole windows in text that lacks sequence numbers. Do not combine different ADC settings. Text cannot recover a raw waveform.
2. **Monitoring sketch** — Paste newline-delimited monitoring JSON or open two non-overlapping dashboard CSV files for one device. On the local dashboard you can instead choose **Receiver**, save the last five windows as reference, wait for five subsequent good windows and capture the trial. Source changes within the comparison retain inputs until leaving the page. Export before navigating away.
3. **Interpretation** — The reference uses all supplied reference means and requires a range of at most 6% of their mean. The initial experimental limits are 8% absolute contact shift and 8 edges per window. Each channel independently needs two consecutive qualifying windows. A known gap or rejected window breaks persistence. The comparison does not change the operational alert configuration. Use the chart for runs of up to 150 windows or the table for longer runs. The Excel workbook records input type, limits, summaries and evidence. Legacy time and extrema remain blank.
4. **Raw capture** — After starting the receiver as described in the [README](../README.md), run `BG_TRACE=1 .venv/bin/python -m backend.bridge` on UNO Q Linux in place of the normal collector. Select the device in [the local monitor](http://127.0.0.1:8765/#device). Wait for a new completed window after the first cached reply. Open [local Bench trials](http://127.0.0.1:8765/#trials), freeze the window and export Samples CSV. Reopen it with **Open CSV**. The cooldown slider recomputes accepted transitions for this one window only. The firmware remains at 100 ms.
5. **Limitations** — A held window is a snapshot. The sample sheet is independent of the trial windows. Example traces are omitted from workbooks containing imported or receiver comparisons. Recordings opened from disk are unverified. A missing buffer leaves the local hardware scope empty. The public page cannot reach your board. Raw RPC sampling and timing require verification on the target hardware.

## Primary references

- [Board manual and analog/I²C mappings](https://docs.arduino.cc/tutorials/uno-q/user-manual/) and [official pinout with A0 exception](https://docs.arduino.cc/resources/pinouts/ABX00162-full-pinout.pdf)
- [Bridge API](https://docs.arduino.cc/software/app-lab/bridge/bridge-api/), [RouterBridge sketch library](https://github.com/arduino-libraries/Arduino_RouterBridge) and [Python client](https://github.com/arduino/arduino-router-bridge-py)
- [Optional display library](https://github.com/adafruit/Adafruit_SSD1306) and [FSR 402 product information](https://www.interlinkelectronics.com/fsr-402)

For the optional standalone accelerometer and the component quotation worksheet, consult the [operator guide](OPERATIONS.md). Additional entries in the worksheet are planning options only. The default firmware reads the FSR divider and vibration switch.
