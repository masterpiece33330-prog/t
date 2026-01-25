import { describe, it, expect } from 'vitest';
import {
  splitTileInTwo,
  splitTileInFour,
  splitTileDiagonal,
  splitTile,
  applyTileSplit,
  canSplitTile,
  mergeTiles,
} from '../TileSplitter';
import type { Tile } from '@/types';

describe('TileSplitter', () => {
  const createTestTile = (): Tile => ({
    id: 'test-tile-1',
    x: 0,
    y: 0,
    z: 0,
    width: 300,
    height: 300,
    thickness: 10,
    rotation: 0,
    row: 0,
    col: 0,
    type: 'FULL',
    state: 'STATIC',
  });

  describe('2등분', () => {
    it('가로 방향으로 2등분할 수 있어야 함', () => {
      const tile = createTestTile();
      const result = splitTileInTwo(tile, 'horizontal');

      expect(result.newTiles).toHaveLength(2);

      // 각 타일의 높이는 원본의 절반
      expect(result.newTiles[0].height).toBe(150);
      expect(result.newTiles[1].height).toBe(150);

      // 너비는 동일
      expect(result.newTiles[0].width).toBe(300);
      expect(result.newTiles[1].width).toBe(300);

      // Y 좌표 확인
      expect(result.newTiles[0].y).toBe(0);
      expect(result.newTiles[1].y).toBe(150);
    });

    it('세로 방향으로 2등분할 수 있어야 함', () => {
      const tile = createTestTile();
      const result = splitTileInTwo(tile, 'vertical');

      expect(result.newTiles).toHaveLength(2);

      // 각 타일의 너비는 원본의 절반
      expect(result.newTiles[0].width).toBe(150);
      expect(result.newTiles[1].width).toBe(150);

      // 높이는 동일
      expect(result.newTiles[0].height).toBe(300);
      expect(result.newTiles[1].height).toBe(300);

      // X 좌표 확인
      expect(result.newTiles[0].x).toBe(0);
      expect(result.newTiles[1].x).toBe(150);
    });

    it('새 타일은 고유한 ID를 가져야 함', () => {
      const tile = createTestTile();
      const result = splitTileInTwo(tile, 'horizontal');

      expect(result.newTiles[0].id).not.toBe(tile.id);
      expect(result.newTiles[1].id).not.toBe(tile.id);
      expect(result.newTiles[0].id).not.toBe(result.newTiles[1].id);
    });

    it('새 타일은 MODIFIED 상태여야 함', () => {
      const tile = createTestTile();
      const result = splitTileInTwo(tile, 'horizontal');

      expect(result.newTiles[0].state).toBe('MODIFIED');
      expect(result.newTiles[1].state).toBe('MODIFIED');
    });
  });

  describe('4등분', () => {
    it('4개의 동일한 크기 타일로 분할해야 함', () => {
      const tile = createTestTile();
      const result = splitTileInFour(tile);

      expect(result.newTiles).toHaveLength(4);

      // 모든 타일은 원본의 1/4 크기
      result.newTiles.forEach((t) => {
        expect(t.width).toBe(150);
        expect(t.height).toBe(150);
      });
    });

    it('4개 타일이 올바른 위치에 배치되어야 함', () => {
      const tile = createTestTile();
      const result = splitTileInFour(tile);

      const positions = result.newTiles.map((t) => ({ x: t.x, y: t.y }));

      expect(positions).toContainEqual({ x: 0, y: 0 }); // 좌상
      expect(positions).toContainEqual({ x: 150, y: 0 }); // 우상
      expect(positions).toContainEqual({ x: 0, y: 150 }); // 좌하
      expect(positions).toContainEqual({ x: 150, y: 150 }); // 우하
    });

    it('SMALL 타입으로 설정되어야 함', () => {
      const tile = createTestTile();
      const result = splitTileInFour(tile);

      result.newTiles.forEach((t) => {
        expect(t.type).toBe('SMALL');
      });
    });
  });

  describe('대각선 분할', () => {
    it('2개의 삼각형 타일을 생성해야 함', () => {
      const tile = createTestTile();
      const result = splitTileDiagonal(tile, 'topLeftToBottomRight');

      expect(result.newTiles).toHaveLength(2);
    });

    it('분할 방향에 따른 메타데이터를 가져야 함', () => {
      const tile = createTestTile();
      const result1 = splitTileDiagonal(tile, 'topLeftToBottomRight');
      const result2 = splitTileDiagonal(tile, 'topRightToBottomLeft');

      // 메타데이터 확인 (splitType 속성)
      expect((result1.newTiles[0] as any).splitType).toBe('diagonal');
      expect((result2.newTiles[0] as any).splitType).toBe('diagonal');
    });
  });

  describe('분할 가능 여부 확인', () => {
    it('충분한 크기의 타일은 분할 가능해야 함', () => {
      const tile = createTestTile(); // 300x300
      const result = canSplitTile(tile, 2);

      expect(result.canSplit).toBe(true);
      expect(result.reason).toBeUndefined();
    });

    it('너무 작은 타일은 분할 불가능해야 함', () => {
      const smallTile: Tile = {
        ...createTestTile(),
        width: 80,
        height: 80,
      };
      const result = canSplitTile(smallTile, 2);

      expect(result.canSplit).toBe(false);
      expect(result.reason).toBeDefined();
    });

    it('4등분 시 더 엄격한 크기 제한을 적용해야 함', () => {
      const tile: Tile = {
        ...createTestTile(),
        width: 120,
        height: 120,
      };

      const canSplit2 = canSplitTile(tile, 2);
      const canSplit4 = canSplitTile(tile, 4);

      expect(canSplit2.canSplit).toBe(true);
      expect(canSplit4.canSplit).toBe(true);

      // 더 작은 타일
      const smallerTile: Tile = { ...tile, width: 90, height: 90 };
      const canSplit2Smaller = canSplitTile(smallerTile, 2);
      const canSplit4Smaller = canSplitTile(smallerTile, 4);

      expect(canSplit2Smaller.canSplit).toBe(false);
      expect(canSplit4Smaller.canSplit).toBe(false);
    });
  });

  describe('통합 분할 함수', () => {
    it('count=2, direction=horizontal은 가로 2등분해야 함', () => {
      const tile = createTestTile();
      const result = splitTile(tile, 2, 'horizontal');

      expect(result.newTiles).toHaveLength(2);
      expect(result.newTiles[0].height).toBe(150);
    });

    it('count=2, direction=vertical은 세로 2등분해야 함', () => {
      const tile = createTestTile();
      const result = splitTile(tile, 2, 'vertical');

      expect(result.newTiles).toHaveLength(2);
      expect(result.newTiles[0].width).toBe(150);
    });

    it('count=4는 4등분해야 함', () => {
      const tile = createTestTile();
      const result = splitTile(tile, 4);

      expect(result.newTiles).toHaveLength(4);
    });
  });

  describe('배열에 분할 적용', () => {
    it('타일 배열에서 특정 타일을 분할해야 함', () => {
      const tiles: Tile[] = [
        { ...createTestTile(), id: 'tile-1' },
        { ...createTestTile(), id: 'tile-2', x: 350 },
        { ...createTestTile(), id: 'tile-3', x: 700 },
      ];

      const result = applyTileSplit(tiles, 'tile-2', 2, 'horizontal');

      expect(result).toHaveLength(4); // 원본 3개 - 1개 + 2개 = 4개
      expect(result.find((t) => t.id === 'tile-2')).toBeUndefined();
      expect(result.filter((t) => t.state === 'MODIFIED')).toHaveLength(2);
    });

    it('존재하지 않는 타일 ID는 원본을 반환해야 함', () => {
      const tiles: Tile[] = [
        { ...createTestTile(), id: 'tile-1' },
      ];

      const result = applyTileSplit(tiles, 'non-existent', 2, 'horizontal');

      expect(result).toEqual(tiles);
    });
  });

  describe('타일 병합', () => {
    it('인접한 타일들을 병합할 수 있어야 함', () => {
      const tiles: Tile[] = [
        { ...createTestTile(), id: 'tile-1', x: 0, y: 0, width: 150, height: 150 },
        { ...createTestTile(), id: 'tile-2', x: 150, y: 0, width: 150, height: 150 },
        { ...createTestTile(), id: 'tile-3', x: 0, y: 150, width: 150, height: 150 },
        { ...createTestTile(), id: 'tile-4', x: 150, y: 150, width: 150, height: 150 },
      ];

      const result = mergeTiles(tiles, ['tile-1', 'tile-2', 'tile-3', 'tile-4']);

      expect(result).not.toBeNull();
      expect(result!.merged.width).toBe(300);
      expect(result!.merged.height).toBe(300);
    });

    it('단일 타일로는 병합할 수 없어야 함', () => {
      const tiles: Tile[] = [{ ...createTestTile(), id: 'tile-1' }];

      const result = mergeTiles(tiles, ['tile-1']);

      expect(result).toBeNull();
    });
  });
});
