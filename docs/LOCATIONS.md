# Where BoltGuard AI runs

The [location directory](https://boltguard-ai.prosperousolm128.chatgpt.site/#locations) is a public **simulation**. Geographic references identify landmarks only. The six station positions per model, moving vehicles, alerts and measurements are synthetic. There is no live link to bridge operators, traffic cameras, weather stations or municipal systems. Do not infer the condition of any bridge.

| Deployment | Where it runs | What it can show |
|---|---|---|
| Public portfolio | Static contents of web/ on the existing HTTPS site | Simulated network and local CSV replay, including a 21-second comparison pass |
| Bench fixture | Unloaded tabletop demonstrator only | A0 responds to the FSR divider. D2 records qualified transitions. The MCU records timing and sample count. |
| Firmware and receiver | UNO Q MCU, Router and Linux side | One pair of inputs per board. A local Python collector submits windows to the authenticated loopback receiver. |
| Private console | Board browser or localhost via SSH forwarding | An operator selects one registered device ID at a time. Use a separate USB cable and serial monitor only as documented for board setup. |
| Operational bridge | Outside this prototype | No installation, survey, calibrated load measurement, engineering approval or structural diagnosis is included. |

### Location references

Pins are approximate geographic reference points. The base directory contains 102 named bridges, including 39 in India and 10 in Karnataka. Major bridges and small or local crossings are browsing categories based on the model family and use case. They do not classify real span lengths. Rail and pedestrian categories overlap those groups. Geographic pins may indicate an approach or vicinity. The original locations are listed below. [References for 92 more bridges](BRIDGE-REFERENCES.md) accompany the records in web/catalogue.mjs.

Choose **India** to narrow the map and list. **Karnataka** zooms into the state. Select a numbered cluster to see its crossings. Search a name or town. Use **Reset filters** to restore the full directory.

**Virtual lab** contains 11 unmapped examples, including a village stream crossing, farm culvert and canal footbridge. **Add bridge** stores up to 100 custom simulations in this browser, with optional coordinates. Use a unique name, a local time zone and a model span from 1 to 5000 m. Save the model on your own computer before a presentation. Clearing site storage removes custom records. No coordinates are sent to the public site by the form. Opening a street map passes the selected coordinates to OpenStreetMap. The directory CSV contains names and regions.

Model points use 0%, 20%, 40%, 60%, 80% and 100% of the comparison span. Each model uses the same normalized viewport. The test runs 21 seconds irrespective of length. Load weights and geometry are illustrative. The selected simulation and original lab keep up to 720 windows per point. Other locations retain up to 135 recent windows while in the background. Every non-default model starts with 18 synthetic windows.

| Code | Reference | Model family |
|---|---|---|
| KAV | Kaveri virtual lab | Through truss |
| BWS | [Bandra–Worli Sea Link, Mumbai](https://mapcarta.com/35900548) | Cable-stayed |
| HWH | [Howrah Bridge, Kolkata](https://en.wikipedia.org/wiki/Howrah_Bridge) | Cantilever truss |
| DEL | [Signature Bridge, Delhi](https://dmnortheast.delhi.gov.in/tourist-place/signature-bridge/) | Asymmetric stays |
| BGB | [Bogibeel Bridge, Dibrugarh](https://en.wikipedia.org/wiki/Bogibeel_Bridge) | Two-level truss |
| GGB | [Golden Gate Bridge, San Francisco](https://www.goldengate.org/bridge/history-research/statistics-data/faqs/) | Suspension |
| NYC | [Brooklyn Bridge, New York](https://www.nyc.gov/html/dot/html/infrastructure/brooklyn-bridge.shtml) | Suspension with stays |
| SYD | [Sydney Harbour Bridge](https://www.dcceew.gov.au/parks-heritage/heritage/places/national/sydney-harbour-bridge) | Through arch |
| AKS | [Akashi Kaikyō Bridge, Kobe](https://www.japan.travel/en/spot/1049/) | Suspension |
| MIL | [Millau Viaduct, France](https://en.wikipedia.org/wiki/Millau_Viaduct) | Multiple cable-stayed spans |
| LIS | [25 de Abril Bridge, Lisbon](https://en.wikipedia.org/wiki/25_de_Abril_Bridge) | Suspension |

### How to compare locations

1. Choose a landmark from the location selector or open Locations and search by name, city or code. Select any of the six joint tiles to open the corresponding model.
2. Compare local time, reporting count, vibration transitions, deviation, warning and critical counts. Each station has its own thresholds, baseline, history and scenario. Alert centre combines the demo logs. Use Inspect to return to an event's site and joint.
3. Start a road, pedestrian or rail pass and change the selected joint. Changing location stops the current crossing. Compare the peak report with the last five-second observations. Peaks are dimensionless, while switch transitions are counts.
4. Use Components to see the signal diagram and open the manual checks. The checklist belongs to one physical bench in this browser, independent of the selected illustration. The timestamps are operator entries. Clearing a checkbox removes that timestamp.
5. The network export contains 678 data rows plus six per additional browser model. It includes a site code, name, area, load and model span. A single-device readings export includes the site prefix in the demo device ID and can be replayed. Parts CSV lists the planned hardware and manual review times. Never treat a review time as an automatic pass.

Only the active tab simulates the portfolio network. A hidden browser tab can throttle timers. No simulated service runs after closing it. The private collector is separate. Window duration is measured on the MCU. The dashboard derives samples/s and edges/s from that duration, coverage from a nominal 10 ms interval, and cycle time from consecutive uptime values. A missing predecessor, sequence gap or restart suppresses cycle time. A gap counter refers to sequence numbers, not lost analog samples. The scenario picker injects synthetic windows immediately. Demo uptime is modeled and can advance faster than wall time.

### Rendering

The detailed view uses WebGL 2 with Three.js, instanced steelwork and traffic, metallic and roughness materials, PCF soft shadows, a generated half-float equirectangular HDR environment, ACES filmic tone mapping and per-scene color adjustments. Water uses a planar reflected camera and procedural normal texture. Monsoon mode adds a height-dependent fog integration and line particles. The atmosphere is procedural. Drag to orbit, double-click to reset or choose View 2D. Lighting choices are illustrative. No physical displacement or load is calculated.

The lighter SVG view shares structural profiles, joints and readings. Four generated harbour backdrops and the river scene are illustrations. The dashboard combines 28 rendered connection models and 16 generated location backgrounds. The bridge family and station select the component. The application adjusts paint, framing and orientation by location and joint. Similar structures can share a model or environment. Marker positions are projected from the illustrated pickup housing. No background is a verified site photograph. Dimensions, cross-sections, bolt patterns, deck spacing, terrain, water and traffic are intentionally simplified.

### Credits

The local map is derived from Natural Earth land geometry via [world-atlas](https://github.com/topojson/world-atlas) with its [license](../web/world-atlas-LICENSE.txt). Street-level links open OpenStreetMap separately. [Three.js](https://threejs.org/) and its Water helper are bundled under the [MIT license](../web/vendor/three-LICENSE.txt). The helper import was adjusted to the local module. The original board notes and bench diagram are preserved in reference/. See [hardware](HARDWARE.md) and [test coverage](TESTING.md) before attempting a physical run.
