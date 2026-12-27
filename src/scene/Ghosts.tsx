import { useMemo } from 'react';
import { openGhosts } from '../blocks/guides';
import { turnOf, typeOf } from '../blocks/placed';
import { useGameStore } from '../state/gameStore';
import { fromKey } from '../state/grid';
import { useWorld } from '../state/world';
import { BlockInstances, type Cell, type Kind } from './Blocks';

/** How clearly a missing block shows: the chosen kind, others that can be placed now, and later layers. */
const CHOSEN = 0.65;
const OPEN = 0.4;
const LATER = 0.16;
const IN_TOWN = 0.3;

/** The missing blocks of a model, as see-through copies. */
export function Ghosts() {
  const { ghosts } = useWorld();
  const isTown = useGameStore((state) => state.isTown);
  const selected = useGameStore((state) => state.selectedBlock);
  const groups = useMemo(() => {
    const open = openGhosts(ghosts);
    const found = new Map<string, { kind: Kind; opacity: number; cells: Cell[] }>();
    for (const [key, block] of Object.entries(ghosts)) {
      const type = typeOf(block);
      const opacity = isTown ? IN_TOWN : !open[key] ? LATER : type === selected ? CHOSEN : OPEN;
      const name = `${type}/${opacity}`;
      if (!found.has(name)) found.set(name, { kind: { type, isFlat: false, links: 0 }, opacity, cells: [] });
      found.get(name)!.cells.push({ ...fromKey(key), turn: turnOf(block) });
    }
    return [...found];
  }, [ghosts, isTown, selected]);
  return groups.map(([name, group]) => <BlockInstances key={name} {...group} />);
}
