import EarthMap, { Coordinates } from './EarthMap';
import { EarthStartPlaceRegistry } from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
/** How far from its place a start by place is looked for, in steps on the map's grid. */
export declare const reach = 6;
/** How far from every other start a start by place is kept, in steps, if it can be: then less, but never on one. */
export declare const spacings: number[];
/** The map's own start for `CivilizationType`: its own, or that of the tribe it extends. */
export declare const ownStart: (
  map: EarthMap,
  CivilizationType: typeof Civilization
) => Coordinates | null;
/**
 * Where `CivilizationType` starts on `map` (`Earth#map()`, the map a game is played on): the map's own start for it,
 *  or `null` when it has none. A civilization that extends one of Civilization II's tribes starts where that tribe does.
 *
 * A civilization the map has no start for starts where a plugin places it on the real Earth (`EarthStartPlace`,
 *  registered with `earthStartPlaces`, @civ-clone/core-world-generator's): on land near the place, away from every other
 *  start. With no place registered, only the map's own starts are given.
 */
export declare const startTileOn: (
  map: EarthMap,
  CivilizationType: typeof Civilization,
  earthStartPlaces?: EarthStartPlaceRegistry
) => Coordinates | null;
/**
 * Each start on `map` with whose it is: the map's own tribes', then those by place (`startTileOn`). A civilization that
 *  extends a tribe isn't among them: it starts where the tribe does (`ownStart`).
 */
export declare const startsOn: (
  map: EarthMap,
  earthStartPlaces?: EarthStartPlaceRegistry
) => Map<typeof Civilization, Coordinates>;
/** Every start on `map`, whoever's: the map's own, then those by place (`startTileOn`). */
export declare const startTilesOn: (
  map: EarthMap,
  earthStartPlaces?: EarthStartPlaceRegistry
) => Coordinates[];
export default startTileOn;
