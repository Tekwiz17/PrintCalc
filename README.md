# PrintCalc

A local-first FDM quote calculator. Serve this folder with `python3 -m http.server` or deploy as a static site. No install, build, backend, or tracking. Use a modern browser with DecompressionStream support.

1. Select a printer and installed nozzles. Save the configuration as PrintCalc JSON. Continuing also saves it in local storage.
2. Import a 3MF, STL or OBJ. For slicer totals use a sliced Bambu Studio / OrcaSlicer project with slice_info.config. STL and OBJ coordinates are interpreted as millimeters.
3. Check weight and hours against your slicer. Enter the blended spool cost for multicolor jobs. Suggested price is material times markup factor plus billed hours. Production cost uses unmarked material and machine running costs. Profit excludes fees, taxes, labor and shipping unless folded into your rates.

## Limits

This is a quote estimator. Unsliced models use signed mesh volume, a two-line shell approximation, infill, density, effective flow, 20% time overhead and five minutes per plate. The first nozzle drives default flow and wall thickness. Accessory settings describe your setup. They do not simulate purge or tool changes. Supports and non-manifold meshes can cause substantial errors. 3MF colors may include unused project colors. Mesh instances count as parts, including some modifiers. Bed checks use unrotated bounds and approximate scale. Large XML files may take time or exceed browser memory.

## Profiles

Nominal dimensions and nozzle sizes drawn from [OrcaSlicer machine profiles](https://github.com/OrcaSlicer/OrcaSlicer/tree/main/resources/profiles) with additional family variants and nominal height adjustments. These are factual specifications, not slicer configuration files. Check usable space, nozzle availability and upgrade compatibility with the manufacturer. Contributions welcome in profiles.js (brand, model, X, Y, Z, nozzle diameters in mm).

## Smoke test

Choose Snapmaker U1 and check four tools. Try the sample print with default rates. Expect $11.61 suggested and $3.06 production cost. Change the roll mass to zero and verify the quote disappears.
