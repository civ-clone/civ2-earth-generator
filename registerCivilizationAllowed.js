"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerCivilizationAllowed = exports.isEarthMap = exports.tooClose = void 0;
const CivilizationAllowed_1 = require("@civ-clone/core-world-generator/Rules/CivilizationAllowed");
const EarthStartPlaceRegistry_1 = require("@civ-clone/core-world-generator/EarthStartPlaceRegistry");
const RuleRegistry_1 = require("@civ-clone/core-rule/RuleRegistry");
const Criterion_1 = require("@civ-clone/core-rule/Criterion");
const Effect_1 = require("@civ-clone/core-rule/Effect");
const topologies_1 = require("@civ-clone/core-world/topologies");
const Earth_1 = require("./Earth");
const EarthMaps_1 = require("./EarthMaps");
const startTiles_1 = require("./startTiles");
/**
 * How near, in steps, two civilizations' starts on the Earth can be before they can't both play there: 3 or less, which
 *  leaves their capitals working many of the same tiles. Civilization's own Earth has the same rule
 *  (civ1-earth-generator's `tooClose`).
 */
exports.tooClose = 3;
/** Whether `map` is Civilization II's Earth. */
const isEarthMap = (map) => map.topologyId === 'staggered-iso' && map.generatorId === Earth_1.earthGeneratorId;
exports.isEarthMap = isEarthMap;
/**
 * On Civilization II's Earth, a civilization can't play beside one whose start there is `tooClose` to its own, or play
 *  at all where there's no room left for its start, where it or the other is one of `civilizations`, those an add-on
 *  brought. Whichever is chosen first plays. Two of Civilization II's own tribes keep the starts the original gives
 *  them, however near, and random maps are left alone.
 *
 * Nothing here registers it: Civilization II's own tribes need no such rule. Each add-on's glue does, for its own, and
 *  as every `CivilizationAllowed` rule has to agree, two add-ons' work together.
 */
const registerCivilizationAllowed = (civilizations, ruleRegistry = RuleRegistry_1.instance, earthStartPlaceRegistry = EarthStartPlaceRegistry_1.instance) => {
    // Finding every start searches the map around each place, so a map's are kept until another place is registered.
    let found = null;
    const starts = (map) => {
        const key = [
            map.width,
            map.height,
            earthStartPlaceRegistry.entries().length,
        ].join('x');
        if (found === null || found.key !== key) {
            found = {
                key,
                starts: (0, startTiles_1.startsOn)((0, EarthMaps_1.getEarthMap)(map.width, map.height), earthStartPlaceRegistry),
            };
        }
        return found.starts;
    };
    ruleRegistry.register(new CivilizationAllowed_1.default(new Criterion_1.default((CivilizationType, chosen, map) => (0, exports.isEarthMap)(map)), new Effect_1.default((CivilizationType, chosen, map) => {
        const start = starts(map).get(CivilizationType), added = civilizations.includes(CivilizationType);
        if (start === undefined) {
            return !added;
        }
        const { width, height } = (0, EarthMaps_1.getEarthMap)(map.width, map.height), topology = (0, topologies_1.createTopology)('staggered-iso', width, height);
        return !chosen.some((Other) => {
            const other = starts(map).get(Other);
            return (Other !== CivilizationType &&
                (added || civilizations.includes(Other)) &&
                other !== undefined &&
                topology.steps(start.x, start.y, other.x, other.y) <= exports.tooClose);
        });
    })));
};
exports.registerCivilizationAllowed = registerCivilizationAllowed;
exports.default = exports.registerCivilizationAllowed;
//# sourceMappingURL=registerCivilizationAllowed.js.map