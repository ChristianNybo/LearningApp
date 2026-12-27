import { useMemo } from 'react';
import { openGhosts } from '../blocks/guides';
import { turnOf, typeOf } from '../blocks/placed';
import { useGameStore } from '../state/gameStore';
import { fromKey } from '../state/grid';
import { linksOf } from '../blocks/links';
import { useWorld } from '../state/world';
import { BlockInstances, type Cell, type Kind } from './Blocks';

/** How clearly a missing block shows: the chosen kind, others that can be placed now, and later layers. */
const CHOSEN = 0.65;
const OPEN = 0.4;
const LATER = 0.22;
const IN_TOWN = 0.3;

/** The missing blocks of a model, as see-through copies. */
export function Ghosts() {
  const { ghosts, blocks } = useWorld();
  const isTown = useGameStore((state) => state.isTown);
  const selected = useGameStore((state) => state.selectedBlock);
  const groups = useMemo(() => {
    const open = openGhosts(ghosts);
    // Fences are shown joined up, as they will be.
    const finished = { ...ghosts, ...blocks };
    const found = new Map<string, { kind: Kind; opacity: number; cells: Cell[] }>();
    for (const [key, block] of Object.entries(ghosts)) {
      const type = typeOf(block);
      const opacity = isTown ? IN_TOWN : !open[key] ? LATER : type === selected ? CHOSEN : OPEN;
      const links = linksOf(finished, type, fromKey(key));
      const name = `${type}/${links}/${opacity}`;
      if (!found.has(name)) found.set(name, { kind: { type, isFlat: false, links }, opacity, cells: [] });
      found.get(name)!.cells.push({ ...fromKey(key), turn: turnOf(block) });
    }
    return [...found];
  }, [blocks, ghosts, isTown, selected]);
  return groups.map(([name, group]) => <BlockInstances key={name} {...group} />);
}
