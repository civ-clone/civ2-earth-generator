import CivilizationAllowed, {
  MapToPlay,
} from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import {
  EarthStartPlaceRegistry,
  instance as earthStartPlaceRegistryInstance,
} from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import {
  RuleRegistry,
  instance as ruleRegistryInstance,
} from '@civ-clone/core-rule/RuleRegistry';
import Civilization from '@civ-clone/core-civilization/Civilization';
import { Coordinates } from './EarthMap';
import Criterion from '@civ-clone/core-rule/Criterion';
import Effect from '@civ-clone/core-rule/Effect';
import { createTopology } from '@civ-clone/core-world/topologies';
import { earthGeneratorId } from './Earth';
import { getEarthMap } from './EarthMaps';
import EarthStartPlace from '@civ-clone/core-world-generator/EarthStartPlace';
import { ownStart, startsOn } from './startTiles';

/**
 * How near, in steps, two civilizations' starts on the Earth can be before they can't both play there: 3 or less, which
 *  leaves their capitals working many of the same tiles. Civilization's own Earth has the same rule
 *  (civ1-earth-generator's `tooClose`).
 */
export const tooClose = 3;

/** Whether `map` is Civilization II's Earth. */
export const isEarthMap = (map: MapToPlay): boolean =>
  map.topologyId === 'staggered-iso' && map.generatorId === earthGeneratorId;

/**
 * On Civilization II's Earth, a civilization can't play beside one whose start there is `tooClose` to its own, or play
 *  at all where there's no room left for its start, where it or the other is one of `civilizations`, those an add-on
 *  brought. Whichever is chosen first plays. Two of Civilization II's own tribes keep the starts the original gives
 *  them, however near, and random maps are left alone.
 *
 * Nothing here registers it: Civilization II's own tribes need no such rule. Each add-on's glue does, for its own, and
 *  as every `CivilizationAllowed` rule has to agree, two add-ons' work together.
 */
export const registerCivilizationAllowed = (
  civilizations: readonly (typeof Civilization)[],
  ruleRegistry: RuleRegistry = ruleRegistryInstance,
  earthStartPlaceRegistry: EarthStartPlaceRegistry = earthStartPlaceRegistryInstance
): void => {
  // Finding every start searches the map around each place, so a map's are kept until the places change.
  let found: {
    key: string;
    places: readonly EarthStartPlace[];
    starts: Map<typeof Civilization, Coordinates>;
  } | null = null;

  const starts = (map: MapToPlay): Map<typeof Civilization, Coordinates> => {
    const key = `${map.width}x${map.height}`,
      places = earthStartPlaceRegistry.entries();

    if (
      found === null ||
      found.key !== key ||
      found.places.length !== places.length ||
      found.places.some((place, index) => place !== places[index])
    ) {
      found = {
        key,
        places: [...places],
        starts: startsOn(
          getEarthMap(map.width, map.height),
          earthStartPlaceRegistry
        ),
      };
    }

    return found.starts;
  };

  // One that extends one of Civilization II's tribes starts where that tribe does (`startTileOn`).
  const startOf = (
    map: MapToPlay,
    CivilizationType: typeof Civilization
  ): Coordinates | null =>
    starts(map).get(CivilizationType) ??
    ownStart(getEarthMap(map.width, map.height), CivilizationType);

  ruleRegistry.register(
    new CivilizationAllowed(
      new Criterion(
        (
          CivilizationType: typeof Civilization,
          chosen: readonly (typeof Civilization)[],
          map: MapToPlay
        ): boolean => isEarthMap(map)
      ),
      new Effect(
        (
          CivilizationType: typeof Civilization,
          chosen: readonly (typeof Civilization)[],
          map: MapToPlay
        ): boolean => {
          const start = startOf(map, CivilizationType),
            added = civilizations.includes(CivilizationType);

          if (start === null) {
            return !added;
          }

          const { width, height } = getEarthMap(map.width, map.height),
            topology = createTopology('staggered-iso', width, height);

          return !chosen.some((Other: typeof Civilization): boolean => {
            const other = startOf(map, Other);

            return (
              Other !== CivilizationType &&
              (added || civilizations.includes(Other)) &&
              other !== null &&
              topology.steps(start.x, start.y, other.x, other.y) <= tooClose
            );
          });
        }
      )
    )
  );
};

export default registerCivilizationAllowed;
