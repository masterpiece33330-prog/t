import { describe, it, expect, beforeEach } from 'vitest';
import { QuadTreeNode, createQuadTree } from '../QuadTree';
import type { QuadTreeTile } from '@/types';

describe('QuadTree', () => {
  // QuadTree에 삽입하는 타일 (QuadTreeTile 타입)
  const createTestTile = (id: string, x: number, y: number): QuadTreeTile => ({
    id,
    x,
    y,
    width: 300,
    height: 300,
    row: 0,
    col: 0,
  });

  describe('기본 동작', () => {
    it('QuadTree를 생성할 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      expect(tree).toBeDefined();
      expect(tree).toBeInstanceOf(QuadTreeNode);
    });

    it('타일을 삽입할 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      const tile = createTestTile('tile-1', 100, 100);
      const result = tree.insert(tile);

      expect(result).toBe(true);
      expect(tree.count()).toBe(1);
    });

    it('여러 타일을 삽입할 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      for (let i = 0; i < 100; i++) {
        const tile = createTestTile(`tile-${i}`, i * 100, i * 50);
        tree.insert(tile);
      }

      expect(tree.count()).toBe(100);
    });

    it('영역 밖 타일은 삽입되지 않아야 함', () => {
      const tree = createQuadTree(1000, 1000);

      const outsideTile = createTestTile('outside', 2000, 2000);
      const result = tree.insert(outsideTile);

      expect(result).toBe(false);
      expect(tree.count()).toBe(0);
    });
  });

  describe('영역 쿼리', () => {
    let tree: QuadTreeNode;

    beforeEach(() => {
      tree = createQuadTree(10000, 10000);

      // 그리드 형태로 타일 배치
      for (let row = 0; row < 10; row++) {
        for (let col = 0; col < 10; col++) {
          const tile = createTestTile(
            `tile-${row}-${col}`,
            col * 350,
            row * 350
          );
          tree.insert(tile);
        }
      }
    });

    it('영역 내 타일을 검색할 수 있어야 함', () => {
      const results = tree.query({
        x: 0,
        y: 0,
        width: 1000,
        height: 1000,
      });

      expect(results.length).toBeGreaterThan(0);
      expect(results.length).toBeLessThan(100);
    });

    it('빈 영역에서 빈 결과를 반환해야 함', () => {
      const results = tree.query({
        x: 9000,
        y: 9000,
        width: 100,
        height: 100,
      });

      // 이 영역에 타일이 없으면 빈 배열
      expect(results.length).toBe(0);
    });

    it('전체 영역 쿼리는 모든 타일을 반환해야 함', () => {
      const results = tree.query({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      expect(results.length).toBe(100);
    });

    it('getAllTiles는 모든 타일을 반환해야 함', () => {
      const allTiles = tree.getAllTiles();
      expect(allTiles.length).toBe(100);
    });
  });

  describe('특정 좌표 검색', () => {
    it('특정 좌표에 있는 타일을 찾을 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      const tile = createTestTile('target', 500, 500);
      tree.insert(tile);

      // 타일 중앙 좌표로 검색
      const found = tree.findTileAt(650, 650);

      expect(found).not.toBeNull();
      expect(found?.id).toBe('target');
    });

    it('빈 좌표에서는 null을 반환해야 함', () => {
      const tree = createQuadTree(10000, 10000);

      const tile = createTestTile('tile-1', 100, 100);
      tree.insert(tile);

      const found = tree.findTileAt(5000, 5000);
      expect(found).toBeNull();
    });
  });

  describe('성능', () => {
    it('10,000개 타일 삽입이 빠르게 완료되어야 함', () => {
      const tree = createQuadTree(100000, 100000);

      const startTime = performance.now();

      for (let i = 0; i < 10000; i++) {
        const x = Math.random() * 99000;
        const y = Math.random() * 99000;
        tree.insert(createTestTile(`tile-${i}`, x, y));
      }

      const duration = performance.now() - startTime;
      // 넉넉하게 500ms 이내
      expect(duration).toBeLessThan(500);
      expect(tree.count()).toBe(10000);
    });

    it('많은 타일에서 영역 쿼리가 빠르게 완료되어야 함', () => {
      const tree = createQuadTree(100000, 100000);

      // 타일 삽입
      for (let i = 0; i < 10000; i++) {
        const x = (i % 100) * 1000;
        const y = Math.floor(i / 100) * 1000;
        tree.insert(createTestTile(`tile-${i}`, x, y));
      }

      // 쿼리 성능 테스트
      const startTime = performance.now();

      for (let i = 0; i < 100; i++) {
        tree.query({
          x: Math.random() * 90000,
          y: Math.random() * 90000,
          width: 10000,
          height: 10000,
        });
      }

      const duration = performance.now() - startTime;
      // 100회 쿼리가 500ms 이내
      expect(duration).toBeLessThan(500);
    });
  });

  describe('트리 관리', () => {
    it('트리를 클리어할 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      for (let i = 0; i < 50; i++) {
        tree.insert(createTestTile(`tile-${i}`, i * 100, i * 100));
      }

      expect(tree.count()).toBe(50);

      tree.clear();

      expect(tree.count()).toBe(0);
    });

    it('클리어 후 다시 삽입할 수 있어야 함', () => {
      const tree = createQuadTree(10000, 10000);

      tree.insert(createTestTile('tile-1', 100, 100));
      tree.clear();
      tree.insert(createTestTile('tile-2', 200, 200));

      expect(tree.count()).toBe(1);

      const allTiles = tree.getAllTiles();
      expect(allTiles[0].id).toBe('tile-2');
    });
  });
});
