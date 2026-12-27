# BoltGuard AI — source reference
Project title: BoltGuard AI – Smart Bolt Loosening Detection System
User supplied project description: experimental monitoring of changes in a bolted joint due to vibration or movement. Compare sensor readings under repeatable properly tightened and slightly loosened bench conditions.

## Components
- Arduino UNO Q main controller
- FSR402 force-sensitive resistor + 10 kΩ resistor voltage divider (relative force/raw analog signal)
- SW-420 digital vibration sensor (HIGH/LOW transitions, not a calibrated accelerometer)
- SSD1306 0.96 inch 128×64 I²C OLED (described local display)
- Breadboard, jumper wires, metal plates, bolt, nut and washer
- Optional indicator LEDs/resistors shown in the supplied reference illustration
- Reported React dashboard prototype; no linked live hardware or original frontend source supplied here.

## Reference pin assignment (from sketch and supplied TechForge diagram)
| Module | Signal | Reference pin |
|---|---|---|
| FSR voltage divider | analog output | A0 |
| SW-420 | digital output | D2 |
| OLED | SDA/SCL | D20/D21 (as diagram labels; verify actual board) |
| Optional green/yellow/red LEDs | output | D8/D9/D10 |
The diagram shows 3.3 V signal/power references, a 10 kΩ divider and 220 Ω LED resistors. Verify exact board voltage limits, module compatibility, wiring, and power requirements before connecting hardware. The drawing is not an electrical safety certification.

## Actual supplied code
Serial baud 9600; 5 s window; nominal 10 ms sampling delay; 100 ms transition cooldown; 2 s pause between windows. Outputs average raw ADC, qualified edge count (not vibration frequency), samples. No OLED, LED, network or AI in this original serial sketch. Original spacing/typo retained.

## Suggested experiment
Use repeatable non-load-bearing bench conditions; record device, trial, condition, raw readings, vibration transitions, sample counts and test duration. Repeat independent trials with stable mounting and controlled conditions. Compare against measured ground truth if proposing calibrated looseness/force estimates. A CSV header template is supplied, deliberately without fabricated rows.

## Status
Original sketch and described design supplied; no new physical test, real sample dataset or validation metric established in this handoff. OLED and React features were described separately. AI pattern analysis remains to be developed and validated.
