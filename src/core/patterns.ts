import type { PatternType, TilePlacement } from '@/types';

/**
 * 패턴별 타일 배치 계산기 (Option B - 수정 #4)
 */

/**
 * 직선 패턴 (Straight/Grid)
 * 가장 기본적인 그리드 배치
 */
export function straightPlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number
): TilePlacement {
  const effW = tileW + gap;
  const effH = tileH + gap;

  return {
    x: col * effW,
    y: row * effH,
    rotation: 0
  };
}

/**
 * 헤링본 패턴 (Herringbone) - 수정된 수식 (Option B 검증됨)
 *
 * 기존 명세 오류:
 * - alternateRotation = (index % 2) ? 90 : 0 (틀림 - 타일 겹침)
 *
 * 수정된 수식:
 * - 2x2 블록 단위로 반복
 * - 회전 + 대각선 오프셋 동시 적용
 *
 * 시각적 결과:
 * ┌──┬──┐    ┌──┬──┐
 * │══│║ │    │══│║ │
 * ├──┼──┤ -> ├──┼──┤  (V자 반복)
 * │║ │══│    │║ │══│
 * └──┴──┘    └──┴──┘
 */
export function herringbonePlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number
): TilePlacement {
  // 헤링본은 2x2 블록 단위로 반복
  const blockRow = Math.floor(row / 2);
  const blockCol = Math.floor(col / 2);
  const inBlockRow = row % 2;
  const inBlockCol = col % 2;

  // 블록 크기 계산 (타일 2개가 V자로 만나는 크기)
  const blockW = tileW + tileH + gap;
  const blockH = tileH + gap;

  let rotation = 0;
  let offsetX = 0;
  let offsetY = 0;

  if (inBlockRow === 0 && inBlockCol === 0) {
    // 좌상: 가로 배치
    rotation = 0;
    offsetX = blockCol * blockW;
    offsetY = blockRow * blockH * 2;
  } else if (inBlockRow === 0 && inBlockCol === 1) {
    // 우상: 세로 배치 (90도 회전)
    rotation = 90;
    offsetX = blockCol * blockW + tileW + gap;
    offsetY = blockRow * blockH * 2;
  } else if (inBlockRow === 1 && inBlockCol === 0) {
    // 좌하: 세로 배치 (90도 회전)
    rotation = 90;
    offsetX = blockCol * blockW;
    offsetY = blockRow * blockH * 2 + tileH / 2 + gap;
  } else {
    // 우하: 가로 배치
    rotation = 0;
    offsetX = blockCol * blockW + tileH / 2 + gap;
    offsetY = blockRow * blockH * 2 + tileH + gap;
  }

  return {
    x: offsetX,
    y: offsetY,
    rotation
  };
}

/**
 * 벽돌 패턴 (Brick/Running Bond)
 * 행마다 절반씩 어긋나게 배치
 */
export function brickPlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number
): TilePlacement {
  const effW = tileW + gap;
  const effH = tileH + gap;

  // 홀수 행은 절반 오프셋
  const xOffset = (row % 2) * (effW / 2);

  return {
    x: col * effW + xOffset,
    y: row * effH,
    rotation: 0
  };
}

/**
 * 대각선 패턴 (Diagonal)
 * 45도 회전 배치
 */
export function diagonalPlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number
): TilePlacement {
  // 대각선 배치에서 유효 크기 (45도 회전 시)
  const diagSize = Math.sqrt((tileW * tileW + tileH * tileH) / 2);
  const effSize = diagSize + gap;

  // 체스판 패턴처럼 어긋나게 배치
  const xOffset = (row % 2) * (effSize / 2);

  return {
    x: col * effSize + xOffset,
    y: row * effSize,
    rotation: 45
  };
}

/**
 * 랜덤 패턴 (Random)
 * 약간의 랜덤 오프셋과 회전 적용
 */
export function randomPlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number,
  seed?: number
): TilePlacement {
  const effW = tileW + gap;
  const effH = tileH + gap;

  // 시드 기반 의사 랜덤 (같은 위치는 항상 같은 결과)
  const seedValue = seed ?? (row * 1000 + col);
  const pseudoRandom = Math.sin(seedValue) * 10000;
  const randomOffset = (pseudoRandom - Math.floor(pseudoRandom)) * 2 - 1;

  // 회전은 0 또는 90도만 허용
  const rotation = Math.abs(randomOffset) > 0.5 ? 90 : 0;

  // 약간의 오프셋 적용 (최대 gap의 절반)
  const maxOffset = gap / 2;

  return {
    x: col * effW + randomOffset * maxOffset,
    y: row * effH + randomOffset * maxOffset * 0.5,
    rotation
  };
}

/**
 * 패턴 타입에 따른 배치 함수 반환
 */
export function getPatternPlacement(
  pattern: PatternType
): (
  row: number,
  col: number,
  tileW: number,
  tileH: number,
  gap: number
) => TilePlacement {
  switch (pattern) {
    case 'HERRINGBONE':
      return herringbonePlacement;
    case 'BRICK':
      return brickPlacement;
    case 'DIAGONAL':
      return diagonalPlacement;
    case 'RANDOM':
      return randomPlacement;
    case 'STRAIGHT':
    default:
      return straightPlacement;
  }
}

/**
 * 패턴별 필요 컬럼/로우 수 계산
 * (헤링본 등 특수 패턴은 일반 그리드와 다름)
 */
export function calculatePatternGridSize(
  pattern: PatternType,
  areaW: number,
  areaH: number,
  tileW: number,
  tileH: number,
  gap: number
): { cols: number; rows: number } {
  const effW = tileW + gap;
  const effH = tileH + gap;

  switch (pattern) {
    case 'HERRINGBONE': {
      // 헤링본은 2x2 블록 단위
      const blockW = tileW + tileH + gap;
      const blockH = (tileH + gap) * 2;
      const blockCols = Math.ceil(areaW / blockW) * 2;
      const blockRows = Math.ceil(areaH / blockH) * 2;
      return { cols: blockCols, rows: blockRows };
    }

    case 'DIAGONAL': {
      const diagSize = Math.sqrt((tileW * tileW + tileH * tileH) / 2);
      const effSize = diagSize + gap;
      return {
        cols: Math.ceil(areaW / effSize) + 1,
        rows: Math.ceil(areaH / effSize) + 1
      };
    }

    case 'BRICK': {
      // 벽돌 패턴은 절반 오프셋을 위해 추가 컬럼 필요
      return {
        cols: Math.ceil(areaW / effW) + 1,
        rows: Math.ceil(areaH / effH)
      };
    }

    case 'STRAIGHT':
    case 'RANDOM':
    default:
      return {
        cols: Math.ceil(areaW / effW),
        rows: Math.ceil(areaH / effH)
      };
  }
}
