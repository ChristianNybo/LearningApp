import { traitsOf } from '../blocks/catalog';
import { placed, turnOf, typeOf } from '../blocks/placed';
import { cellsOf, occupantOf } from '../blocks/space';
import type { BlockMap, BlockType, Coordinates, Turn } from '../types';
import { fromKey, isInBounds, isSamePlate, MAX_HEIGHT, toKey } from './grid';

const STEP_MS = 1100;
/** Heavy, tall and short-legged animals take their time. */
const SLOW_STEPS: Partial<Record<BlockType, number>> = { elephant: 1500, giraffe: 1400, bear: 1400, crocodile: 1600, penguin: 1700, stegosaurus: 1500, longneck: 1600 };
const TURN_MS = 800;
const FALL_MS = 250;
/** Time to stand still after being placed, turned or greeted, so the child can keep up. */
const PAUSE_MS = 4000;
/** How far animals stay away from the child, in blocks. */
const PERSONAL_SPACE = 0.8;

interface Position {
  at: Coordinates;
  turn: Turn;
}

/** An animal that is out for a walk. Its home is the cell it has in the game state, which catches up in `settled`. */
export interface Wanderer extends Position {
  home: string;
  type: BlockType;
  /** What it is moving away from. It already counts as standing in the new place. */
  from: Position;
  start: number;
  duration: number;
  restUntil: number;
  stepsLeft: number;
}

/** What an animal looks like at a moment. */
export interface Pose extends Coordinates {
  /** In quarter turns. */
  turn: number;
  /** From 0 to 1 through a step, or from 1 to 0 when it backs out. Null when it stands still. */
  stride: number | null;
  /** True when it only turns on the spot. */
  isTurning: boolean;
}

/** The way an animal looks. It faces +z before it is turned. */
export const FORWARD: Record<Turn, readonly [dx: number, dz: number]> = { 0: [0, 1], 1: [1, 0], 2: [0, -1], 3: [-1, 0] };

const isAnimal = (type: BlockType) => traitsOf(type).isAnimal === true;

/** Whether an animal can walk on top of a block. Fences, stairs and plants do not count. */
export function isFloor(type: BlockType) {
  const { model, shape, isPlant, isPassable } = traitsOf(type);
  return !model && !shape && !isPlant && !isPassable;
}

/** Steps to a place near by, nearest first. Enough to get the longest animal off an edge. */
const NEARBY = [-2, -1, 0, 1, 2]
  .flatMap((dx) => [-2, -1, 0, 1, 2].map((dz) => ({ dx, dz })))
  .sort((a, b) => Math.hypot(a.dx, a.dz) - Math.hypot(b.dx, b.dz));

export function createHerd(random: () => number = Math.random) {
  const animals = new Map<string, Wanderer>();
  /** Everything that never moves by itself. */
  let scenery: BlockMap = {};
  /** Which animal fills a cell, by its home. */
  const filled = new Map<string, string>();
  /** Where animals can walk. Heights do not matter here. */
  let isInside: (cell: Coordinates) => boolean = isInBounds;
  let context = '';
  /** Changes whenever an animal is somewhere else. */
  let version = 0;
  let known = new WeakMap<BlockMap, { version: number; blocks: BlockMap; homes: Map<string, string> }>();

  const between = (from: number, to: number) => from + random() * (to - from);

  const fill = ({ home, type, turn, at }: Wanderer) => {
    for (const cell of cellsOf(type, turn, at)) filled.set(toKey(cell), home);
  };
  const clear = ({ type, turn, at }: Wanderer) => {
    for (const cell of cellsOf(type, turn, at)) filled.delete(toKey(cell));
  };

  function move(animal: Wanderer, to: Position, now: number, duration: number) {
    clear(animal);
    animal.from = { at: animal.at, turn: animal.turn };
    Object.assign(animal, to, { start: now, duration });
    fill(animal);
    version++;
  }

  const isClear = (cell: Coordinates, { home }: Wanderer) => {
    const key = toKey(cell);
    return cell.y >= 0 && cell.y < MAX_HEIGHT && scenery[key] === undefined && (filled.get(key) ?? home) === home;
  };
  /** An animal that is partly outside already can still walk in. */
  const isFree = (cell: Coordinates, animal: Wanderer) =>
    isClear(cell, animal) && (isInside(cell) || filled.get(toKey(cell)) === animal.home);

  /** Whether an animal can walk to a place without leaving its level or stepping on anyone. */
  function canStand(animal: Wanderer, { at, turn }: Position, child: Coordinates | null) {
    return cellsOf(animal.type, turn, at).every((cell) => {
      if (!isFree(cell, animal)) return false;
      if (child) {
        const distance = (from: number, to: number) => Math.max(from - to, 0, to - from - 1);
        if (Math.hypot(distance(cell.x, child.x), distance(cell.z, child.z)) < PERSONAL_SPACE) return false;
      }
      if (cell.y !== at.y || cell.y === 0) return true;
      const below = scenery[toKey({ ...cell, y: cell.y - 1 })];
      return below !== undefined && isFloor(typeOf(below));
    });
  }

  /** Turning needs room for the whole swing, or long animals would sweep through a fence. */
  function canTurn(animal: Wanderer, turn: Turn, child: Coordinates | null) {
    const cells = [animal.turn, turn].flatMap((way) => cellsOf(animal.type, way, animal.at));
    const [xs, zs] = [cells.map(({ x }) => x), cells.map(({ z }) => z)];
    for (let x = Math.min(...xs); x <= Math.max(...xs); x++) {
      for (let z = Math.min(...zs); z <= Math.max(...zs); z++) {
        for (const { y } of cells) if (!isFree({ x, y, z }, animal)) return false;
      }
    }
    return canStand(animal, { at: animal.at, turn }, child);
  }

  function decide(animal: Wanderer, now: number, child: Coordinates | null) {
    const { at, turn } = animal;
    const [dx, dz] = FORWARD[turn];
    const ahead = (steps: number): Position => ({ at: { x: at.x + dx * steps, y: at.y, z: at.z + dz * steps }, turn });
    const walk = (steps: number) => move(animal, ahead(steps), now, SLOW_STEPS[animal.type] ?? STEP_MS);

    if (animal.stepsLeft > 0) {
      animal.stepsLeft--;
      if (canStand(animal, ahead(1), child)) return walk(1);
      animal.stepsLeft = 0;
    } else {
      const turns = ([1, 3] as const)
        .map((more) => ((turn + more) % 4) as Turn)
        .filter((way) => canTurn(animal, way, child));
      const isWayClear = canStand(animal, ahead(1), child);
      if (isWayClear && (turns.length === 0 || random() < 0.6)) {
        animal.stepsLeft = Math.floor(between(0, 4));
        return walk(1);
      }
      if (turns.length > 0) {
        animal.stepsLeft = Math.floor(between(1, 4));
        return move(animal, { at, turn: turns[Math.floor(random() * turns.length)]! }, now, TURN_MS);
      }
      // Too narrow to turn, so back out.
      if (canStand(animal, ahead(-1), child)) walk(-1);
    }
    animal.restUntil = now + animal.duration + between(1000, 5000);
  }

  /** The nearest place to save an animal, where it is whole on one plate. */
  function savedPlace(animal: Wanderer, taken: Set<string>): Coordinates {
    const { type, turn, at } = animal;
    const isGood = (place: Coordinates) => {
      const cells = cellsOf(type, turn, place);
      return cells.every((cell) => isSamePlate(cell, cells[0]!) && !taken.has(toKey(cell))) && canStand(animal, { at: place, turn }, null);
    };
    // Standing on one plate is always fine, also in a place it could not walk to.
    const own = cellsOf(type, turn, at);
    if (own.every((cell) => isSamePlate(cell, own[0]!) && !taken.has(toKey(cell)))) return at;
    const near = NEARBY.map(({ dx, dz }) => ({ x: at.x + dx, y: at.y, z: at.z + dz })).find(isGood);
    return near ?? at;
  }

  function goHome() {
    filled.clear();
    for (const animal of animals.values()) {
      animal.at = fromKey(animal.home);
      animal.duration = 0;
      animal.stepsLeft = 0;
      fill(animal);
    }
  }

  /** Every block where it is right now, with the home of each animal by the cell it is in. */
  function living(blocks: BlockMap) {
    let result = known.get(blocks);
    if (!result || result.version !== version) {
      result = { version, blocks: { ...blocks }, homes: new Map() };
      const out = Object.keys(blocks).filter((key) => animals.get(key)?.type === typeOf(blocks[key]!));
      for (const key of out) delete result.blocks[key];
      for (const key of out) {
        const { type, at, turn } = animals.get(key)!;
        result.blocks[toKey(at)] = placed(type, turn);
        result.homes.set(toKey(at), key);
      }
      known.set(blocks, result);
    }
    return result;
  }

  return {
    living,

    /**
     * The blocks with every animal saved where it is now, and the old homes with their new ones.
     * Null if nothing has moved.
     */
    settled(blocks: BlockMap): { blocks: BlockMap; homes: Map<string, string> } | null {
      const out = Object.keys(blocks).filter((key) => animals.get(key)?.type === typeOf(blocks[key]!));
      const homes = new Map<string, string>();
      const next = { ...blocks };
      const taken = new Set<string>();
      let hasChanged = false;
      for (const key of out) delete next[key];
      for (const key of out) {
        const animal = animals.get(key)!;
        const place = savedPlace(animal, taken);
        for (const cell of cellsOf(animal.type, animal.turn, place)) taken.add(toKey(cell));
        const block = placed(animal.type, animal.turn);
        next[toKey(place)] = block;
        homes.set(key, toKey(place));
        hasChanged ||= key !== toKey(place) || block !== blocks[key];
      }
      return hasChanged ? { blocks: next, homes } : null;
    },

    /** Gives animals new homes without moving them. */
    rehome(homes: Map<string, string>) {
      const all = [...animals.values()];
      animals.clear();
      for (const animal of all) {
        animal.home = homes.get(animal.home) ?? animal.home;
        animals.set(animal.home, animal);
      }
      filled.clear();
      all.forEach(fill);
      version++;
    },

    /** Takes in what has been built since last time. Animals start at home in a new context, such as another build. */
    sync(blocks: BlockMap, newContext: string, now: number, inside: (cell: Coordinates) => boolean = isInBounds) {
      isInside = inside;
      if (newContext !== context) animals.clear();
      context = newContext;
      scenery = {};
      const homes = new Set<string>();
      for (const [key, block] of Object.entries(blocks)) {
        const type = typeOf(block);
        if (!isAnimal(type)) {
          scenery[key] = block;
          continue;
        }
        homes.add(key);
        if (animals.get(key)?.type === type) continue;
        const position = { at: fromKey(key), turn: turnOf(block) };
        const restUntil = now + between(PAUSE_MS / 2, PAUSE_MS * 1.5);
        animals.set(key, { home: key, type, ...position, from: position, start: now, duration: 0, restUntil, stepsLeft: 0 });
      }
      for (const key of [...animals.keys()]) if (!homes.has(key)) animals.delete(key);

      filled.clear();
      let isCrowded = false;
      for (const animal of animals.values()) {
        isCrowded ||= cellsOf(animal.type, animal.turn, animal.at).some((cell) => !isClear(cell, animal));
        fill(animal);
      }
      if (isCrowded) goHome();
      version++;

      // The floor under an animal may be gone.
      for (const animal of animals.values()) {
        let { at } = animal;
        const hasRoom = (y: number) => cellsOf(animal.type, animal.turn, { ...at, y }).every((cell) => isClear(cell, animal));
        if (toKey(at) === animal.home) continue;
        while (hasRoom(at.y - 1)) at = { ...at, y: at.y - 1 };
        if (at !== animal.at) move(animal, { at, turn: animal.turn }, now, FALL_MS);
      }
    },

    /** Lets every animal that has rested enough do something new. */
    tick(now: number, child: Coordinates | null) {
      for (const animal of animals.values()) {
        if (now >= animal.start + animal.duration && now >= animal.restUntil) decide(animal, now, child);
      }
    },

    /** Makes an animal stand still for a moment. */
    pause(home: string, now: number) {
      const animal = animals.get(home);
      if (!animal) return;
      animal.stepsLeft = 0;
      animal.restUntil = Math.max(animal.restUntil, now + PAUSE_MS);
    },

    poseOf(home: string, now: number): Pose | null {
      const animal = animals.get(home);
      if (!animal) return null;
      const { at, turn, from, start, duration } = animal;
      const t = duration === 0 ? 1 : Math.min(1, Math.max(0, (now - start) / duration));
      const mix = (a: number, b: number) => a + (b - a) * t;
      // The short way round.
      const change = ((turn - from.turn + 6) % 4) - 2;
      const [dx, dz] = FORWARD[turn];
      const isBackwards = (at.x - from.at.x) * dx + (at.z - from.at.z) * dz < 0;
      return {
        x: mix(from.at.x, at.x),
        y: mix(from.at.y, at.y),
        z: mix(from.at.z, at.z),
        turn: from.turn + change * t,
        stride: t < 1 && duration !== FALL_MS ? (isBackwards ? 1 - t : t) : null,
        isTurning: turn !== from.turn,
      };
    },

    /** Animals on the move, which are not quite in the cell they count as standing in. */
    moving: (now: number) => [...animals.values()].filter(({ start, duration }) => now < start + duration),

    /**
     * Adds a block where nothing stands right now. If that is the home of an animal that is out, the animal
     * gets a new home where it is, and so on for whoever had their home there.
     */
    build(blocks: BlockMap, key: string, block: BlockMap[string]): BlockMap {
      const leaving = new Map<string, string>();
      const cells = cellsOf(typeOf(block), turnOf(block), fromKey(key));
      for (let i = 0; i < cells.length; i++) {
        const home = occupantOf(blocks, cells[i]!)?.key;
        const animal = home === undefined ? undefined : animals.get(home);
        if (!animal || leaving.has(animal.home)) continue;
        leaving.set(animal.home, toKey(animal.at));
        cells.push(...cellsOf(animal.type, animal.turn, animal.at));
      }
      const next = { ...blocks };
      const moved = [...leaving].map(([home, to]) => ({ animal: animals.get(home)!, to }));
      for (const { animal } of moved) {
        delete next[animal.home];
        animals.delete(animal.home);
      }
      for (const { animal, to } of moved) {
        next[to] = placed(animal.type, animal.turn);
        animal.home = to;
        animals.set(to, animal);
      }
      next[key] = block;
      return next;
    },

    /** The home of an animal has moved, but the animal is still where it was. */
    rename(from: string, to: string) {
      const animal = animals.get(from);
      if (!animal || from === to) return;
      animals.delete(from);
      animal.home = to;
      animals.set(to, animal);
    },

    /** Forgets where an animal is, so that it starts again from its home. */
    forget(home: string) {
      animals.delete(home);
      version++;
    },

    reset() {
      animals.clear();
      filled.clear();
      scenery = {};
      isInside = isInBounds;
      context = '';
      known = new WeakMap();
      version++;
    },
  };
}

/** The animals in the world that is shown. */
export const herd = createHerd();
