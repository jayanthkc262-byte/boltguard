# Moving load study

Open the [interactive experiment](https://boltguard-ai.prosperousolm128.chatgpt.site/#study). The opening view shows a moment near the selected station's trial peak. **Play pass** starts at the beginning. Use the time slider or click the displacement graph to compare the reference and trial at one instant. Drag the frame to rotate or use Elevation. The model uses an orthographic projection with an exaggerated displacement scale. Read values from the chart and CSV, never from the apparent bend of the drawing.

## Review any location

- **Response** colours the deck by the magnitude of the trial displacement at the current time. The legend runs from zero to the largest trial peak among the six stations in this pass. The colour scale changes with the run. Compare numerical values between locations.
- **Six joints** shows all station traces on one scale. The numbers are signed instantaneous readings in mm. Choose a channel to change the close-up at the same instant. The compact traces use the largest absolute sample in each display interval. The detailed chart and CSV retain every output sample.
- **Go to peak** finds the largest absolute trial displacement on the selected joint. **Largest gap** finds the greatest absolute separation between simultaneous reference and trial values. The peak percentage uses the two independent peaks. On [Bandra–Worli at the largest gap](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BWS&joint=J-03&at=J-03&load=120&speed=48&loss=35&t=3.766667&response=1#study), compare the 3.77 s gap with the 3.68 s peak.
- **Compare locations** includes all 113 built-in locations and locally added crossings. The loss and station are held fixed. Models matching the current traffic type use the selected load and speed. Other traffic types use the defaults printed above the list. The same length, shape, traffic class and inputs produce the same curves. The diagram and joint visuals are illustrative. No survey data or field condition is implied.
- Select a location to open its maximum gap. Filter by city, bridge design or crossing type before exporting the displayed runs and all six joints per run to Excel. With zero loss there is no gap. The chosen station opens at its trial peak instead.
- **Pin current run** retains one set of inputs per location in this browser. Change a setting to compare the six pairs of peaks. **Restore** replays the stored settings. **Unpin** clears them. Excel reports list the pinned case first when present. **Share run** creates a link with the selected joint, position of the stiffness change, trial inputs, response overlay and current sample time. It is available for built-in locations only. Receiver data and pins are excluded.

## A repeatable comparison

1. Open [Bandra–Worli](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BWS&joint=J-03#study) with the default truck at 120 kN and 48 km/h. The model covers 120 m. Crossing takes 9 s, followed by 2 s of unforced motion.
2. Set loss to zero. All six peak changes should be zero. Restore 35% loss at J-03. The computed reference peak is 2.7440 mm and the trial peak is 3.2088 mm at J-03. These are synthetic results from assumed parameters.
3. Select J-04. The stiffness change stays at J-03 so you can observe the response elsewhere. **Move loss here** moves the changed spring. **Go to peak** moves the cursor to the selected station's maximum absolute trial response.
4. Compare [Howrah](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=HWH&joint=J-03#study) with the [canal footbridge](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=LAB1&joint=J-03#study). Changing site restores the appropriate load defaults and selects a new frame and joint illustration.
5. **Study CSV** includes the station with the imposed loss, input parameters, time, point position, applied force and both displacement series for all six stations. The position field is empty after the crossing. This is a simulation file. The monitoring CSV importer rejects it to prevent mixing with sensor records.

## Calculation

The [solver](../web/dynamics.mjs) represents a deck segment with six equal masses at evenly spaced positions. Each has one vertical degree of freedom. Positive displacement points downward. Every station has a vertical restraint. Adjacent stations share a spring. The visual truss and cables are schematic geometry, not individually solved members.

For station i the equation is

```
m x''_i + c x'_i + k_i x_i + k_link Σ(x_i − x_j) = F_i(t)
```

The sum runs over adjacent stations. Each mass is one sixth of the model length multiplied by a chosen mass per metre of 8,500 kg/m for road, 14,000 kg/m for rail or 600 kg/m for walking models. The numerical segment is capped at 180 m. Family and model length select an assumed frequency scale f. The common stiffness scale is m(2πf)². The coupling spring is 1.15 times this scale. The damping coefficient is 2 × 0.04 × m × 2πf. This is mass-proportional damping. Modal damping ratios can differ.

The restraint multiplier is 1 + 1.7 exp(−d²/190), where d is distance to the nearest support in the normalized 120-unit drawing. The trial multiplies the chosen restraint by 1 − loss/100. Locations with the same family, geometry, model length, loading and support pattern may return identical responses. A location name does not provide structural properties.

A point load moves at constant speed and is shared linearly between adjacent masses. A squared sine ramp applies over the first and last 6% of travel. The integration uses a centred finite difference and zero initial displacement and velocity. The solver uses at least ten internal steps per plotted interval, increasing this count for short crossings. Samples are recorded at approximately 60 Hz. Peak compares absolute maxima over the recorded time series. It differs from a change at the instant under the cursor.

## Blind test

The browser generates a fresh simulated pass using a separate, hidden station and loss. Synthetic noise is optional. With one channel disabled the estimator observes 450 displacement samples instead of 540. A [background worker](../web/fit-worker.mjs) receives the assumed model, speed, load and sampled displacement only. It receives neither the hidden location nor the hidden loss. If the worker fails or takes more than 2.5 seconds, the browser repeats the same search in short steps with the same observations.

The [estimator](../web/inference.mjs) compares candidate passes with the observations using root mean square error in millimetres. It tests each station in 10 percentage point steps up to 80%, then refines around that station's best result in 5 point steps. The result is inconclusive if the unchanged model wins, relative improvement is under 3% or the two best errors are within 2% of the runner-up. These are demonstration rules, not confidence levels.

Select **Reveal hidden change** to compare with the generated input. **Inspect this pass** loads those true parameters into the noiseless study. The noise is applied to the observations in the blind test only. No real measurements are submitted or inferred.

See [216 reproducible cases](STUDY-RESULTS.md). At higher noise the estimator can withhold a decision. A wrong load assumption can bias estimated loss even when the correct station ranks first.

## Scope

Every stiffness, mass, load, damping and geometry value is an educational assumption. The experiment does not predict bolt preload, identify a loose fastener, estimate remaining life or authorize a bridge inspection decision. No city authority, bridge operator or installed data feed is involved. The separate [sensor overview](BRIDGE.md) uses illustrative vehicle proximity and synthetic device windows. The UNO Q bench circuit measures an ADC value and switch edges. Neither sensor supplies the displacement data used by this experiment.
