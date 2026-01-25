import { v4 as uuidv4 } from 'uuid';
import type { Tile, TileType } from '@/types';

/**
 * 타일 나누기 시스템 (Ch 7 기능 20)
 *
 * 기능:
 * - 2등분 (가로/세로)
 * - 4등분
 * - 대각선 분할
 *
 * 분할된 타일은 MODIFIED 상태로 처리
 */

export type SplitDirection = 'horizontal' | 'vertical' | 'diagonal';
export type SplitCount = 2 | 4;

interface SplitResult {
  originalTile: Tile;
  newTiles: Tile[];
}

/**
 * 타일 2등분
 */
export function splitTileInTwo(
  tile: Tile,
  direction: 'horizontal' | 'vertical'
): SplitResult {
  const newTiles: Tile[] = [];

  if (direction === 'horizontal') {
    // 가로로 2등분 (위/아래)
    const halfHeight = tile.height / 2;

    // 상단 타일
    newTiles.push({
      ...tile,
      id: uuidv4(),
      height: halfHeight,
      type: 'LARGE' as TileType,
      state: 'MODIFIED'
    });

    // 하단 타일
    newTiles.push({
      ...tile,
      id: uuidv4(),
      y: tile.y + halfHeight,
      height: halfHeight,
      type: 'LARGE' as TileType,
      state: 'MODIFIED'
    });
  } else {
    // 세로로 2등분 (좌/우)
    const halfWidth = tile.width / 2;

    // 좌측 타일
    newTiles.push({
      ...tile,
      id: uuidv4(),
      width: halfWidth,
      type: 'LARGE' as TileType,
      state: 'MODIFIED'
    });

    // 우측 타일
    newTiles.push({
      ...tile,
      id: uuidv4(),
      x: tile.x + halfWidth,
      width: halfWidth,
      type: 'LARGE' as TileType,
      state: 'MODIFIED'
    });
  }

  return {
    originalTile: tile,
    newTiles
  };
}

/**
 * 타일 4등분
 */
export function splitTileInFour(tile: Tile): SplitResult {
  const halfWidth = tile.width / 2;
  const halfHeight = tile.height / 2;
  const newTiles: Tile[] = [];

  // 좌상
  newTiles.push({
    ...tile,
    id: uuidv4(),
    width: halfWidth,
    height: halfHeight,
    type: 'SMALL' as TileType,
    state: 'MODIFIED'
  });

  // 우상
  newTiles.push({
    ...tile,
    id: uuidv4(),
    x: tile.x + halfWidth,
    width: halfWidth,
    height: halfHeight,
    type: 'SMALL' as TileType,
    state: 'MODIFIED'
  });

  // 좌하
  newTiles.push({
    ...tile,
    id: uuidv4(),
    y: tile.y + halfHeight,
    width: halfWidth,
    height: halfHeight,
    type: 'SMALL' as TileType,
    state: 'MODIFIED'
  });

  // 우하
  newTiles.push({
    ...tile,
    id: uuidv4(),
    x: tile.x + halfWidth,
    y: tile.y + halfHeight,
    width: halfWidth,
    height: halfHeight,
    type: 'SMALL' as TileType,
    state: 'MODIFIED'
  });

  return {
    originalTile: tile,
    newTiles
  };
}

/**
 * 대각선 분할 (삼각형 2개)
 * 주의: 3D 렌더링에서 별도 지오메트리 필요
 */
export function splitTileDiagonal(
  tile: Tile,
  direction: 'topLeftToBottomRight' | 'topRightToBottomLeft'
): SplitResult {
  const newTiles: Tile[] = [];

  // 대각선 분할은 실제로는 같은 크기의 삼각형 2개
  // 여기서는 메타데이터만 생성하고, 렌더링은 별도 처리 필요

  newTiles.push({
    ...tile,
    id: uuidv4(),
    type: 'LARGE' as TileType,
    state: 'MODIFIED',
    // 추가 메타데이터
    // @ts-ignore - 확장 속성
    splitType: 'diagonal',
    diagonalPart: direction === 'topLeftToBottomRight' ? 'top' : 'left'
  });

  newTiles.push({
    ...tile,
    id: uuidv4(),
    type: 'LARGE' as TileType,
    state: 'MODIFIED',
    // @ts-ignore - 확장 속성
    splitType: 'diagonal',
    diagonalPart: direction === 'topLeftToBottomRight' ? 'bottom' : 'right'
  });

  return {
    originalTile: tile,
    newTiles
  };
}

/**
 * 통합 분할 함수
 */
export function splitTile(
  tile: Tile,
  count: SplitCount,
  direction?: SplitDirection
): SplitResult {
  if (count === 2) {
    if (direction === 'diagonal') {
      return splitTileDiagonal(tile, 'topLeftToBottomRight');
    }
    return splitTileInTwo(tile, direction === 'horizontal' ? 'horizontal' : 'vertical');
  }

  return splitTileInFour(tile);
}

/**
 * 타일 배열에서 분할 적용
 */
export function applyTileSplit(
  tiles: Tile[],
  tileId: string,
  count: SplitCount,
  direction?: SplitDirection
): Tile[] {
  const tileIndex = tiles.findIndex(t => t.id === tileId);
  if (tileIndex === -1) return tiles;

  const tile = tiles[tileIndex];
  const result = splitTile(tile, count, direction);

  // 원본 타일 제거하고 새 타일들 삽입
  const newTiles = [...tiles];
  newTiles.splice(tileIndex, 1, ...result.newTiles);

  return newTiles;
}

/**
 * 분할 가능 여부 확인
 * 최소 크기 제한: 50mm x 50mm
 */
export function canSplitTile(
  tile: Tile,
  count: SplitCount
): { canSplit: boolean; reason?: string } {
  const MIN_SIZE = 50; // mm

  if (count === 2) {
    const smallerDimension = Math.min(tile.width, tile.height);
    if (smallerDimension / 2 < MIN_SIZE) {
      return {
        canSplit: false,
        reason: `분할 후 크기가 ${MIN_SIZE}mm 미만이 됩니다.`
      };
    }
  } else if (count === 4) {
    if (tile.width / 2 < MIN_SIZE || tile.height / 2 < MIN_SIZE) {
      return {
        canSplit: false,
        reason: `분할 후 크기가 ${MIN_SIZE}mm 미만이 됩니다.`
      };
    }
  }

  return { canSplit: true };
}

/**
 * 분할된 타일 병합 (원상복구)
 */
export function mergeTiles(
  tiles: Tile[],
  tileIds: string[]
): { merged: Tile; remaining: Tile[] } | null {
  if (tileIds.length < 2) return null;

  const targetTiles = tiles.filter(t => tileIds.includes(t.id));
  if (targetTiles.length !== tileIds.length) return null;

  // 인접 타일인지 확인
  const minX = Math.min(...targetTiles.map(t => t.x));
  const minY = Math.min(...targetTiles.map(t => t.y));
  const maxX = Math.max(...targetTiles.map(t => t.x + t.width));
  const maxY = Math.max(...targetTiles.map(t => t.y + t.height));

  const merged: Tile = {
    id: uuidv4(),
    x: minX,
    y: minY,
    z: targetTiles[0].z,
    width: maxX - minX,
    height: maxY - minY,
    thickness: targetTiles[0].thickness,
    rotation: 0,
    row: targetTiles[0].row,
    col: targetTiles[0].col,
    type: 'FULL',
    state: 'MODIFIED'
  };

  const remaining = tiles.filter(t => !tileIds.includes(t.id));

  return { merged, remaining: [...remaining, merged] };
}
