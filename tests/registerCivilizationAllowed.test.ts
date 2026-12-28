import { English } from '@civ-clone/base-civilization-english/English';
import { French } from '@civ-clone/base-civilization-french/French';
import registerCivilizationAllowed, {
  tooClose,
} from '../registerCivilizationAllowed';
import Civilization from '@civ-clone/core-civilization/Civilization';
import EarthStartPlace from '@civ-clone/core-world-generator/EarthStartPlace';
import EarthStartPlaceRegistry from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import { civilizationAllowed } from '@civ-clone/core-world-generator/Rules/CivilizationAllowed';
import { createTopology } from '@civ-clone/core-world/topologies';
import { earthMaps } from '../EarthMaps';
import { expect } from 'chai';
import { startsOn } from '../startTiles';

class Belgian extends Civilization {}
class Maori extends Civilization {}
class Polar extends Civilization {}

const setUp = () => {
    const rules = new RuleRegistry(),
      places = new EarthStartPlaceRegistry();

    places.register(
      new EarthStartPlace(Belgian, 50.85, 4.35),
      new EarthStartPlace(Maori, -37.7, 175.2),
      // Out in the South Pacific, with no land in reach.
      new EarthStartPlace(Polar, -45, -130)
    );
    registerCivilizationAllowed([Belgian, Maori, Polar], rules, places);

    return { places, rules };
  },
  on = (
    { width, height }: { width: number; height: number },
    generatorId = 'earth'
  ) => ({ topologyId: 'staggered-iso', generatorId, width, height });

describe('Who can play beside whom on the Earth', (): void => {
  earthMaps.forEach((map) => {
    it(`${map.width}x${map.height}: added civilizations crowded together can't play beside one that starts too near, whichever was chosen first`, (): void => {
      // Starts by place are kept 4 steps apart where there's room, so it takes a crowd to bring any nearer.
      const { places, rules } = setUp(),
        crowd = Array.from({ length: 14 }, () => class extends Civilization {}),
        topology = createTopology('staggered-iso', map.width, map.height);

      places.register(
        ...crowd.map(
          (CivilizationType) => new EarthStartPlace(CivilizationType, 50, 10)
        )
      );
      registerCivilizationAllowed(crowd, rules, places);

      const starts = startsOn(map, places),
        placed = [...starts.keys()];
      let near = 0;

      crowd
        .filter((CivilizationType) => starts.has(CivilizationType))
        .forEach((CivilizationType) =>
          placed
            .filter((Other) => Other !== CivilizationType)
            .forEach((Other) => {
              const from = starts.get(CivilizationType)!,
                to = starts.get(Other)!,
                far = topology.steps(from.x, from.y, to.x, to.y) > tooClose;

              near += far ? 0 : 1;
              expect(
                civilizationAllowed(CivilizationType, [Other], on(map), rules)
              ).to.equal(far);
              expect(
                civilizationAllowed(Other, [CivilizationType], on(map), rules)
              ).to.equal(far);
            })
        );

      expect(near).to.be.above(0);
      expect(civilizationAllowed(Belgian, [Maori], on(map), rules)).to.equal(
        true
      );
    });
  });

  it("one with no land for its start can't play", (): void => {
    const { places, rules } = setUp(),
      [, normal] = earthMaps;

    expect(startsOn(normal, places).has(Polar)).to.equal(false);
    expect(civilizationAllowed(Polar, [], on(normal), rules)).to.equal(false);
  });

  it("leaves Civilization II's own tribes, and every other map, alone", (): void => {
    const { rules } = setUp(),
      [small] = earthMaps;

    expect(civilizationAllowed(English, [French], on(small), rules)).to.equal(
      true
    );
    [Belgian, Polar].forEach((CivilizationType) =>
      expect(
        civilizationAllowed(
          CivilizationType,
          [English, French],
          on(small, 'simple'),
          rules
        )
      ).to.equal(true)
    );
  });

  it('finds the starts again once another place is registered', (): void => {
    const { places, rules } = setUp(),
      [, normal] = earthMaps;

    class Dutch extends Civilization {}

    registerCivilizationAllowed([Dutch], rules, places);
    // No place, so no start: it can't play.
    expect(civilizationAllowed(Dutch, [], on(normal), rules)).to.equal(false);
    places.register(new EarthStartPlace(Dutch, 52.4, 4.9));
    expect(civilizationAllowed(Dutch, [], on(normal), rules)).to.equal(true);
  });
});
