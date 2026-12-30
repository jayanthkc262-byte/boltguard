# BoltGuard AI moving load checks

All 113 built-in defaults were rerun with half the integration step and identical output times. The largest relative change in any sampled peak was 0.2453%.

## Location estimate on synthetic cases

Each row includes the six target stations on the Bandra–Worli, Howrah and Golden Gate models, with input losses of 20%, 35% and 60% at each station. These are 54 controlled experiments per row. The reference load is 120 kN at 48 km/h. The observation generator uses half the integration step. The estimator sees only the assumed model, speed, load and sampled displacement channels.

| Test condition | Matched station | Different station | Inconclusive | Mean absolute loss error on matched stations |
|---|---:|---:|---:|---:|
| 2% noise | 54 | 0 | 0 | 0.00 percentage points |
| 15% noise | 40 | 0 | 14 | 0.75 percentage points |
| 2% noise and target channel absent | 54 | 0 | 0 | 0.00 percentage points |
| 2% noise and actual load 10% higher than assumed | 54 | 0 | 0 | 11.02 percentage points |

Noise is uniform and independent, with the stated half-width as a fraction of the maximum reference response across all six stations. Results use seed 91307. The fourth case intentionally violates the known-load assumption. A good station match can still give a biased loss estimate.

These tests reuse the same six-mass equations for generation and fitting. They do not establish accuracy on a different structure, independently measured vibration, real sensor data or any named bridge. Reproduce with `node tools/load_study.mjs` from the project directory.
