# BoltGuard AI · Joint monitoring prototype

An Arduino UNO Q samples the force-sensitive resistor under a bolted joint and counts changes in a vibration module's digital output. The experiment asks whether a change in clamping conditions produces a repeatable signal.

| Input | Connection | Output |
|---|---|---|
| FSR402 with 10 kΩ divider | A0 | Mean raw ADC reading |
| SW-420 digital output | D2 | Transitions separated by at least 100 ms |

## Reproduce a bench observation
Open `BoltGuard_Calibration.ino` in its own same-named sketch folder in Arduino IDE. Select the UNO Q and open Serial Monitor at 9600 baud. Each five-second window reports average pressure (raw ADC units), vibration events and sample count, followed by a two-second gap.

Keep sensor placement and vibration input fixed. Record several windows per condition on an unloaded demonstration fixture. Use the included blank log to compare readings. Both edge directions count, so events are not a vibration frequency.

## Scope
This team prototype measures relative changes. The calibration sketch has no OLED or dashboard integration. The separate React mock-up is not connected to live readings. No AI model, torque calibration or validated loosening diagnosis is included. Hardware verification of this public copy is pending.
