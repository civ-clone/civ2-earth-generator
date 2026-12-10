import EarthMap, { Coordinates } from '../EarthMap';
/**
 * The square whose centre is nearest (`x`, `y`) on the staggered isometric map `width` squares wide, `x` and `y` in
 *  squares: square (column, row)'s centre is at (column + 0.5, plus 0.5 on an odd row, row / 2 + 0.25), the rows half a
 *  square apart. The short way round east to west, and the first found of two as near.
 */
export declare const nearestSquare: (
  x: number,
  y: number,
  width: number,
  height: number
) => Coordinates;
/**
 * Where `latitude` and `longitude` are on `map`, one of the Earth's sizes (`Maps/Locations`, fitted by
 *  `tools/locate/locate.py`).
 */
export declare const locateOnMap: (
  map: EarthMap,
  latitude: number,
  longitude: number
) => Coordinates;
/**
 * Where `latitude` and `longitude` are on the Earth made by `generatorId` on the grid `topologyId`, `width` x `height`:
 *  `null` for any other map (a world of another size, which the generator never makes, included).
 */
export declare const locateOnEarthMap: (
  topologyId: string,
  generatorId: string | null,
  width: number,
  height: number,
  latitude: number,
  longitude: number
) => Coordinates | null;
export default locateOnEarthMap;
