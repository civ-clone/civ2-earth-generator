import { MapToPlay } from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import { EarthStartPlaceRegistry } from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import { RuleRegistry } from '@civ-clone/core-rule/RuleRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
/**
 * How near, in steps, two civilizations' starts on the Earth can be before they can't both play there: 3 or less, which
 *  leaves their capitals working many of the same tiles. Civilization's own Earth has the same rule
 *  (civ1-earth-generator's `tooClose`).
 */
export declare const tooClose = 3;
/** Whether `map` is Civilization II's Earth. */
export declare const isEarthMap: (map: MapToPlay) => boolean;
/**
 * On Civilization II's Earth, a civilization can't play beside one whose start there is `tooClose` to its own, or play
 *  at all where there's no room left for its start, where it or the other is one of `civilizations`, those an add-on
 *  brought. Whichever is chosen first plays. Two of Civilization II's own tribes keep the starts the original gives
 *  them, however near, and random maps are left alone.
 *
 * Nothing here registers it: Civilization II's own tribes need no such rule. Each add-on's glue does, for its own, and
 *  as every `CivilizationAllowed` rule has to agree, two add-ons' work together.
 */
export declare const registerCivilizationAllowed: (
  civilizations: readonly (typeof Civilization)[],
  ruleRegistry?: RuleRegistry,
  earthStartPlaceRegistry?: EarthStartPlaceRegistry
) => void;
export default registerCivilizationAllowed;
