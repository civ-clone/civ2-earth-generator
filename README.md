# civ2-earth-generator

Civilization II's own Earth, as a world `Generator`, on the staggered isometric grid: the twin of civ1-earth-generator.

- `Earth`: the generator, in Civilization II's three sizes, Small (40 × 50), Normal (50 × 80) and Large (75 × 120),
  always on the staggered isometric grid. A size without a map of its own gets the Normal map, so `width()` and
  `height()` say what was made. `map()` is the map it made.
- `Maps/`: each size's terrain, rivers, seed and start positions, as code (`EarthMap`). The terrain is one letter per
  square, in lower case where a river runs, as the original's file has it. A game is played on `playedSquares(map)`:
  the same, with the first and last rows Glacier, as the original makes them on a round world. Specials, huts and
  Grassland shields aren't stored in the original's maps: the original places them from the seed and each square's
  position, and hides the specials of ocean squares with no land in a city's reach, and so does civ2-world.
- `startTileOn(map, CivilizationType)`: where a tribe starts on `map` (`Earth#map()`), as the original's map has it, or
  `null`. Not every tribe has a start on every map (the Small map has 19 of the 21).
- `toDoubled` and `fromDoubled`: our squares in Civilization II's own coordinates, whose x is doubled, and back, for the
  original's formulas.

The maps are derived from the original's own `WORLD_S.MP`, `WORLD_M.MP` and `WORLD.MP` by `tools/generate.ts`, with
`lib/mp.ts` reading the files as the original does (`map_read`, checked against OpenCiv2). The original's files aren't
part of this package. To make the maps again, or to check them against your own copy:

```sh
CIV2_PATH=/path/to/civ2 npm run generate
CIV2_PATH=/path/to/civ2 npm test
```

The original's regional maps (Europe, the Pacific, Greece and the Mediterranean) are in the same format, but most are
flat worlds, which don't wrap east to west, and aren't offered yet.

## Real places

This package answers @civ-clone/core-world-generator's `EarthLocation` rule for the Earth in each of its sizes
(`Rules/EarthLocation`, registered when the package is imported, or with `registerRules`), and `null` for any other
world. A plugin asks `locateOnEarth(world, latitude, longitude)` or `nearestOnEarth(...)` from core-world-generator's
`lib/earthLocation`. `locateOnMap(map, latitude, longitude)` gives the same answer for an `EarthMap`.

Each size is drawn by hand, so each has its own warp, a thin-plate spline from longitude and latitude to the map,
written to `Maps/Locations.ts` by `tools/locate/locate.py`. It starts from an affine fit through the map's start
positions and their tribes' capitals, then is refined by matching the map's land with the real land (Natural Earth's,
as civ1-earth-generator's `tools/earth-maps/land.py` grids it). A place lands within a square or two of where the map
has it: `tests/EarthLocation.test.ts` gives how far each start is from its capital and where some well-known places land.

### Starts by place

`startTileOn(map, CivilizationType)` gives a civilization the map has no start for the start a plugin places on the real
Earth (core-world-generator's `EarthStartPlace`, registered with its `EarthStartPlaceRegistry`). That's the place's
override for the map (`'staggered-iso/earth/<width>x<height>'`) if it has one, unless it's off the map or on another
start. Otherwise it's land within 6 steps of the place, not Glacier or a polar row, as far as it can from every other
start: on the land joined to the nearest land at least 4, then 3, steps away, preferring Grassland, Plains or a river
with room around it over nearer, poorer land; then across the sea at 4 or 3 steps; and only then 2 or 1 step away, in
the same order. Overrides are placed first, then the searches in the order the places were registered, so registering
another place can move a later one. `startTilesOn(map)` includes those starts. Nothing random is drawn, and with no
place registered both give exactly the map's own starts.

The maps are derived from the original's own `WORLD_S.MP`, `WORLD_M.MP` and `WORLD.MP` by `tools/generate.ts`, with
`lib/mp.ts` reading the files as the original does (`map_read`, checked against OpenCiv2). The original's files aren't
part of this package. To make the maps again, or to check them against your own copy:

```sh
CIV2_PATH=/path/to/civ2 npm run generate
CIV2_PATH=/path/to/civ2 npm test
```

The original's regional maps (Europe, the Pacific, Greece and the Mediterranean) are in the same format, but most are
flat worlds, which don't wrap east to west, and aren't offered yet.

## Real places

This package answers @civ-clone/core-world-generator's `EarthLocation` rule for the Earth in each of its sizes
(`Rules/EarthLocation`, registered when the package is imported, or with `registerRules`), and `null` for any other
world. A plugin asks `locateOnEarth(world, latitude, longitude)` or `nearestOnEarth(...)` from core-world-generator's
`lib/earthLocation`. `locateOnMap(map, latitude, longitude)` gives the same answer for an `EarthMap`.

Each size is drawn by hand, so each has its own warp, a thin-plate spline from longitude and latitude to the map,
written to `Maps/Locations.ts` by `tools/locate/locate.py`. It starts from an affine fit through the map's start
positions and their tribes' capitals, then is refined by matching the map's land with the real land (Natural Earth's,
as civ1-earth-generator's `tools/earth-maps/land.py` grids it). A place lands within a square or two of where the map
has it: `tests/EarthLocation.test.ts` gives how far each start is from its capital and where some well-known places land.

### Starts by place

`startTileOn(map, CivilizationType)` gives a civilization the map has no start for the start a plugin places on the real
Earth (core-world-generator's `EarthStartPlace`, registered with its `EarthStartPlaceRegistry`). That's the place's
override for the map (`'staggered-iso/earth/<width>x<height>'`) if it has one, unless it's off the map or on another
start. Otherwise it's the land nearest the place within 6 steps, not Glacier or a polar row, that's at least 4 steps
from every other start (then 3, 2 or 1). It keeps to the land joined to the nearest land if any of it is free, at any spacing, and there prefers
Grassland, Plains or a river with room around it, over nearer, poorer land. Overrides are
placed first, then the searches in the order the places were registered, so registering another place can move a later
one. `startTilesOn(map)` includes those starts. Nothing random is drawn, and with no place registered both give exactly
the map's own starts.
