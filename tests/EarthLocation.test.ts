import EarthMap, { Coordinates, playedSquares } from '../EarthMap';
import {
  locateOnEarth,
  nearestOnEarth,
} from '@civ-clone/core-world-generator/lib/earthLocation';
import { locateOnEarthMap, locateOnMap } from '../lib/earthLocation';
import { startTileOn, startTilesOn } from '../startTiles';
import Civilization from '@civ-clone/core-civilization/Civilization';
import Earth from '../Earth';
import EarthStartPlace from '@civ-clone/core-world-generator/EarthStartPlace';
import EarthStartPlaceRegistry from '@civ-clone/core-world-generator/EarthStartPlaceRegistry';
import Generator from '@civ-clone/core-world-generator/Generator';
import { ITopology } from '@civ-clone/core-world/Topology';
import { Ocean } from '@civ-clone/base-terrain-ocean/Ocean';
import RuleRegistry from '@civ-clone/core-rule/RuleRegistry';
import Terrain from '@civ-clone/core-terrain/Terrain';
import World from '@civ-clone/core-world/World';
import { createTopology } from '@civ-clone/core-world/topologies';
import { earthMaps } from '../EarthMaps';
import { expect } from 'chai';
import locations from '../Maps/Locations';
import registerRules from '../registerRules';

// Each tribe's capital, as `tools/locate/locate.py` pairs it with the map's start.
const capitals: { [tribe: string]: [number, number] } = {
    Roman: [41.9, 12.5],
    Babylonian: [32.5, 44.4],
    German: [52.5, 13.4],
    Egyptian: [25.7, 32.6],
    American: [38.9, -77.0],
    Greek: [38.0, 23.7],
    Indian: [28.6, 77.2],
    Russian: [55.8, 37.6],
    Zulu: [-28.3, 31.4],
    French: [48.9, 2.4],
    Aztec: [19.4, -99.1],
    Chinese: [39.9, 116.4],
    English: [51.5, -0.1],
    Mongol: [47.2, 102.8],
    Celtic: [52.5, -7.9],
    Japanese: [35.0, 135.8],
    Viking: [63.4, 10.4],
    Spanish: [40.4, -3.7],
    Persian: [29.9, 52.9],
    Carthaginian: [36.85, 10.3],
    Sioux: [45.6, -107.4],
  },
  // How far, in steps, a start may be from where its capital lands: the maps' own starts aren't always at the capital.
  tolerance = 6,
  places: { [name: string]: [number, number] } = {
    'Mount Fuji': [35.36, 138.73],
    Uluru: [-25.34, 131.04],
    'the Great Barrier Reef': [-18.3, 147.7],
    Krakatoa: [-6.1, 105.42],
    Kilimanjaro: [-3.07, 37.35],
    'Old Faithful': [44.46, -110.83],
    'Mount Sinai': [28.54, 33.97],
    'Mount Kailash': [31.07, 81.31],
    'Sri Pada': [6.81, 80.5],
  },
  topologies = new Map<EarthMap, ITopology>(),
  topologyOf = (map: EarthMap): ITopology => {
    if (!topologies.has(map)) {
      topologies.set(
        map,
        createTopology('staggered-iso', map.width, map.height)
      );
    }

    return topologies.get(map)!;
  },
  lands = new Map<EarthMap, boolean[]>(),
  isLand = (map: EarthMap, { x, y }: Coordinates): boolean => {
    if (!lands.has(map)) {
      lands.set(
        map,
        playedSquares(map).map(({ letter }) => letter !== 'O')
      );
    }

    return lands.get(map)![y * map.width + x];
  },
  // The squares within 3 steps of where `place` lands, nearest first, as `nearestOnEarth` looks at them.
  nearest = (
    map: EarthMap,
    place: [number, number],
    matches: (at: Coordinates) => boolean
  ): Coordinates | null => {
    const topology = topologyOf(map),
      centre = locateOnMap(map, ...place);

    return (
      topology
        .area(centre.x, centre.y, 3)
        .map(([x, y], index) => ({
          index,
          steps: topology.steps(centre.x, centre.y, x, y),
          distance: topology.distance(centre.x, centre.y, x, y),
          x,
          y,
        }))
        .filter(({ steps }) => steps <= 3)
        .sort(
          (a, b) =>
            a.steps - b.steps || a.distance - b.distance || a.index - b.index
        )
        .map(({ x, y }) => ({ x, y }))
        .find(matches) ?? null
    );
  },
  // The land joined to `from`.
  landmass = (map: EarthMap, from: Coordinates): Set<string> => {
    const topology = topologyOf(map),
      seen = new Set<string>([`${from.x},${from.y}`]),
      queue = [from];

    while (queue.length) {
      const at = queue.shift()!;

      topology.directions().forEach((direction) => {
        const next = topology.neighbour(at.x, at.y, direction);

        if (next !== null && !seen.has(`${next[0]},${next[1]}`)) {
          const [x, y] = next;

          if (isLand(map, { x, y })) {
            seen.add(`${x},${y}`);
            queue.push({ x, y });
          }
        }
      });
    }

    return seen;
  },
  startOf = (map: EarthMap, tribe: string): Coordinates =>
    map.startTiles.find(([TribeType]) => TribeType.name === tribe)![1],
  on = (map: EarthMap, tribe: string, at: Coordinates | null): boolean =>
    at !== null && landmass(map, startOf(map, tribe)).has(`${at.x},${at.y}`),
  // On land that no tribe starts on: Australia has no start on any of the maps.
  awayFromStarts = (map: EarthMap, at: Coordinates | null): boolean =>
    at !== null &&
    map.startTiles.every(
      ([, start]) => !landmass(map, start).has(`${at.x},${at.y}`)
    );

describe('Where real places are on the Earth', (): void => {
  earthMaps.forEach((map): void => {
    const name = `${map.width} × ${map.height}`;

    it(`${name}: every start is within ${tolerance} steps of where its capital lands`, (): void => {
      const topology = topologyOf(map);

      map.startTiles.forEach(([TribeType, start]) => {
        const at = locateOnMap(map, ...capitals[TribeType.name]);

        expect(
          topology.steps(at.x, at.y, start.x, start.y),
          TribeType.name
        ).most(tolerance);
      });
    });

    it(`${name}: well-known places land where the map has them`, (): void => {
      const land = (place: string) =>
          nearest(map, places[place], (at) => isLand(map, at)),
        water = (place: string) =>
          nearest(map, places[place], (at) => !isLand(map, at));

      expect(on(map, 'Japanese', land('Mount Fuji')), 'Mount Fuji').true;
      expect(awayFromStarts(map, land('Uluru')), 'Uluru').true;
      expect(
        awayFromStarts(
          map,
          nearest(map, places['the Great Barrier Reef'], (at) =>
            isLand(map, at)
          )
        ),
        'the Great Barrier Reef'
      ).true;
      expect(water('the Great Barrier Reef'), 'the Great Barrier Reef').not
        .null;
      expect(water('Krakatoa'), 'Krakatoa').not.null;
      expect(on(map, 'Zulu', land('Kilimanjaro')), 'Kilimanjaro').true;
      expect(on(map, 'Sioux', land('Old Faithful')), 'Old Faithful').true;
      expect(on(map, 'Egyptian', land('Mount Sinai')), 'Mount Sinai').true;
      expect(on(map, 'Indian', land('Mount Kailash')), 'Mount Kailash').true;
      expect(land('Sri Pada'), 'Sri Pada').not.null;
    });
  });

  it('answers only for a world on the Earth', (): void => {
    expect(locateOnEarthMap('staggered-iso', 'earth', 50, 80, 0, 0)).not.null;
    expect(locateOnEarthMap('staggered-iso', 'earth', 52, 80, 0, 0)).null;
    expect(locateOnEarthMap('staggered-iso', 'random', 50, 80, 0, 0)).null;
    expect(locateOnEarthMap('square', 'earth', 80, 50, 0, 0)).null;
    expect(locateOnEarthMap('hex-odd-r', 'earth', 80, 52, 0, 0)).null;
  });

  it('wraps the longitude', (): void => {
    // Either side of each map's seam lands within a square or two.
    earthMaps.forEach((map) => {
      const seam = locations[`${map.width}x${map.height}`].seam,
        topology = topologyOf(map);

      [-30, 0, 30].forEach((latitude) => {
        const west = locateOnMap(map, latitude, seam - 0.01),
          east = locateOnMap(map, latitude, seam + 0.01);

        expect(
          topology.steps(west.x, west.y, east.x, east.y),
          `${map.width} x ${map.height} at ${latitude}`
        ).most(2);
      });
    });

    earthMaps.forEach((map) =>
      expect(locateOnMap(map, 35.36, 138.73 - 360)).eql(
        locateOnMap(map, 35.36, 138.73)
      )
    );
  });
});

describe('EarthLocation', (): void => {
  it('gives the square of a world on the Earth, and null on any other', async (): Promise<void> => {
    const ruleRegistry = new RuleRegistry(),
      earth = await new World(new Earth(80, 50), ruleRegistry).build();

    class Elsewhere extends Generator {
      id(): string {
        return 'elsewhere';
      }

      async generate(): Promise<Terrain[]> {
        return Array.from({ length: 50 * 80 }, () => new Ocean());
      }
    }

    const elsewhere = await new World(
      new Elsewhere(80, 50, { topologyId: 'staggered-iso' }),
      ruleRegistry
    ).build();

    registerRules(ruleRegistry);

    const fuji = locateOnEarth(earth, 35.36, 138.73, ruleRegistry)!,
      expected = locateOnMap(earthMaps[1], 35.36, 138.73);

    expect([fuji.x(), fuji.y()]).eql([expected.x, expected.y]);
    expect(
      nearestOnEarth(
        earth,
        -25.34,
        131.04,
        { matches: (tile) => tile.isLand() },
        ruleRegistry
      )!.isLand()
    ).true;
    expect(locateOnEarth(elsewhere, 35.36, 138.73, ruleRegistry)).null;
  });
});

describe('Starts by place', (): void => {
  class Khmer extends Civilization {}
  class Khmer2 extends Civilization {}
  class Khmer3 extends Civilization {}
  class Khmer4 extends Civilization {}

  const [, map] = earthMaps;

  it('leaves every start as the map has it with no place registered', (): void => {
    const places = new EarthStartPlaceRegistry();

    earthMaps.forEach((map) => {
      expect(startTilesOn(map, places)).eql(
        map.startTiles.map(([, start]) => start)
      );
      map.startTiles.forEach(([TribeType, start]) =>
        expect(startTileOn(map, TribeType, places)).eql(start)
      );
      expect(startTileOn(map, Khmer, places)).null;
    });
  });

  it('starts a civilization the map has none for at its place, on land, away from the others', (): void => {
    const places = new EarthStartPlaceRegistry(),
      topology = topologyOf(map);

    places.register(
      new EarthStartPlace(Khmer, 13.4, 103.9),
      // The same place: it starts elsewhere.
      new EarthStartPlace(Khmer2, 13.4, 103.9)
    );

    const khmer = startTileOn(map, Khmer, places)!,
      khmer2 = startTileOn(map, Khmer2, places)!,
      angkor = locateOnMap(map, 13.4, 103.9);

    expect(isLand(map, khmer)).true;
    expect(topology.steps(khmer.x, khmer.y, angkor.x, angkor.y)).most(6);
    [...map.startTiles.map(([, start]) => start), khmer].forEach((other) =>
      expect(topology.steps(khmer2.x, khmer2.y, other.x, other.y)).least(1)
    );
    map.startTiles.forEach(([, start]) =>
      expect(topology.steps(khmer.x, khmer.y, start.x, start.y)).least(1)
    );
    expect(startTilesOn(map, places)).eql([
      ...map.startTiles.map(([, start]) => start),
      khmer,
      khmer2,
    ]);
    // The same each time: nothing random.
    expect(startTileOn(map, Khmer, places)).eql(khmer);
  });

  it('never starts on the ice', (): void => {
    const places = new EarthStartPlaceRegistry();

    // Wellington and Svalbard, at the map's southern and northern edges.
    places.register(
      new EarthStartPlace(Khmer, -41.3, 174.8),
      new EarthStartPlace(Khmer2, 78.2, 15.6)
    );

    earthMaps.forEach((map) =>
      [Khmer, Khmer2].forEach((CivilizationType) => {
        const start = startTileOn(map, CivilizationType, places);

        expect(start, `${map.width} x ${map.height}`).not.null;
        expect(start!.y).within(1, map.height - 2);
        expect(
          playedSquares(map)[start!.y * map.width + start!.x]!.letter
        ).not.oneOf(['O', 'I']);
      })
    );
  });

  it('prefers Grassland, Plains or a river over nearer, poorer land', (): void => {
    // Quito and La Paz land on Mountains or Jungle in the Andes on most of the maps; Lhasa on Mountains or Desert.
    const places = new EarthStartPlaceRegistry();

    places.register(
      new EarthStartPlace(Khmer, -0.2, -78.5),
      new EarthStartPlace(Khmer2, 29.6, 91.1)
    );

    earthMaps.forEach((map) =>
      [Khmer, Khmer2].forEach((CivilizationType) => {
        const start = startTileOn(map, CivilizationType, places)!,
          square = playedSquares(map)[start.y * map.width + start.x]!;

        expect(
          ['G', 'P'].includes(square.letter) || square.river,
          `${CivilizationType.name} on ${map.width} x ${map.height}`
        ).true;
      })
    );

    // On the 50 x 80 map, Quito lands on Mountains, and its start is the Grassland 2 steps away.
    const [, normal] = earthMaps,
      quito = locateOnMap(normal, -0.2, -78.5);

    expect(
      playedSquares(normal)[quito.y * normal.width + quito.x]!.letter
    ).equal('M');
    expect(startTileOn(normal, Khmer, places)).eql({ x: 12, y: 48 });
  });

  it('keeps crowded starts well spaced, and on their own land where there is room', (): void => {
    const topology = (map: EarthMap) =>
        createTopology('staggered-iso', map.width, map.height),
      places = new EarthStartPlaceRegistry(),
      lisbon = [38.7, -9.1] as const;

    // Lisbon and Porto by the start tiles round the Mediterranean, and Nuuk twice.
    places.register(
      new EarthStartPlace(Khmer, ...lisbon),
      new EarthStartPlace(Khmer2, 41.15, -8.6),
      new EarthStartPlace(Khmer3, 64.2, -51.7),
      new EarthStartPlace(Khmer4, 64.2, -51.7)
    );

    earthMaps.forEach((map) => {
      const grid = topology(map),
        name = `${map.width} x ${map.height}`,
        steps = (a: Coordinates, b: Coordinates) =>
          grid.steps(a.x, a.y, b.x, b.y),
        starts = [Khmer, Khmer2, Khmer3, Khmer4].map(
          (CivilizationType) => startTileOn(map, CivilizationType, places)!
        );

      // Both Nuuk starts in Greenland (with its ice).
      const greenland = landmass(
        map,
        nearest(map, [64.2, -51.7], (at) => isLand(map, at))!
      );

      starts
        .slice(2)
        .forEach(
          (start) => expect(greenland.has(`${start.x},${start.y}`), name).true
        );
      // Every start by place at least 3 steps from every other start.
      starts.forEach((start, index) =>
        [
          ...map.startTiles.map(([, coordinates]) => coordinates),
          ...starts.filter((_, other) => other !== index),
        ].forEach((other) => expect(steps(start, other), name).least(3))
      );
    });
  });

  it('places three civilizations at Nuuk, and three at Reykjavik, as it always has', (): void => {
    // Pinned: home land joined through the ice, and 4 or 3 steps across the sea before 2 or 1 at home.
    const expected: { [place: string]: [number, number][][] } = {
      Nuuk: [
        [
          [20, 18],
          [18, 14],
          [22, 14],
        ],
        [
          [17, 20],
          [20, 18],
          [18, 23],
        ],
        [
          [24, 21],
          [26, 26],
          [23, 15],
        ],
      ],
      Reykjavik: [
        [
          [22, 17],
          [19, 13],
          [18, 18],
        ],
        [
          [22, 20],
          [18, 21],
          [20, 17],
        ],
        [
          [31, 18],
          [34, 19],
          [27, 20],
        ],
      ],
    };

    (
      [
        ['Nuuk', 64.2, -51.7],
        ['Reykjavik', 64.1, -21.9],
      ] as [string, number, number][]
    ).forEach(([name, latitude, longitude]) => {
      const civilizations = [0, 1, 2].map(() => class extends Civilization {}),
        places = new EarthStartPlaceRegistry();

      places.register(
        ...civilizations.map(
          (CivilizationType) =>
            new EarthStartPlace(CivilizationType, latitude, longitude)
        )
      );

      expect(
        earthMaps.map((map) =>
          civilizations.map((CivilizationType) => {
            const { x, y } = startTileOn(map, CivilizationType, places)!;

            return [x, y];
          })
        ),
        name
      ).eql(expected[name]);
    });
  });

  it('ignores an override off the map or on another start', (): void => {
    const [[, rome]] = map.startTiles,
      plain = new EarthStartPlaceRegistry(),
      places = new EarthStartPlaceRegistry();

    plain.register(
      new EarthStartPlace(Khmer, 13.4, 103.9),
      new EarthStartPlace(Khmer2, 13.4, 103.9),
      new EarthStartPlace(Khmer3, 13.4, 103.9)
    );
    places.register(
      new EarthStartPlace(Khmer, 13.4, 103.9, {
        'staggered-iso/earth/50x80': { x: 50, y: 2 },
      }),
      new EarthStartPlace(Khmer2, 13.4, 103.9, {
        'staggered-iso/earth/50x80': rome,
      }),
      new EarthStartPlace(Khmer3, 13.4, 103.9, {
        'staggered-iso/earth/50x80': { x: -1, y: 2.5 },
      })
    );

    expect(startTileOn(map, Khmer, places)).eql(startTileOn(map, Khmer, plain));
    expect(startTileOn(map, Khmer2, places)).eql(
      startTileOn(map, Khmer2, plain)
    );
    expect(startTileOn(map, Khmer3, places)).eql(
      startTileOn(map, Khmer3, plain)
    );
  });

  it("puts an override before an earlier place's search", (): void => {
    const alone = new EarthStartPlaceRegistry(),
      places = new EarthStartPlaceRegistry();

    alone.register(new EarthStartPlace(Khmer, 13.4, 103.9));

    const first = startTileOn(map, Khmer, alone)!;

    places.register(
      new EarthStartPlace(Khmer, 13.4, 103.9),
      new EarthStartPlace(Khmer2, 0, 0, {
        'staggered-iso/earth/50x80': first,
      })
    );

    expect(startTileOn(map, Khmer2, places)).eql(first);
    expect(startTileOn(map, Khmer, places)).not.eql(first);
  });

  it("keeps a tribe's own start, and takes an override", (): void => {
    const places = new EarthStartPlaceRegistry(),
      [[Roman, rome]] = map.startTiles;

    places.register(
      new EarthStartPlace(Roman, -33.9, 151.2),
      new EarthStartPlace(Khmer, 13.4, 103.9, {
        'staggered-iso/earth/50x80': { x: 1, y: 2 },
      })
    );

    expect(startTileOn(map, Roman, places)).eql(rome);
    expect(startTileOn(map, Khmer, places)).eql({ x: 1, y: 2 });
  });
});
