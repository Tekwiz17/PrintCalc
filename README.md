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

## Printer selection and preview

Search across 195 profiles or choose Custom. Set dimensions in mm and configure up to 16 nozzles. Export and import JSON via Printer setup. P3C supports five tools by default and up to seven. H3C supports nine. See the [P3C specifications](https://store.bblcdn.com/s7/qktwm/ab72a00d260148d3b88d94507eba52a2/P3C_Spec.pdf) and [H3C launch](https://blog.bambulab.com/tool-changer-game-changer-bambu-lab-presents-h3c-the-defining-new-generation-of-3d-printers/).

Additional printer data and remote catalog images come from [Bambu Studio](https://github.com/bambulab/BambuStudio/tree/master/resources/profiles/BBL), [Creality Print](https://github.com/CrealityOfficial/CrealityPrint/tree/main/resources/profiles/Creality), OrcaSlicer, [Cura](https://github.com/Ultimaker/Cura/tree/main/resources/definitions), manufacturers and retailers listed by URL in photos.js. Images belong to their respective owners and may show related variants. External image hosts receive normal image requests. Models and settings stay local.

Use the plate buttons to switch views. Select an object to isolate it. Drag the mesh to orbit. The grid is illustrative. Entire project uses the full file. Browse plates without affecting pricing. Choose a part to start a selection, tap more parts across plates, or use the plate action to include a whole plate. Prices for subsets use per-plate slicer values where possible and geometry estimates for partial plates. Overrides persist per selection until the job changes. A mesh-free subset without slicer data requires manual weight or time. Embedded plate images preserve slicer painting. The rotatable mesh supports base materials, color groups and common extruder assignments, not proprietary paint masks or textures. Geometry with no assigned color uses orange. Sliced-only projects need embedded images for visual previews. Open tests.html to run browser checks.
