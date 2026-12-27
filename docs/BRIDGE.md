# Bridge demonstration

The [multi-site guide](LOCATIONS.md) covers 102 named bridges and 11 virtual labs, the interactive map and deployment. This walkthrough uses the [Kaveri lab](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=KAV&joint=J-03#overview). The opening screen has a separate [moving load experiment](LOAD-STUDY.md).

**Kaveri River Bridge** is a fictional 120 m span. The illustration shows the lower chord, diagonal members, bolted gusset plates and two end supports. This is an educational simulation. No real site was surveyed, measured or instrumented.

## Follow a vehicle

1. Choose **Overview** in **Demo mode**. Select J-03. It starts with an intentionally elevated vibration count. Compare J-04, which starts with the normal pattern.
2. Press **Send truck**. Keep the tab visible for the 21-second crossing. Rings follow vehicle proximity. The chosen connection moves on an exaggerated scale. The browser's reduced-motion preference suppresses this close-up movement. Pause the stream to pause the crossing.
3. Select the light on the connection to read about the conceptual pickup. Open **Bolt assembly** to inspect the separate bench fixture. One marker represents an entire connection. The console cannot identify an individual loose bolt.
4. Compare the six peaks. Download the crossing CSV. Change J-03 to Normal and run another crossing from **Test results**. Other vehicles also move, so individual passes can differ.
5. Try **Sensor offline** on one joint. Its current values disappear. A joint disconnected during a crossing gets a blank peak and an Offline flag in the export.
6. In **Ask AI**, choose **Where is vibration highest?** This compares the latest available switch counts. The crossing report compares peak relative responses over a whole pass, so these two answers may differ.

| Marker | From west | Connection |
|---|---:|---|
| J-01 | 0 m | West end post |
| J-02 | 24 m | West diagonal |
| J-03 | 48 m | West midspan |
| J-04 | 72 m | East midspan |
| J-05 | 96 m | East diagonal |
| J-06 | 120 m | East end post |

## How the simulation works

The traffic selector draws two, three or six vehicles. Each contributes a smooth pulse at a joint using exp(−(horizontal gap / 100)²) in illustration coordinates. The app weights trucks more strongly than cars, adds 0.05 and caps the sum at 1.8. For the crossing comparison it multiplies the High vibration scenario by 1.65 and keeps each peak. The maximum possible displayed value is 2.97. The scale has no physical units. Illustrative movement, scores and station spacing are design choices. The scene does not solve a structural dynamics model. Lighting and rain affect the illustration only.

The demonstration separately generates a five-second observation every seven seconds using the recent traffic pulse, a station reference, deterministic variation and a scenario offset. Scenario changes insert a short batch immediately. Reference bands, calibration, history and alert state are independent per station. Selecting a joint changes the detail view. Acknowledging an alert leaves the current signal unchanged. Settings and alerts persist in browser storage. Reloading restarts the synthetic history and the J-03 example.

**Ask AI** uses local calculations and fixed explanations. The nearest-neighbor distance compares ADC deviation and switch transitions against synthetic examples. It does not predict a failure date, estimate torque or certify a bridge. The public view never receives board data. Use only the separate, unloaded laboratory fixture described in the [hardware guide](HARDWARE.md) for physical experiments.

## Exports

- **Download crossing CSV** records one row per marker with the demo source, station, position, relative peak and availability.
- **Joint network → Download CSV** records one snapshot across the six markers.
- **Export report → Download readings CSV** records one joint's windows. This is the format accepted by Replay. Text summaries include the alert log.

## Illustration credits

The scene backgrounds are generated illustrations. The joint close-ups use transparent Blender renders. You can regenerate the models and their marker coordinates with `blender -b -t 8 -P tools/render_joints.py` from the project root using Blender 4.3.2. The dashboard loads the compressed WebP assets directly. The original generic orange illustration remains a bench example outside simulation mode.

Use the expand control or the pickup marker to inspect a joint. The six buttons in the enlarged view also change the dashboard selection. Example links open [Bandra–Worli J-03](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BWS&joint=J-03&inspect=1) and [Kanive J-03](https://boltguard-ai.prosperousolm128.chatgpt.site/?bridge=BR102&joint=J-03&inspect=1). These are representative simulation views only.

The elevation, vehicles and interactive markers are drawn by the project code in web/span.mjs. The laboratory turntable uses the Blender source in tools/render.py. See the [FHWA report on gusset plate connections](https://www.fhwa.dot.gov/publications/research/infrastructure/structures/bridge/14063/index.cfm) for background on steel truss connections. Its engineering procedures are outside the scope of this demonstration.

## Comparing sites

The **Command centre** ranks the simulated network by status. Filter by bridge, city or condition, then open a station cell. For a second perspective, compare that station with another site. Sparklines use independent scales, so compare the numeric edge counts and contact deviations. The map and joint views use approximate geography and illustrative parts.

The **Response map** visualizes each station's relative activity. The wind slider introduces a time-varying term at the active span. It is an input to the demonstration. It does not fetch meteorological observations. A bus appears in road traffic in the lightweight view. The detailed view uses procedural lighting, material shading, reflections, fog and particles where a compatible WebGL context is available.
