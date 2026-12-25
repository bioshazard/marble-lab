# Marble Lab

[Play Marble Lab](https://bios.dev/marble-lab/) in a WebGL2 browser or download the [standalone HTML](https://github.com/bioshazard/marble-lab/releases/latest/download/marble-lab.html) for offline play. Use **Run marbles** for the example or **Randomize** for another supported run. The project menu offers a blank build, the original example, and JSON save and load. Changes are also saved in local browser storage where available.

## Build

- Drag the background to orbit, right-drag to pan, and scroll or pinch to zoom. Press F to fit the view.
- Click a library part, hover a blue port and press R to cycle the eight 45° orientations before clicking. On touchscreens, tap the destination, adjust, then confirm with the checkmark. T changes the attaching end. Track-to-track snaps insert a ring.
- Select a square tile from the library to see green hinge points on existing squares. R adjusts the fold angle. The magnet button toggles snapping. With free placement use X, Y or Z to rotate around world axes and ↑ or ↓ for half-tile elevation changes.
- Click a part to recolor, move, duplicate or remove it. The layers button adds the matching half of a channel. Escape cancels. Ctrl/Cmd Z undoes. Add Shift to redo.
- Select Marble and click on a track. Space starts or pauses. Without a placed marble the simulator chooses a high open inlet.

## Geometry and evidence

All coordinates use one square edge as 1. A nominal edge is 75 mm. The square and the axis between opposite magnetic edges define the reference frame. The modeled 45° indexing is relative to that frame or the current mating face. The first two close-ups supplied with the brief establish the split tabs and circular socket layout. The booklet drawings establish how single and double channels, elbow pairs and tile shelves fit together.

| Feature | Model | Basis |
| --- | --- | --- |
| Straight half-pipes | 1 and 2 squares between connector midplanes | PicassoTiles lists [2.95 in](https://www.picassotiles.com/products/picassotiles-pap8pksp) and [5.91 in](https://www.picassotiles.com/products/picassotiles-pap8pklp) lengths and 2.17 in overall height. Nominal flange diameter is 0.736 square. |
| Square and couplers | 8 sockets on a radius of 0.33 | Photo fit. The [square joint pack](https://www.picassotiles.com/products/picassotiles-12-piece-marble-run-joint-expansion-pack-pte07) confirms the magnetic support function. The [expansion pack](https://www.picassotiles.com/products/picassotiles-magnet-marble-run-add-on-expansion-pack-15pc-magnet-tile-building-blocks-ptg01) identifies the circle and octagon. |
| Peg depth | 0.042, half the 0.084 plate thickness | Half-depth confirmed by the owner. Absolute thickness estimated. |
| Funnel | 1.60 wide by 2.42 overall | [Funnel pack](https://www.picassotiles.com/products/picassotiles-pap4pkrd) lists 4.72 × 7.17 in. Dish depth and tangent position estimated. |
| Quarter turn and U-turn | 0.5 centerline radius | Inferred from the booklet's one-square bays, adjacent parallel outlets and [U-turn photos](https://cdn.shopify.com/s/files/1/0316/6489/8092/files/PAP6PKSC-01.jpg?v=1786121994). |
| Slopes and stairs | 2 forward, 1 down | Inferred from stacked square alignment and the [S-slide shape](https://www.picassotiles.com/products/picassotiles-pap4pks). |
| Marble | 0.412 diameter | Estimated to clear the modeled bore of 0.494. |

Run `node tools/calibrate.mjs` to repeat the perspective fit. It maps manually picked socket centers, welds and outer corners in the 1896 × 2000 blue-tile photo into the square plane. The fitted socket radius is 0.333 edge with about 0.010 edge RMS landmark residual. This is a fit to a single perspective photo. Lens distortion, molded relief and hand selection limit its accuracy. Core dimensions are in `src/kit.js`. No manufacturing tolerances or certified physical fit are implied.

## Implementation and limits

Three.js caches one mold per catalog shape and shares geometry between all colors. The 12 entries include the marble. A seeded backtracking solver selects spans, drops and turns, reserves their projected footprint, builds supports, and checks connectivity through both funnels to a low outlet. It uses a subset of the library, unrestricted inventory and square-aligned support towers. The default example is an original layout.

Playback integrates speed on sampled paths with scaled time and rolling resistance. Spiral trajectories are guided. Crossways continue straight. Marbles fall at gaps and can share the same endpoint. There is no rigid-body simulation of contacts between balls, magnet strength or structural stability. Manual placement checks competing sockets and duplicate positions but permits unsupported builds and some overlaps.

## Development

Use Node 22 and `npm ci`. Run `npm run dev` for development. Run `npm run build` to regenerate the standalone file. Run `npm test` for geometry, connection and route checks, and `npm run test:browser` after building for Chrome interaction tests. The latter uses the CHROME environment variable or /usr/bin/google-chrome.

## Deployment

The [GitHub Pages action](https://github.com/bioshazard/marble-lab/actions) publishes the root of the `gh-pages` branch to [bios.dev/marble-lab](https://bios.dev/marble-lab/). From a clean checkout, run `npm ci` and `npm run deploy:pages` to test, bundle and push the site to that branch. GitHub then runs the deployment automatically. A push to `main` alone does not update the site in this mode.
