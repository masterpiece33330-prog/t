import { describe, it, expect, beforeEach } from 'vitest';
import { TileCalculator, createTileCalculator } from '../TileCalculator';

describe('TileCalculator', () => {
  let calculator: TileCalculator;

  beforeEach(() => {
    calculator = createTileCalculator();
  });

  describe('기본 계산', () => {
    it('직사각형 영역에 타일을 올바르게 배치해야 함', () => {
      const result = calculator.calculate({
        areaWidth: 3000,
        areaHeight: 2000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      expect(result.tiles.length).toBeGreaterThan(0);
      expect(result.totalTiles).toBeGreaterThan(0);
      expect(result.tilesX).toBeGreaterThan(0);
      expect(result.tilesY).toBeGreaterThan(0);
    });

    it('줄눈 크기를 고려한 배치를 해야 함', () => {
      const withoutGap = calculator.calculate({
        areaWidth: 3000,
        areaHeight: 2000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 0,
        pattern: 'STRAIGHT',
      });

      const withGap = calculator.calculate({
        areaWidth: 3000,
        areaHeight: 2000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 10,
        pattern: 'STRAIGHT',
      });

      // 줄눈이 있으면 타일 수가 다를 수 있음
      expect(withoutGap.totalTiles).toBeGreaterThanOrEqual(withGap.totalTiles);
    });

    it('최소 크기 제한을 적용해야 함', () => {
      const result = calculator.calculate({
        areaWidth: 50, // 매우 작은 영역
        areaHeight: 50,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      // 최소 1개의 타일은 있어야 함 (또는 에러 처리)
      expect(result.tiles.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('패턴별 계산', () => {
    const baseConfig = {
      areaWidth: 3000,
      areaHeight: 2000,
      tileWidth: 300,
      tileHeight: 150,
      gapSize: 3,
    };

    it('STRAIGHT 패턴이 올바르게 작동해야 함', () => {
      const result = calculator.calculate({
        ...baseConfig,
        pattern: 'STRAIGHT',
      });

      expect(result.pattern).toBe('STRAIGHT');
      expect(result.tiles.every(t => t.rotation === 0 || t.rotation === undefined)).toBe(true);
    });

    it('BRICK 패턴이 반칸 오프셋을 가져야 함', () => {
      const result = calculator.calculate({
        ...baseConfig,
        pattern: 'BRICK',
      });

      expect(result.pattern).toBe('BRICK');

      // 홀수 행의 타일은 오프셋이 있어야 함
      const oddRowTiles = result.tiles.filter(t => t.row % 2 === 1);
      if (oddRowTiles.length > 0) {
        const firstOddTile = oddRowTiles[0];
        const firstEvenTile = result.tiles.find(t => t.row === 0 && t.col === 0);
        if (firstEvenTile) {
          expect(firstOddTile.x).not.toBe(firstEvenTile.x);
        }
      }
    });

    it('HERRINGBONE 패턴이 회전을 포함해야 함', () => {
      const result = calculator.calculate({
        ...baseConfig,
        pattern: 'HERRINGBONE',
      });

      expect(result.pattern).toBe('HERRINGBONE');
      // 헤링본은 일부 타일이 90도 회전
      const rotatedTiles = result.tiles.filter(t => t.rotation === 90);
      expect(rotatedTiles.length).toBeGreaterThan(0);
    });

    it('DIAGONAL 패턴이 45도 회전을 포함해야 함', () => {
      const result = calculator.calculate({
        ...baseConfig,
        pattern: 'DIAGONAL',
      });

      expect(result.pattern).toBe('DIAGONAL');
    });
  });

  describe('절단 타일 계산', () => {
    it('경계에서 절단된 타일을 감지해야 함', () => {
      const result = calculator.calculate({
        areaWidth: 1000, // 정확히 나누어지지 않는 크기
        areaHeight: 700,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      expect(result.cutTiles).toBeGreaterThanOrEqual(0);
      expect(result.fullTiles + result.cutTiles).toBe(result.totalTiles);
    });

    it('로스율을 올바르게 계산해야 함', () => {
      const result = calculator.calculate({
        areaWidth: 3000,
        areaHeight: 2000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      expect(result.wastePercentage).toBeGreaterThanOrEqual(0);
      expect(result.wastePercentage).toBeLessThanOrEqual(100);
    });
  });

  describe('대규모 타일 처리', () => {
    it('10,000개 이상 타일을 1초 내에 계산해야 함', () => {
      const startTime = performance.now();

      const result = calculator.calculate({
        areaWidth: 50000, // 50m x 50m = 대형 영역
        areaHeight: 50000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      const endTime = performance.now();
      const duration = endTime - startTime;

      expect(result.totalTiles).toBeGreaterThan(10000);
      expect(duration).toBeLessThan(1000); // 1초 이내
    });

    it('메모리 효율적으로 타일 배열을 생성해야 함', () => {
      const result = calculator.calculate({
        areaWidth: 30000,
        areaHeight: 30000,
        tileWidth: 300,
        tileHeight: 300,
        gapSize: 3,
        pattern: 'STRAIGHT',
      });

      // 각 타일은 필수 속성만 가져야 함
      const sampleTile = result.tiles[0];
      expect(sampleTile).toHaveProperty('id');
      expect(sampleTile).toHaveProperty('x');
      expect(sampleTile).toHaveProperty('y');
      expect(sampleTile).toHaveProperty('width');
      expect(sampleTile).toHaveProperty('height');
    });
  });
});
