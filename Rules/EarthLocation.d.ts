import EarthLocation from '@civ-clone/core-world-generator/Rules/EarthLocation';
/**
 * The square at a latitude and longitude on the Earth, in each of its sizes (`lib/earthLocation`), and `null` on any
 *  other world. `registerRules` registers it when the package is imported.
 */
export declare const getRules: () => EarthLocation[];
export default getRules;
