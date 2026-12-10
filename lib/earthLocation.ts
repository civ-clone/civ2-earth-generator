import EarthMap, { Coordinates } from '../EarthMap';
import { earthGeneratorId } from '../Earth';
import { findEarthMap } from '../EarthMaps';
import locations from '../Maps/Locations';
import { project } from './projection';

/**
 * The square whose centre is nearest (`x`, `y`) on the staggered isometric map `width` squares wide, `x` and `y` in
 *  squares: square (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, row / 2 + 0.25), the rows half a
 *  square apart. The short way round east to west, and the first found of two as near.
 */
export const nearestSquare = (
  x: number,
  y: number,
  width: number,
  height: number
): Coordinates => {
  const row = Math.floor(y * 2);
  let best: { distance: number; x: number; y: number } | null = null;

  for (let candidateY = row - 2; candidateY <= row + 2; candidateY++) {
    const clampedY = Math.max(0, Math.min(height - 1, candidateY)),
      offset = 0.5 + (clampedY & 1 ? 0.5 : 0);

    for (
      let candidateX = Math.floor(x - offset) - 1;
      candidateX <= Math.floor(x - offset) + 2;
      candidateX++
    ) {
      const dx =
          ((((candidateX + offset - x + width / 2) % width) + width) % width) -
          width / 2,
        dy = clampedY / 2 + 0.25 - y,
        distance = dx * dx + dy * dy;

      if (best === null || distance < best.distance - 1e-9) {
        best = {
          distance,
          x: ((candidateX % width) + width) % width,
          y: clampedY,
        };
      }
    }
  }

  return { x: best!.x, y: best!.y };
};

/**
 * Where `latitude` and `longitude` are on `map`, one of the Earth's sizes (`Maps/Locations`, fitted by
 *  `tools/locate/locate.py`).
 */
export const locateOnMap = (
  map: EarthMap,
  latitude: number,
  longitude: number
): Coordinates => {
  const [x, y] = project(
    locations[`${map.width}x${map.height}`],
    latitude,
    longitude
  );

  return nearestSquare(x, y, map.width, map.height);
};

/**
 * Where `latitude` and `longitude` are on the Earth made by `generatorId` on the grid `topologyId`, `width` x `height`:
 *  `null` for any other map (a world of another size, which the generator never makes, included).
 */
export const locateOnEarthMap = (
  topologyId: string,
  generatorId: string | null,
  width: number,
  height: number,
  latitude: number,
  longitude: number
): Coordinates | null => {
  const map =
    topologyId === 'staggered-iso' && generatorId === earthGeneratorId
      ? findEarthMap(width, height)
      : null;

  return map === null ? null : locateOnMap(map, latitude, longitude);
};

export default locateOnEarthMap;
