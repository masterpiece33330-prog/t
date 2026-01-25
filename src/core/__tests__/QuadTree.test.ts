import { describe, it, expect, beforeEach } from 'vitest';
import { QuadTreeNode, createQuadTree } from '../QuadTree';
import type { Tile } from '@/types';

describe('QuadTree', () => {
  const createTestTile = (id: string, x: number, y: number): Tile => ({
    id,
    x,
    y,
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

  describe('기본 동작', () => {
    it('QuadTree를 생성할 수 있어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      expect(tree).toBeDefined();
      expect(tree.bounds.width).toBe(10000);
      expect(tree.bounds.height).toBe(10000);
    });

    it('타일을 삽입할 수 있어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      const tile = createTestTile('tile-1', 100, 100);
      tree.insert(tile);

      expect(tree.size()).toBe(1);
    });

    it('여러 타일을 삽입할 수 있어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      for (let i = 0; i < 100; i++) {
        const tile = createTestTile(`tile-${i}`, i * 100, i * 50);
        tree.insert(tile);
      }

      expect(tree.size()).toBe(100);
    });
  });

  describe('영역 쿼리', () => {
    let tree: QuadTreeNode<Tile>;

    beforeEach(() => {
      tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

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
      // (10x10 그리드는 약 3150x3150 영역을 커버)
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
  });

  describe('성능', () => {
    it('10,000개 타일 삽입이 100ms 이내에 완료되어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 100000,
        height: 100000,
      });

      const startTime = performance.now();

      for (let i = 0; i < 10000; i++) {
        const x = Math.random() * 99000;
        const y = Math.random() * 99000;
        tree.insert(createTestTile(`tile-${i}`, x, y));
      }

      const duration = performance.now() - startTime;
      expect(duration).toBeLessThan(100);
    });

    it('10,000개 타일에서 영역 쿼리가 10ms 이내에 완료되어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 100000,
        height: 100000,
      });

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
      expect(duration).toBeLessThan(100); // 100회 쿼리가 100ms 이내
    });
  });

  describe('삭제 및 업데이트', () => {
    it('타일을 삭제할 수 있어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      const tile = createTestTile('tile-1', 100, 100);
      tree.insert(tile);
      expect(tree.size()).toBe(1);

      tree.remove(tile.id);
      expect(tree.size()).toBe(0);
    });

    it('트리를 클리어할 수 있어야 함', () => {
      const tree = createQuadTree({
        x: 0,
        y: 0,
        width: 10000,
        height: 10000,
      });

      for (let i = 0; i < 50; i++) {
        tree.insert(createTestTile(`tile-${i}`, i * 100, i * 100));
      }

      expect(tree.size()).toBe(50);
      tree.clear();
      expect(tree.size()).toBe(0);
    });
  });
});
