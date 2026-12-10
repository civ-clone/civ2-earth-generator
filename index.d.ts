export { Earth, earthGeneratorId, terrainTypes } from './Earth';
export { earthMaps, findEarthMap, getEarthMap } from './EarthMaps';
export {
  fromDoubled,
  playedSquares,
  squares,
  terrainLetters,
  toDoubled,
} from './EarthMap';
export { locateOnEarthMap, locateOnMap } from './lib/earthLocation';
export { startTileOn, startTilesOn } from './startTiles';
export { tribes } from './tribes';
export type { EarthMap, Coordinates, Square } from './EarthMap';
import registerRules from './registerRules';
export { registerRules };
