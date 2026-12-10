"""
Writes `Maps/Locations.ts`: where a real place (a latitude and longitude) is on each size of Civilization II's Earth,
for the `EarthLocation` rule (`Rules/EarthLocation`, @civ-clone/core-world-generator).

Each map is drawn by hand, so each has its own warp (a thin-plate spline) from (longitude, latitude) to the map: first
an affine fit through the map's own start positions and their tribes' capitals, then refined by matching the map's
land with the real land (`register.py`).

It needs the real land as civ1-earth-generator's `tools/earth-maps/land.py` writes it (`land.bin`, from Natural Earth's
land), at `LAND_BIN` or beside this script, and prints how far each start position is from where its capital projects.

    LAND_BIN=/path/to/land.bin python3 tools/locate/locate.py
    npm run build
"""
import math, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, HERE)
from register import Map, Warp, fit, lstsq_affine, typescript_projection

GRID = open(os.environ.get('LAND_BIN', os.path.join(HERE, 'land.bin')), 'rb').read()


def is_land(lat, lon):
    j = int((90 - lat) * 10)
    if not 0 <= j < 1800:
        return lat < -60
    return GRID[j * 3600 + int(((lon + 180) % 360) * 10) % 3600] == 1


# Each tribe's capital, or the heart of its lands where the map's start is.
CAPITALS = {
    'Roman': (41.9, 12.5), 'Babylonian': (32.5, 44.4), 'German': (52.5, 13.4), 'Egyptian': (25.7, 32.6),  # Thebes
    'American': (38.9, -77.0), 'Greek': (38.0, 23.7), 'Indian': (28.6, 77.2), 'Russian': (55.8, 37.6),
    'Zulu': (-28.3, 31.4),  # Ulundi
    'French': (48.9, 2.4), 'Aztec': (19.4, -99.1), 'Chinese': (39.9, 116.4), 'English': (51.5, -0.1),
    'Mongol': (47.2, 102.8),  # Karakorum
    'Celtic': (52.5, -7.9),  # Cashel
    'Japanese': (35.0, 135.8), 'Viking': (63.4, 10.4),  # Trondheim
    'Spanish': (40.4, -3.7), 'Persian': (29.9, 52.9),  # Persepolis
    'Carthaginian': (36.85, 10.3), 'Sioux': (45.6, -107.4),  # Little Bighorn
}
SIZES = [(40, 50), (50, 80), (75, 120)]


def load(W, H):
    text = open(os.path.join(ROOT, 'Maps', f'Earth{W}x{H}.ts')).read()
    rows = re.search(r'terrain: `\n?([^`]*)`', text).group(1).split()
    starts = {name: (int(x), int(y)) for name, x, y in
              re.findall(r'/\* (\w+) \*/, \{ x: (\d+), y: (\d+) \}', text)}
    return Map('iso', [[c.upper() != 'O' for c in row] for row in rows]), starts


def residuals(m, warp, starts):
    out = []
    for name, (x, y) in starts.items():
        X, Y = warp(*CAPITALS[name])
        cx, cy = m.centre(x, y)
        out.append((math.hypot((X - cx + m.W / 2) % m.W - m.W / 2, Y - cy), name))
    return sorted(out, reverse=True)


def start(m, starts):
    """The affine warp through the starts and their capitals, with the seam where it fits best."""
    best = None
    for seam in range(-180, 180, 5):
        plain = Warp(seam, 'linear', aff=[1, 0, 0, 0, 1, 0])
        src = [plain.feature(*CAPITALS[name]) for name in starts]
        dst = [m.centre(*starts[name]) for name in starts]
        warp = Warp(seam, 'linear', aff=lstsq_affine(src, dst))
        cost = sum(r * r for r, _ in residuals(m, warp, starts))
        if best is None or cost < best[0]:
            best = (cost, warp)
    return best[1]


def main():
    warps = {}
    for W, H in SIZES:
        m, starts = load(W, H)
        print(f"Civilization II's Earth, {W} x {H}:")
        first = start(m, starts)
        warp = fit(m, first, is_land, W / 50, passes=((12, 6, 5, 60), (8, 4, 3, 20), (7, 3, 1.5, 5)))
        for label, w in (('affine', first), ('fitted', warp)):
            r = residuals(m, w, starts)
            print(f'  {label}: starts from their capitals, mean {sum(v for v, _ in r) / len(r):.2f}, furthest',
                  ', '.join(f'{n} {v:.2f}' for v, n in r[:3]), '(squares)')
        warps[f'{W}x{H}'] = warp
    lines = [
        '// Written by `tools/locate/locate.py`: where a latitude and longitude is on each size of the Earth. Each is a warp',
        "//  (a thin-plate spline) from the longitude, from `seam` eastwards, and the latitude to a position on the map, a",
        "//  square wide and rows half a square apart (`lib/projection`).",
        "import Projection from '../lib/projection';",
        '',
        'export const locations: { [size: string]: Projection } = {',
        *[f"  '{size}': {typescript_projection(warp, '  ')}," for size, warp in warps.items()],
        '};',
        '',
        'export default locations;',
        '',
    ]
    open(os.path.join(ROOT, 'Maps', 'Locations.ts'), 'w').write('\n'.join(lines))


if __name__ == '__main__':
    main()
