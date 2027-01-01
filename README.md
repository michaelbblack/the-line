# The Line, walkable

A real-time, walkable 3D reconstruction of The Line, the 170 km long, 500 m
high mirrored city once announced for the Saudi desert. Plain ES modules with
three.js in `vendor/`; there is no build step.

## Running it

Serve the folder with any static server and open it in a recent browser:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## Getting around

- `W A S D` walks, `Shift` runs, `F` flies or lands.
- `E` uses what is in front of you: lifts (up, along and across), shuttles,
  express and local trains, the water taxi.
- A controller works too (Xbox, PlayStation and the like): sticks to move and
  look, `A` to use, `Y` to fly. The full list is in the settings.
- `G` lists the places, `M` opens the section map, `T` sets the time of day,
  `K` shows the climate where you stand, `I` explains the numbers, `O` opens
  the settings and the full list of keys.

## What is reported and what is ours

The `I` panel separates reported figures, each with its source, from our own
sums and assumptions. It also shows what the design struggled with: deep shade
on the lower levels, the speed a 20 minute end-to-end train needs, and wind
load on the mirrored wall. The buildings and scenes are original designs;
published renderings were used only as reference for mood. This project is not
affiliated with NEOM.

## Speed test

Open the page with `#speed-test` at the end of the address, or use the button
in the settings. It visits twelve places, then takes two of them apart to show
where the time goes. `#speed-breakdown` runs only the second part, and
`#speed-hold` holds one view for fifteen minutes to check for slowing as the
machine warms. Nothing is sent anywhere.

## For developers

`docs/BUILD.md` describes the engine and its budgets, `docs/ART.md` the look.
`node tools/shot.mjs out.png "at=boulevard&q=medium" 960x540` renders a still
with Playwright and fails if a shader does not compile.

## Licences

Third-party assets keep their own licences: people from Microsoft Rocketbox
(MIT), trees and surfaces from Poly Haven and ambientCG (CC0), three.js (MIT),
the Zain typeface (SIL OFL). Notices are beside the files and in
`docs/assets.md`.
