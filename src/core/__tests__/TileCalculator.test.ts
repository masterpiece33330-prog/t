import { describe, it, expect, beforeEach } from 'vitest';
import { TileCalculator, createTileCalculator } from '../TileCalculator';

describe('TileCalculator', () => {
  let calculator: TileCalculator;

  // 기본 입력 (startLine 필수)
  const createInput = (overrides = {}) => ({
    areaWidth: 3000,
    areaHeight: 2000,
    tileWidth: 300,
    tileHeight: 300,
    gapSize: 3,
    startLine: { x: 'LEFT' as const, y: 'TOP' as const },
    ...overrides,
  });

  beforeEach(() => {
    calculator = createTileCalculator();
  });

  describe('기본 계산', () => {
    it('직사각형 영역에 타일을 올바르게 배치해야 함', () => {
      const result = calculator.calculate(createInput(), { pattern: 'STRAIGHT' });

      expect(result.tiles.length).toBeGreaterThan(0);
      expect(result.totalTiles).toBeGreaterThan(0);
    });

    it('줄눈 크기를 고려한 배치를 해야 함', () => {
      const withoutGap = calculator.calculate(
        createInput({ gapSize: 0 }),
        { pattern: 'STRAIGHT' }
      );

      const withGap = calculator.calculate(
        createInput({ gapSize: 10 }),
        { pattern: 'STRAIGHT' }
      );

      // 줄눈이 있으면 타일 수가 같거나 적음
      expect(withoutGap.totalTiles).toBeGreaterThanOrEqual(withGap.totalTiles);
    });

    it('최소 크기 제한에서 오류를 발생시켜야 함', () => {
      expect(() => {
        calculator.calculate(
          createInput({ areaWidth: 50, areaHeight: 50 }), // 최소 100 미만
          { pattern: 'STRAIGHT' }
        );
      }).toThrow();
    });
  });

  describe('패턴별 계산', () => {
    const patternInput = () => createInput({
      tileWidth: 300,
      tileHeight: 150,
    });

    it('STRAIGHT 패턴이 올바르게 작동해야 함', () => {
      const result = calculator.calculate(patternInput(), { pattern: 'STRAIGHT' });

      expect(result.totalTiles).toBeGreaterThan(0);
      expect(result.tiles.every(t => t.rotation === 0)).toBe(true);
    });

    it('BRICK 패턴이 반칸 오프셋을 가져야 함', () => {
      const result = calculator.calculate(patternInput(), { pattern: 'BRICK' });

      expect(result.totalTiles).toBeGreaterThan(0);

      // 홀수 행의 타일은 오프셋이 있어야 함
      const row0Tiles = result.tiles.filter(t => t.row === 0);
      const row1Tiles = result.tiles.filter(t => t.row === 1);

      if (row0Tiles.length > 0 && row1Tiles.length > 0) {
        const row0FirstX = row0Tiles[0].x;
        const row1FirstX = row1Tiles[0].x;
        expect(row0FirstX).not.toBe(row1FirstX);
      }
    });

    it('HERRINGBONE 패턴이 회전을 포함해야 함', () => {
      const result = calculator.calculate(patternInput(), { pattern: 'HERRINGBONE' });

      expect(result.totalTiles).toBeGreaterThan(0);
      // 헤링본은 일부 타일이 90도 회전
      const rotatedTiles = result.tiles.filter(t => t.rotation === 90);
      expect(rotatedTiles.length).toBeGreaterThan(0);
    });

    it('DIAGONAL 패턴이 작동해야 함', () => {
      const result = calculator.calculate(patternInput(), { pattern: 'DIAGONAL' });

      expect(result.totalTiles).toBeGreaterThan(0);
    });
  });

  describe('절단 타일 계산', () => {
    it('경계에서 절단된 타일을 감지해야 함', () => {
      const result = calculator.calculate(
        createInput({ areaWidth: 1000, areaHeight: 700 }),
        { pattern: 'STRAIGHT' }
      );

      expect(result.cutTiles).toBeGreaterThanOrEqual(0);
      expect(result.fullTiles + result.cutTiles).toBe(result.totalTiles);
    });

    it('로스율을 올바르게 계산해야 함', () => {
      const result = calculator.calculate(createInput(), { pattern: 'STRAIGHT' });

      expect(result.wastePercentage).toBeGreaterThanOrEqual(0);
      expect(result.wastePercentage).toBeLessThanOrEqual(100);
    });
  });

  describe('대규모 타일 처리', () => {
    it('큰 영역에서 성능이 유지되어야 함', () => {
      const startTime = performance.now();

      // 최대 10,000개 제한으로 적절한 크기 설정
      const result = calculator.calculate(
        createInput({ areaWidth: 9000, areaHeight: 9000 }),
        { pattern: 'STRAIGHT' }
      );

      const endTime = performance.now();
      const duration = endTime - startTime;

      expect(result.totalTiles).toBeGreaterThan(100);
      expect(duration).toBeLessThan(1000); // 1초 이내
    });

    it('메모리 효율적으로 타일 배열을 생성해야 함', () => {
      const result = calculator.calculate(
        createInput({ areaWidth: 6000, areaHeight: 6000 }),
        { pattern: 'STRAIGHT' }
      );

      // 각 타일은 필수 속성을 가져야 함
      const sampleTile = result.tiles[0];
      expect(sampleTile).toHaveProperty('id');
      expect(sampleTile).toHaveProperty('x');
      expect(sampleTile).toHaveProperty('y');
      expect(sampleTile).toHaveProperty('width');
      expect(sampleTile).toHaveProperty('height');
    });
  });

  describe('계산 결과 검증', () => {
    it('계산 시간을 반환해야 함', () => {
      const result = calculator.calculate(createInput(), { pattern: 'STRAIGHT' });

      expect(result.calculationTimeMs).toBeDefined();
      expect(typeof result.calculationTimeMs).toBe('number');
    });

    it('올바른 타일 타입을 할당해야 함', () => {
      const result = calculator.calculate(createInput(), { pattern: 'STRAIGHT' });

      for (const tile of result.tiles) {
        expect(['FULL', 'LARGE', 'SMALL']).toContain(tile.type);
      }
    });

    it('dispose 후 리소스를 정리해야 함', () => {
      calculator.calculate(createInput(), { pattern: 'STRAIGHT' });

      expect(calculator.getTiles().length).toBeGreaterThan(0);

      calculator.dispose();

      expect(calculator.getTiles().length).toBe(0);
    });
  });
});
