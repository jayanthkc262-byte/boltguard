# Telemetry and analytics

## Acquisition

The MCU state machine uses unsigned 32-bit elapsed differences, which tolerate a millis rollover across a window. It samples on the first available tick at least 10 ms after the last actual sample. It never backfills missing samples. At 5000 ms it reports the completed window and begins a 2000 ms rest. There is no network client in the sampling loop. Bridge setup, serial transmission and optional OLED refresh can still take time. The UNO Q's MCU and Linux MPU communicate through [Arduino Router](https://docs.arduino.cc/software/app-lab/bridge/bridge-api/). The MCU provides a string-returning safe RPC named boltguard_window. The Linux client polls that function once per second when connected. The monitor mirrors the JSON.

Either edge direction can qualify. The initial state is read at window start. The first detected change qualifies and later changes need at least 100 ms since the last accepted edge. Rejected changes still update the previous level. This removes the legacy sketch's dependence on absolute board uptime during the first cooldown. Counts are not Hz. Fast changes can be missed. A quiet or stuck digital line can produce the same count. ADC rail values, a constant ADC and low sample counts require review. These diagnostics cannot prove a sensor is present.

## Wire format

Example synthetic JSON envelope. The inner object is the MCU reply. The collector adds device, session and observation time in UTC milliseconds.

```json
{
  "device": "uno-q-01",
  "session": "aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
  "t": 1798761600000,
  "window": {"v":1,"seq":7,"uptime":47000,"ms":5000,"n":500,"lo":2470,"adc":2481,"hi":2490,"edges":2,"quality":"ok"}
}
```

Use a current timestamp for an actual packet. The session is a random 32-hex identifier for deduplication, never an authentication key. The collector starts a new session on process start or sequence reset. A repeated RPC is ignored. First contact and reconnection discard the initial snapshot. The board retains one completed frame, so interruptions in MCU polling can lose windows. Acquired packets stay in a bounded 12,000-record SQLite outbox and retry with 1–30 s exponential backoff. Original capture time survives delayed delivery. The receiver rejects timestamps more than 2 s ahead or 24 hours old. Review collector stderr for rejected packets. Sync clocks before trials. Keep the board's data directory private and monitor disk use.

## Optional sample buffers

The monitoring firmware stores two buffers of 500 entries at four bytes per sample. It swaps buffers when the summary closes. A call to `boltguard_trace(block)` returns up to 25 samples tagged with the same sequence, uptime, block number and initial level. Each seven-digit hexadecimal entry holds four digits for twice the offset in milliseconds plus the D2 level and three for the ADC reading. No interpolated samples are transmitted.

The collector requests at most 20 blocks with a 2.5 second total budget when BG_TRACE is 1. Inconsistent, missing or malformed blocks leave the summary available without the trace. The optional trace contains initial and samples fields. Each sample has offset_ms, adc and d2 in that order. The server verifies count, spacing of at least 10 ms, range, integer mean, extrema and debounced edge count before accepting the packet. SQLite retains full records locally. History responses include only the newest window's sample buffer. Raw capture increases local disk usage, so enable it only when needed. Archive local records separately and monitor storage.

## Local API

All data requests use Authorization Bearer with the appropriate key. The receiver binds to 127.0.0.1 only. It has no cross-origin API. Use SSH forwarding for remote access. Never publish this process or embed the writer key in JavaScript. Generated keys are distinct, stored in local/ with restricted POSIX creation modes. On Windows protect the directory with user permissions. Optional environment variables BG_WRITER and BG_READER override file creation. Use independent 32–128 character random URL-safe strings. BG_DEVICE changes the bridge identifier. The .env.example file documents names only. No dotenv parser is used.

| Request | Behavior |
|---|---|
| POST /api/v1/windows | Writer only. application/json at most 2048 bytes by default or 49152 bytes with X-BG-Aux set to 1. 60 requests/minute. 201 stored, 200 duplicate, 409 conflicting sequence. |
| GET /api/v1/windows?device=uno-q-01&after=0 | Reader key or team session. 180 requests/minute. Latest 5000 matching rows in ascending database ID order. Use the last ID for incremental reads. |
| Errors | 400 invalid fields or age, 401 authentication, 404 unknown path, 413 size, 415 media type, 429 rate limited, 503 storage failure on write. |

Receiver validation checks schema, integer types, unsigned ranges, 5000–5500 ms, 1 to ceiling(duration/10) samples, 12-bit ADC bounds, ordered min/mean/max and feasible edges. A unique device/session/seq index makes replayed deliveries idempotent. History in SQLite persists until the operator archives or removes the local database. The server stores raw windows. The browser assigns trial labels and computes status on presentation. Export before changing source, refreshing or closing to retain labels. Device reconnect can reprocess stored windows against current settings. This prototype uses one trusted collector per receiver. It has no hardware attestation.

## Dashboard

See [Locations](LOCATIONS.md) for per-site state, exports and time calculations. The browser retains up to 720 demo windows per joint, trimming many background sites to 135 and up to 5,000 windows for the selected hardware device or replay.

DEMO combines deterministic synthetic signals with timed traffic pulses and wall-clock timestamps. See the [bridge demonstration](BRIDGE.md) for the relative response model, six stations and export formats. A scenario change generates a short batch to demonstrate persistence. REPLAY reads up to 5000 ordered rows or 1.5 MB from the dashboard's restricted CSV format and recomputes status using the initial reference and current rules. Source names are user-supplied metadata, never proof of physical acquisition. HARDWARE is available only at localhost or 127.0.0.1. It polls every two seconds. More than 16 seconds since capture, rejected credentials or a failed request suppresses current measurements. Historical points may remain visible. There is no switch to simulation upon loss of connection. All charts are indexed by observed windows, with local timestamp labels. Time filters are relative to the latest recorded window.

Browser storage retains theme, notification preference, baseline, thresholds and up to 200 local alerts per source/device. Replay events are temporary. Notifications need a supported browser, permission, a secure context and an open console. Alert generation runs in that tab, so this is not an unattended alarm system.

## Reference and detection

Use five stable windows. All need at least 450 samples, nonconstant ADC and mean between 4 and 4091 inclusive. The spread of the five means must not exceed 6% of their mean. FSR deviation equals 100 × (mean − baseline) / baseline. The colored chart band is the warning range. An 8% absolute change or eight edges enters warning and 16% or 16 edges enters critical by default. Two consecutive windows are required. Repeated elevated readings of different severities can still establish warning. Recovery requires staying below 80% of the entry thresholds. Values are illustrative and operator-adjustable. No reference means insufficient data.

## Pattern model and independent trials

Run `python tools/model.py` to regenerate web/model.json. The one-class k-NN model stores 168 synthetic points from 12 trials. Features are signed deviation and transition count, scaled by training standard deviations. The mean distance to five nearest neighbors is compared with an empirical 95th-percentile cutoff from six separate nominal trials. Held-out seeds are disjoint from training and calibration. The model never overrides the rules. Quantitative results describe simulated patterns only.

For a real collection, use separate trial IDs and the Reference and Adjusted labels. Export labeled hardware CSV files. Retain the fixed bands set before collection and keep calibration, tuning and evaluation runs disjoint. Run `python tools/evaluate.py trial1.csv trial2.csv trial3.csv trial4.csv` with at least two independent trials per condition. The script rejects demo/replay and incomplete trials. Each device/trial votes once, using a majority of windows crossing the fixed 8% or eight-edge bands. It evaluates an illustrative rule, not physical tightness or the novelty model. Unlabelled hardware rows are skipped. Exclude pre-trial windows with other labels. Keep personal data outside the source folder.

## Optional channels and team access

The additional object is inside the window. For example, a gateway that measures temperature and humidity may supply `"aux":{"tempC":24.1,"humidity":61.2}`. Omit unavailable measurements. The standard A0 and D2 sketch does not report these channels. A custom authenticated gateway must provide its own acquisition, calibration and time alignment.

The writer can include the header `X-BG-Aux: 1` to allow up to 49,152 bytes for a JSON envelope. Other envelopes retain the 2,048 byte limit. Only finite values within [the explicit input bounds](../backend/telemetry.py) are accepted. These checks detect malformed inputs. They are not engineering tolerances.

| Keys | Units or shape |
|---|---|
| tempC, humidity | °C, % RH |
| strainUE, tiltDeg, displacementMm, forceN | microstrain, degrees, mm, N |
| batteryV, chargePct, rssiDbm | volts, %, dBm |
| lat, lon | Paired decimal degrees |
| hz, xyz | Paired rate in Hz and uniformly sampled arrays of three accelerations in g. Use 32, 64, 128, 256 or 512 triples lasting at most five seconds. |

The raw payload stays in SQLite. A read returns the waveform only for the latest window to bound response size. Earlier scalar channels are preserved. The API uses SQLite JSON functions. When the latest window lacks a burst the console does not substitute an older spectrum. The standard readings CSV contains the original fields only. Excel includes the optional scalar instrument columns.

The [private operator guide](OPERATIONS.md) covers local roles, alert handling and experimental analysis. Team operations use JSON POST under /api/team/ with a 4,096-byte body limit. The login route issues an in-memory bearer session. The remaining routes are team, asset, incident, users and logout. Authenticated team members can also read windows. Passwords use salted scrypt. The service limits login attempts to eight per minute across the receiver. Keep this local prototype behind loopback or SSH. Do not expose it as a public API.
