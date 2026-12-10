"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.locateOnEarthMap = exports.locateOnMap = exports.nearestSquare = void 0;
const Earth_1 = require("../Earth");
const EarthMaps_1 = require("../EarthMaps");
const Locations_1 = require("../Maps/Locations");
const projection_1 = require("./projection");
/**
 * The square whose centre is nearest (`x`, `y`) on the staggered isometric map `width` squares wide, `x` and `y` in
 *  squares: square (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, row / 2 + 0.25), the rows half a
 *  square apart. The short way round east to west, and the first found of two as near.
 */
const nearestSquare = (x, y, width, height) => {
    const row = Math.floor(y * 2);
    let best = null;
    for (let candidateY = row - 2; candidateY <= row + 2; candidateY++) {
        const clampedY = Math.max(0, Math.min(height - 1, candidateY)), offset = 0.5 + (clampedY & 1 ? 0.5 : 0);
        for (let candidateX = Math.floor(x - offset) - 1; candidateX <= Math.floor(x - offset) + 2; candidateX++) {
            const dx = ((((candidateX + offset - x + width / 2) % width) + width) % width) -
                width / 2, dy = clampedY / 2 + 0.25 - y, distance = dx * dx + dy * dy;
            if (best === null || distance < best.distance - 1e-9) {
                best = {
                    distance,
                    x: ((candidateX % width) + width) % width,
                    y: clampedY,
                };
            }
        }
    }
    return { x: best.x, y: best.y };
};
exports.nearestSquare = nearestSquare;
/**
 * Where `latitude` and `longitude` are on `map`, one of the Earth's sizes (`Maps/Locations`, fitted by
 *  `tools/locate/locate.py`).
 */
const locateOnMap = (map, latitude, longitude) => {
    const [x, y] = (0, projection_1.project)(Locations_1.default[`${map.width}x${map.height}`], latitude, longitude);
    return (0, exports.nearestSquare)(x, y, map.width, map.height);
};
exports.locateOnMap = locateOnMap;
/**
 * Where `latitude` and `longitude` are on the Earth made by `generatorId` on the grid `topologyId`, `width` x `height`:
 *  `null` for any other map (a world of another size, which the generator never makes, included).
 */
const locateOnEarthMap = (topologyId, generatorId, width, height, latitude, longitude) => {
    const map = topologyId === 'staggered-iso' && generatorId === Earth_1.earthGeneratorId
        ? (0, EarthMaps_1.findEarthMap)(width, height)
        : null;
    return map === null ? null : (0, exports.locateOnMap)(map, latitude, longitude);
};
exports.locateOnEarthMap = locateOnEarthMap;
exports.default = exports.locateOnEarthMap;
//# sourceMappingURL=earthLocation.js.map