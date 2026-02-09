// Core exports
export { QuadTreeNode, createQuadTree } from './QuadTree';
export { TileCalculator, createTileCalculator } from './TileCalculator';
export type { TileCalculatorOptions } from './TileCalculator';
export {
  straightPlacement,
  herringbonePlacement,
  brickPlacement,
  diagonalPlacement,
  randomPlacement,
  getPatternPlacement,
  calculatePatternGridSize
} from './patterns';
export {
  splitTile,
  splitTileInTwo,
  splitTileInFour,
  splitTileDiagonal,
  applyTileSplit,
  canSplitTile,
  mergeTiles
} from './TileSplitter';
export type { SplitDirection, SplitCount } from './TileSplitter';
