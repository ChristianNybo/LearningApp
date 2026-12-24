export type BlockType = 'grass' | 'wood' | 'brick' | 'glass' | 'roof' | 'door';
export type InteractionMode = 'build' | 'break';

/** Integer grid cell. The block fills the unit cube from (x, y, z) to (x+1, y+1, z+1). */
export interface Coordinates {
  x: number;
  y: number;
  z: number;
}

/** Placed blocks keyed by "x,y,z". */
export type BlockMap = Record<string, BlockType>;
