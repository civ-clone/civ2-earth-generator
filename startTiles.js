"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startTilesOn = exports.startTileOn = exports.spacings = exports.reach = void 0;
const EarthMap_1 = require("./EarthMap");
const EarthStartPlace_1 = require("@civ-clone/core-world-generator/EarthStartPlace");
const EarthStartPlaceRegistry_1 = require("@civ-clone/core-world-generator/EarthStartPlaceRegistry");
const topologies_1 = require("@civ-clone/core-world/topologies");
const earthLocation_1 = require("./lib/earthLocation");
/** How far from its place a start by place is looked for, in steps on the map's grid. */
exports.reach = 6;
/** How far from every other start a start by place is kept, in steps, if it can be: then less, but never on one. */
exports.spacings = [4, 3, 2, 1];
/** The map's own start for `CivilizationType`: its own, or that of the tribe it extends. */
const ownStart = (map, CivilizationType) => {
    var _a;
    const [, coordinates] = (_a = map.startTiles.find(([TribeType]) => CivilizationType === TribeType ||
        CivilizationType.prototype instanceof TribeType)) !== null && _a !== void 0 ? _a : [];
    return coordinates === undefined ? null : { ...coordinates };
};
/** The places registered for civilizations the map has no start for, the last registered for each, in order. */
const placesOn = (map, earthStartPlaces) => {
    const seen = new Set();
    return earthStartPlaces
        .entries()
        .reverse()
        .filter((place) => {
        const CivilizationType = place.civilizationType();
        if (seen.has(CivilizationType) ||
            ownStart(map, CivilizationType) !== null) {
            return false;
        }
        seen.add(CivilizationType);
        return true;
    })
        .reverse();
};
/**
 * Where `place` puts a start on `map`: its override for the map, or the land nearest it (`lib/earthLocation`), not
 *  Glacier or a polar row, within 6 steps, at least 4 steps from every start in `others`, then 3, 2 or 1: nearest first, then the shortest distance, then
 *  the grid's order. No random number is drawn. `null` when there's no land free within reach.
 */
const startByPlace = (map, place, others) => {
    const override = place.override((0, EarthStartPlace_1.earthMapKey)('staggered-iso', 'earth', map.width, map.height));
    if (override !== null) {
        if (!Number.isInteger(override.x) ||
            !Number.isInteger(override.y) ||
            override.x < 0 ||
            override.x >= map.width ||
            override.y < 0 ||
            override.y >= map.height) {
            throw new RangeError(`startTileOn: ${place.civilizationType().name}'s start (${override.x}, ${override.y}) is off the ${map.width} x ${map.height} map.`);
        }
        return override;
    }
    const topology = (0, topologies_1.createTopology)('staggered-iso', map.width, map.height), squares = (0, EarthMap_1.playedSquares)(map), centre = (0, earthLocation_1.locateOnMap)(map, place.latitude(), place.longitude()), candidates = topology
        .area(centre.x, centre.y, exports.reach)
        .map(([x, y], index) => ({
        index,
        steps: topology.steps(centre.x, centre.y, x, y),
        distance: topology.distance(centre.x, centre.y, x, y),
        x,
        y,
    }))
        .filter(({ steps, x, y }) => steps <= exports.reach &&
        // Land, but not the ice: the polar rows a game makes Glacier, or Glacier elsewhere.
        y > 0 &&
        y < map.height - 1 &&
        !['O', 'I'].includes(squares[y * map.width + x].letter))
        .sort((a, b) => a.steps - b.steps || a.distance - b.distance || a.index - b.index);
    for (const spacing of exports.spacings) {
        const found = candidates.find(({ x, y }) => others.every((other) => topology.steps(x, y, other.x, other.y) >= spacing));
        if (found !== undefined) {
            return { x: found.x, y: found.y };
        }
    }
    return null;
};
/** Every start by place on `map`, in the order the places were registered, each kept from the map's and those before. */
const startsByPlace = (map, earthStartPlaces) => placesOn(map, earthStartPlaces).reduce((starts, place) => {
    const start = startByPlace(map, place, [
        ...map.startTiles.map(([, coordinates]) => coordinates),
        ...starts.map(([, coordinates]) => coordinates),
    ]);
    return start === null
        ? starts
        : [...starts, [place.civilizationType(), start]];
}, []);
/**
 * Where `CivilizationType` starts on `map` (`Earth#map()`, the map a game is played on): the map's own start for it,
 *  or `null` when it has none. A civilization that extends one of Civilization II's tribes starts where that tribe does.
 *
 * A civilization the map has no start for starts where a plugin places it on the real Earth (`EarthStartPlace`,
 *  registered with `earthStartPlaces`, @civ-clone/core-world-generator's): on land near the place, away from every other
 *  start. With no place registered, only the map's own starts are given.
 */
const startTileOn = (map, CivilizationType, earthStartPlaces = EarthStartPlaceRegistry_1.instance) => {
    var _a;
    const own = ownStart(map, CivilizationType);
    if (own !== null) {
        // A copy: the map's own is every game's.
        return own;
    }
    const [, coordinates] = (_a = startsByPlace(map, earthStartPlaces).find(([PlacedType]) => PlacedType === CivilizationType)) !== null && _a !== void 0 ? _a : [];
    return coordinates === undefined ? null : { ...coordinates };
};
exports.startTileOn = startTileOn;
/** Every start on `map`, whoever's: the map's own, then those by place (`startTileOn`). */
const startTilesOn = (map, earthStartPlaces = EarthStartPlaceRegistry_1.instance) => [
    ...map.startTiles.map(([, coordinates]) => ({ ...coordinates })),
    ...startsByPlace(map, earthStartPlaces).map(([, coordinates]) => ({
        ...coordinates,
    })),
];
exports.startTilesOn = startTilesOn;
exports.default = exports.startTileOn;
//# sourceMappingURL=startTiles.js.map