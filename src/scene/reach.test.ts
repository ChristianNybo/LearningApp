import { Vector3 } from 'three';
import { expect, test } from 'vitest';
import { GUIDE_IDS, GUIDES, openGhosts } from '../blocks/guides';
import { fromKey, toKey } from '../state/grid';
import type { BlockMap } from '../types';
import { pickVoxel } from './pickVoxel';

/** Where Home looks at a model from on an upright phone. */
const [AZIMUTH, POLAR, DISTANCE] = [0.2, 0.75, 26];
const SPOTS = [0.1, 0.3, 0.5, 0.7, 0.9];

test.each(GUIDE_IDS)('every block of %s can be tapped without turning the view', (id) => {
  const origin = new Vector3().setFromSphericalCoords(DISTANCE, POLAR, AZIMUTH).add(new Vector3(8.5, 1, 8.5));
  const hidden: string[] = [];
  const built: BlockMap = {};
  let missing = { ...GUIDES[id] };
  while (Object.keys(missing).length > 0) {
    const open = openGhosts(missing);
    const cells = Object.fromEntries(Object.keys(open).map((key) => [key, 'wood' as const]));
    // The hardest case: everything else in the layer is already there, or none of it is.
    for (const key of Object.keys(open)) {
      const { x, y, z } = fromKey(key);
      const finds = (others: BlockMap) =>
        SPOTS.some((a) =>
          SPOTS.some((b) =>
            [[x + a, y + 0.99, z + b], [x + a, y + b, z + 0.99], [x + 0.99, y + b, z + a]].some(([px, py, pz]) => {
              const direction = new Vector3(px, py, pz).sub(origin).normalize();
              const block = pickVoxel(origin, direction, { ...others, ...built })?.block;
              return block && toKey(block) === key;
            }),
          ),
        );
      if (!finds(cells) || !finds({ ...open, [key]: 'wood' })) hidden.push(key);
    }
    Object.assign(built, open);
    missing = Object.fromEntries(Object.entries(missing).filter(([key]) => !open[key]));
  }
  expect(hidden).toEqual([]);
});
