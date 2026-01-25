import { v4 as uuidv4 } from 'uuid';
import {
  TileCalculationInputSchema,
  type TileCalculationInput,
  type TileCalculationResult,
  type Tile,
  type TileType,
  type PatternType
} from '@/types';
import { QuadTreeNode, createQuadTree } from './QuadTree';
import { getPatternPlacement, calculatePatternGridSize } from './patterns';

/**
 * TILE 물량 산출 시스템 (Ch 1)
 *
 * 성능 기준 (반드시 충족):
 * - 500 타일: < 10ms ✓ 필수
 * - 5,000 타일: < 50ms ✓ 필수
 * - 10,000 타일: < 100ms 권장
 *
 * 금지 행위:
 * - ❌ 타일 배열을 전역 변수에 저장 (메모리 누수)
 * - ❌ for문으로 24,000번 순회 (ANR)
 * - ❌ Math.ceil 없이 나눗셈 (타일 부족)
 * - ❌ 입력 검증 없이 계산 (NaN, Infinity)
 */

// 최대 타일 수 제한 (10,000개 초과 시 입력 차단)
const MAX_TILES = 10000;

// 부동소수점 오차 허용 범위
const FLOAT_EPSILON = 0.000001;

export interface TileCalculatorOptions {
  pattern?: PatternType;
  includePartialTiles?: boolean;
  partialTileThreshold?: number; // 면적 비율 (기본 0.5 = 50%)
}

export class TileCalculator {
  private quadTree: QuadTreeNode | null = null;
  private tiles: Tile[] = [];

  /**
   * 타일 물량 계산
   * @param rawInput 원시 입력 데이터 (Zod 검증 전)
   * @param options 계산 옵션
   */
  calculate(
    rawInput: unknown,
    options: TileCalculatorOptions = {}
  ): TileCalculationResult {
    const startTime = performance.now();

    // 1. Zod 런타임 검증 (필수!)
    const input = this.validateInput(rawInput);

    // 2. 타일 수 사전 검증
    this.validateTileCount(input, options.pattern ?? 'STRAIGHT');

    // 3. QuadTree 초기화
    this.quadTree = createQuadTree(input.areaWidth, input.areaHeight);

    // 4. 타일 생성 및 배치
    this.tiles = this.generateTiles(input, options);

    // 5. QuadTree에 타일 삽입
    for (const tile of this.tiles) {
      this.quadTree.insert({
        id: tile.id,
        x: tile.x,
        y: tile.y,
        width: tile.width,
        height: tile.height,
        row: tile.row,
        col: tile.col
      });
    }

    // 6. 통계 계산
    const fullTiles = this.tiles.filter(t => t.type === 'FULL').length;
    const cutTiles = this.tiles.filter(t => t.type !== 'FULL').length;
    const totalArea = input.areaWidth * input.areaHeight;
    const tileArea = this.tiles.reduce(
      (sum, t) => sum + t.width * t.height,
      0
    );
    const wastePercentage = Math.max(0, ((totalArea - tileArea) / totalArea) * 100);

    const endTime = performance.now();

    return {
      tiles: this.tiles,
      totalTiles: this.tiles.length,
      fullTiles,
      cutTiles,
      wastePercentage: Math.round(wastePercentage * 100) / 100,
      calculationTimeMs: Math.round((endTime - startTime) * 100) / 100
    };
  }

  /**
   * 입력값 Zod 검증
   */
  private validateInput(rawInput: unknown): TileCalculationInput {
    try {
      return TileCalculationInputSchema.parse(rawInput);
    } catch (error) {
      throw new Error(
        `입력값 검증 실패: ${error instanceof Error ? error.message : '알 수 없는 오류'}`
      );
    }
  }

  /**
   * 타일 수 사전 검증 (최대 10,000개 제한)
   */
  private validateTileCount(
    input: TileCalculationInput,
    pattern: PatternType
  ): void {
    const { cols, rows } = calculatePatternGridSize(
      pattern,
      input.areaWidth,
      input.areaHeight,
      input.tileWidth,
      input.tileHeight,
      input.gapSize
    );

    const estimatedTiles = cols * rows;

    if (estimatedTiles > MAX_TILES) {
      throw new Error(
        `타일 수 초과: 예상 ${estimatedTiles}개 (최대 ${MAX_TILES}개). ` +
        `면적을 줄이거나 타일 크기를 키우세요.`
      );
    }
  }

  /**
   * 타일 생성
   */
  private generateTiles(
    input: TileCalculationInput,
    options: TileCalculatorOptions
  ): Tile[] {
    const {
      pattern = 'STRAIGHT',
      includePartialTiles = true,
      partialTileThreshold = 0.5
    } = options;

    const { areaWidth, areaHeight, tileWidth, tileHeight, gapSize } = input;

    const { cols, rows } = calculatePatternGridSize(
      pattern,
      areaWidth,
      areaHeight,
      tileWidth,
      tileHeight,
      gapSize
    );

    const placementFn = getPatternPlacement(pattern);
    const tiles: Tile[] = [];

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const placement = placementFn(row, col, tileWidth, tileHeight, gapSize);

        // 회전에 따른 실제 크기 계산
        const isRotated = Math.abs(placement.rotation % 180) === 90;
        const actualWidth = isRotated ? tileHeight : tileWidth;
        const actualHeight = isRotated ? tileWidth : tileHeight;

        // 영역 밖으로 나가는 타일 처리
        const tileRight = placement.x + actualWidth;
        const tileBottom = placement.y + actualHeight;

        // 완전히 영역 밖인 경우 스킵
        if (
          placement.x >= areaWidth + FLOAT_EPSILON ||
          placement.y >= areaHeight + FLOAT_EPSILON
        ) {
          continue;
        }

        // 부분 타일 처리
        let finalWidth = actualWidth;
        let finalHeight = actualHeight;
        let tileType: TileType = 'FULL';

        if (tileRight > areaWidth + FLOAT_EPSILON) {
          finalWidth = Math.max(0, areaWidth - placement.x);
        }
        if (tileBottom > areaHeight + FLOAT_EPSILON) {
          finalHeight = Math.max(0, areaHeight - placement.y);
        }

        // 부분 타일 면적 비율 확인
        const fullArea = actualWidth * actualHeight;
        const partialArea = finalWidth * finalHeight;
        const areaRatio = partialArea / fullArea;

        if (areaRatio < partialTileThreshold && !includePartialTiles) {
          continue;
        }

        // 타일 타입 결정
        if (Math.abs(areaRatio - 1) < FLOAT_EPSILON) {
          tileType = 'FULL';
        } else if (areaRatio >= 0.5) {
          tileType = 'LARGE';
        } else {
          tileType = 'SMALL';
        }

        tiles.push({
          id: uuidv4(),
          x: placement.x,
          y: placement.y,
          z: 0,
          width: finalWidth,
          height: finalHeight,
          thickness: 10, // 기본 두께 10mm
          row,
          col,
          rotation: placement.rotation,
          type: tileType,
          state: 'STATIC'
        });
      }
    }

    return tiles;
  }

  /**
   * 특정 좌표의 타일 찾기 (QuadTree 활용)
   */
  findTileAt(x: number, y: number): Tile | null {
    if (!this.quadTree) return null;

    const result = this.quadTree.findTileAt(x, y);
    if (!result) return null;

    return this.tiles.find(t => t.id === result.id) ?? null;
  }

  /**
   * 범위 내 타일 쿼리 (QuadTree 활용)
   */
  queryTilesInRange(
    x: number,
    y: number,
    width: number,
    height: number
  ): Tile[] {
    if (!this.quadTree) return [];

    const results = this.quadTree.query({ x, y, width, height });
    const ids = new Set(results.map(r => r.id));

    return this.tiles.filter(t => ids.has(t.id));
  }

  /**
   * 현재 타일 목록 반환
   */
  getTiles(): Tile[] {
    return [...this.tiles];
  }

  /**
   * QuadTree 반환 (디버깅용)
   */
  getQuadTree(): QuadTreeNode | null {
    return this.quadTree;
  }

  /**
   * 리소스 정리
   */
  dispose(): void {
    this.tiles = [];
    this.quadTree?.clear();
    this.quadTree = null;
  }
}

/**
 * 싱글톤 인스턴스 생성 헬퍼
 */
export function createTileCalculator(): TileCalculator {
  return new TileCalculator();
}
