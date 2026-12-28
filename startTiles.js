"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.startTilesOn = exports.startsOn = exports.startTileOn = exports.ownStart = exports.spacings = exports.reach = void 0;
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
exports.ownStart = ownStart;
/** The places registered for civilizations the map has no start for, the last registered for each, in order. */
const placesOn = (map, earthStartPlaces) => {
    const seen = new Set();
    return earthStartPlaces
        .entries()
        .reverse()
        .filter((place) => {
        const CivilizationType = place.civilizationType();
        if (seen.has(CivilizationType) ||
            (0, exports.ownStart)(map, CivilizationType) !== null) {
            return false;
        }
        seen.add(CivilizationType);
        return true;
    })
        .reverse();
};
/** `place`'s override for `map`, or `null` when it has none, or it's off the map or on one of `others`. */
const overrideOn = (map, place, others) => {
    const override = place.override((0, EarthStartPlace_1.earthMapKey)('staggered-iso', 'earth', map.width, map.height));
    return override === null ||
        !Number.isInteger(override.x) ||
        !Number.isInteger(override.y) ||
        override.x < 0 ||
        override.x >= map.width ||
        override.y < 0 ||
        override.y >= map.height ||
        others.some((other) => other.x === override.x && other.y === override.y)
        ? null
        : override;
};
/**
 * The land nearest `place` on `map` (`lib/earthLocation`), not Glacier or a polar row, within 6 steps, at least 4 steps
 *  from every start in `others`, then 3, 2 or 1. It looks first on the land joined to the nearest land (through the ice
 *  too, not across the sea) at 4 then 3 steps from the others, preferring there Grassland, Plains or a river with room
 *  around it (at least half the land within 2 steps), then Grassland, Plains or a river, then any of it; then across
 *  the sea at 4 then 3 steps; and only then the same at 2 then 1 step: nearest first,
 *  then the shortest distance, then the grid's order. No random number is drawn. `null` when there's no land free
 *  within reach.
 */
const searchOn = (map, place, others) => {
    const topology = (0, topologies_1.createTopology)('staggered-iso', map.width, map.height), squares = (0, EarthMap_1.playedSquares)(map), square = (x, y) => squares[y * map.width + x], land = (x, y) => !['O', 'I'].includes(square(x, y).letter), centre = (0, earthLocation_1.locateOnMap)(map, place.latitude(), place.longitude()), candidates = topology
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
        !['O', 'I'].includes(square(x, y).letter))
        .sort((a, b) => a.steps - b.steps || a.distance - b.distance || a.index - b.index), good = ({ x, y }) => ['G', 'P'].includes(square(x, y).letter) || square(x, y).river, roomy = ({ x, y }) => {
        const around = topology
            .area(x, y, 2)
            .filter(([ax, ay]) => topology.steps(x, y, ax, ay) <= 2);
        return (around.filter(([ax, ay]) => land(ax, ay)).length * 2 >= around.length);
    }, 
    // The land joined to the nearest candidate, within reach: better land is only looked for there, not over the sea.
    home = new Set(), queue = candidates.slice(0, 1).map(({ x, y }) => [x, y]);
    queue.forEach(([x, y]) => home.add(`${x},${y}`));
    while (queue.length > 0) {
        const [x, y] = queue.shift();
        topology.directions().forEach((direction) => {
            const next = topology.neighbour(x, y, direction);
            if (next !== null &&
                !home.has(`${next[0]},${next[1]}`) &&
                // Through the ice too, the polar rows included, joining a coast split by it, though a start is never on it.
                square(next[0], next[1]).letter !== 'O' &&
                topology.steps(centre.x, centre.y, next[0], next[1]) <= exports.reach) {
                home.add(`${next[0]},${next[1]}`);
                queue.push(next);
            }
        });
    }
    const onHome = ({ x, y }) => home.has(`${x},${y}`), spacedFrom = (spacing) => ({ x, y }) => others.every((other) => topology.steps(x, y, other.x, other.y) >= spacing), onHomeAt = (spacing) => [
        (at) => spacedFrom(spacing)(at) && onHome(at) && good(at) && roomy(at),
        (at) => spacedFrom(spacing)(at) && onHome(at) && good(at),
        (at) => spacedFrom(spacing)(at) && onHome(at),
    ], [widest, wide, narrow, narrowest] = exports.spacings, 
    // The home land well spaced, then across the sea well spaced, then the same crowded closer.
    tiers = [
        ...onHomeAt(widest),
        ...onHomeAt(wide),
        spacedFrom(widest),
        spacedFrom(wide),
        ...onHomeAt(narrow),
        ...onHomeAt(narrowest),
        spacedFrom(narrow),
        spacedFrom(narrowest),
    ];
    for (const tier of tiers) {
        const found = candidates.find(tier);
        if (found !== undefined) {
            return { x: found.x, y: found.y };
        }
    }
    return null;
};
/**
 * Every start by place on `map`, in the order the places were registered: first each override (`overrideOn`), kept off
 *  the map's starts and the overrides before it, so an earlier place's search never takes a later one's override; then
 *  each search (`searchOn`), kept from all of those and the searches before it.
 */
const startsByPlace = (map, earthStartPlaces) => {
    const places = placesOn(map, earthStartPlaces), others = map.startTiles.map(([, coordinates]) => coordinates), starts = new Map();
    places.forEach((place) => {
        const start = overrideOn(map, place, others);
        if (start !== null) {
            others.push(start);
            starts.set(place, start);
        }
    });
    places
        .filter((place) => !starts.has(place))
        .forEach((place) => {
        const start = searchOn(map, place, others);
        if (start !== null) {
            others.push(start);
            starts.set(place, start);
        }
    });
    return places
        .filter((place) => starts.has(place))
        .map((place) => [place.civilizationType(), starts.get(place)]);
};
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
    const own = (0, exports.ownStart)(map, CivilizationType);
    if (own !== null) {
        // A copy: the map's own is every game's.
        return own;
    }
    const [, coordinates] = (_a = startsByPlace(map, earthStartPlaces).find(([PlacedType]) => PlacedType === CivilizationType)) !== null && _a !== void 0 ? _a : [];
    return coordinates === undefined ? null : { ...coordinates };
};
exports.startTileOn = startTileOn;
/**
 * Each start on `map` with whose it is: the map's own tribes', then those by place (`startTileOn`). A civilization that
 *  extends a tribe isn't among them: it starts where the tribe does (`ownStart`).
 */
const startsOn = (map, earthStartPlaces = EarthStartPlaceRegistry_1.instance) => new Map([...map.startTiles, ...startsByPlace(map, earthStartPlaces)].map(([CivilizationType, { x, y }]) => [CivilizationType, { x, y }]));
exports.startsOn = startsOn;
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