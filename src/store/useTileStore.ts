import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { debounce } from 'lodash';
import type { Tile, TileProject, PatternType, TileCalculationResult } from '@/types';
import { TileCalculator } from '@/core/TileCalculator';
import { QuadTreeNode } from '@/core/QuadTree';

/**
 * 타일 상태 관리 (Zustand)
 *
 * Option D 리스크 #2 해결:
 * - 디바운스: 입력값 변경 후 500ms 대기
 * - 증분 업데이트: Gap만 변경 시 위치만 조정
 */

// 디바운스 지연 시간 (Option D 명세: 500ms)
const DEBOUNCE_DELAY = 500;

interface TileState {
  // 프로젝트 설정
  projectId: string | null;
  projectName: string;

  // 타일 계산 설정
  areaWidth: number;
  areaHeight: number;
  tileWidth: number;
  tileHeight: number;
  gapSize: number;
  pattern: PatternType;

  // 계산 결과
  tiles: Tile[];
  quadTree: QuadTreeNode | null;
  calculationResult: TileCalculationResult | null;

  // UI 상태
  viewMode: '2D' | '3D';
  selectedTileId: string | null;
  isCalculating: boolean;

  // 액션
  setProjectInfo: (id: string | null, name: string) => void;
  setAreaDimensions: (width: number, height: number) => void;
  setTileDimensions: (width: number, height: number) => void;
  setGapSize: (gap: number) => void;
  setPattern: (pattern: PatternType) => void;
  calculateTiles: () => void;
  setViewMode: (mode: '2D' | '3D') => void;
  selectTile: (tileId: string | null) => void;
  updateTileRotation: (tileId: string, rotation: number) => void;
  reset: () => void;
}

const initialState = {
  projectId: null,
  projectName: '새 프로젝트',
  areaWidth: 5000,
  areaHeight: 5000,
  tileWidth: 300,
  tileHeight: 350,
  gapSize: 10,
  pattern: 'STRAIGHT' as PatternType,
  tiles: [],
  quadTree: null,
  calculationResult: null,
  viewMode: '2D' as const,
  selectedTileId: null,
  isCalculating: false
};

// TileCalculator 인스턴스 (재사용)
let calculator: TileCalculator | null = null;

// 실제 계산 함수 (디바운스 대상)
const performCalculation = (
  state: Pick<TileState, 'areaWidth' | 'areaHeight' | 'tileWidth' | 'tileHeight' | 'gapSize' | 'pattern'>,
  set: (partial: Partial<TileState>) => void
) => {
  try {
    if (!calculator) {
      calculator = new TileCalculator();
    }

    const result = calculator.calculate(
      {
        areaWidth: state.areaWidth,
        areaHeight: state.areaHeight,
        tileWidth: state.tileWidth,
        tileHeight: state.tileHeight,
        gapSize: state.gapSize,
        startLine: { x: 'LEFT', y: 'TOP' }
      },
      { pattern: state.pattern }
    );

    set({
      tiles: result.tiles,
      quadTree: calculator.getQuadTree(),
      calculationResult: result,
      isCalculating: false
    });
  } catch (error) {
    console.error('Tile calculation failed:', error);
    set({ isCalculating: false });
  }
};

// 디바운스된 계산 함수 (Option D 리스크 #2: 500ms 대기)
const debouncedCalculation = debounce(performCalculation, DEBOUNCE_DELAY);

export const useTileStore = create<TileState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      setProjectInfo: (id, name) => set({ projectId: id, projectName: name }),

      setAreaDimensions: (width, height) => {
        set({ areaWidth: width, areaHeight: height, isCalculating: true });
        debouncedCalculation(get(), set);
      },

      setTileDimensions: (width, height) => {
        set({ tileWidth: width, tileHeight: height, isCalculating: true });
        debouncedCalculation(get(), set);
      },

      setGapSize: (gap) => {
        set({ gapSize: gap, isCalculating: true });
        debouncedCalculation(get(), set);
      },

      setPattern: (pattern) => {
        set({ pattern, isCalculating: true });
        debouncedCalculation(get(), set);
      },

      calculateTiles: () => {
        const state = get();
        set({ isCalculating: true });
        // 즉시 실행 (초기 로드 등)
        performCalculation(state, set);
      },

      setViewMode: (mode) => set({ viewMode: mode }),

      selectTile: (tileId) => set({ selectedTileId: tileId }),

      updateTileRotation: (tileId, rotation) => {
        set(state => ({
          tiles: state.tiles.map(tile =>
            tile.id === tileId
              ? { ...tile, rotation: (tile.rotation + rotation) % 360 }
              : tile
          )
        }));
      },

      reset: () => {
        if (calculator) {
          calculator.dispose();
          calculator = null;
        }
        set(initialState);
      }
    }),
    { name: 'tile-store' }
  )
);

// 선택적 exports
export const selectTiles = (state: TileState) => state.tiles;
export const selectSelectedTile = (state: TileState) =>
  state.tiles.find(t => t.id === state.selectedTileId) ?? null;
export const selectCalculationResult = (state: TileState) => state.calculationResult;
