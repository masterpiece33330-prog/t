import React, { useCallback, useEffect } from 'react';
import { useTileStore } from '@/store/useTileStore';
import { Scene3D } from './3d/Scene3D';

/**
 * 2D/3D 뷰 전환 컴포넌트 (Option A 4.6)
 */

export function TileViewer() {
  const {
    tiles,
    viewMode,
    setViewMode,
    selectedTileId,
    selectTile,
    areaWidth,
    areaHeight,
    calculationResult,
    isCalculating
  } = useTileStore();

  // 뷰 모드 전환
  const toggleViewMode = useCallback(() => {
    setViewMode(viewMode === '2D' ? '3D' : '2D');
  }, [viewMode, setViewMode]);

  // 타일 클릭 핸들러
  const handleTileClick = useCallback(
    (tileId: string) => {
      selectTile(selectedTileId === tileId ? null : tileId);
    },
    [selectTile, selectedTileId]
  );

  return (
    <div style={styles.container}>
      {/* 상단 툴바 */}
      <div style={styles.toolbar}>
        <button
          style={styles.viewToggle}
          onClick={toggleViewMode}
        >
          {viewMode === '2D' ? '3D 보기' : '2D 보기'}
        </button>

        {calculationResult && (
          <div style={styles.stats}>
            <span>타일: {calculationResult.totalTiles}개</span>
            <span>계산: {calculationResult.calculationTimeMs}ms</span>
            <span>손실: {calculationResult.wastePercentage}%</span>
          </div>
        )}

        {isCalculating && <span style={styles.loading}>계산 중...</span>}
      </div>

      {/* 뷰 영역 */}
      <div style={styles.viewArea}>
        {viewMode === '2D' ? (
          <TileGrid2D
            tiles={tiles}
            areaWidth={areaWidth}
            areaHeight={areaHeight}
            selectedTileId={selectedTileId}
            onTileClick={handleTileClick}
          />
        ) : (
          <Scene3D
            tiles={tiles}
            config={{
              room: {
                width: areaWidth,
                depth: areaHeight,
                height: 3000
              }
            }}
            selectedTileId={selectedTileId}
            onTileClick={handleTileClick}
          />
        )}
      </div>
    </div>
  );
}

/**
 * 2D 타일 그리드 컴포넌트
 */
interface TileGrid2DProps {
  tiles: Array<{
    id: string;
    x: number;
    y: number;
    width: number;
    height: number;
    rotation: number;
    type: string;
  }>;
  areaWidth: number;
  areaHeight: number;
  selectedTileId: string | null;
  onTileClick: (tileId: string) => void;
}

function TileGrid2D({
  tiles,
  areaWidth,
  areaHeight,
  selectedTileId,
  onTileClick
}: TileGrid2DProps) {
  // 스케일 계산 (뷰포트에 맞추기)
  const scale = Math.min(800 / areaWidth, 600 / areaHeight);

  return (
    <div style={styles.grid2D}>
      <svg
        width={areaWidth * scale}
        height={areaHeight * scale}
        viewBox={`0 0 ${areaWidth} ${areaHeight}`}
        style={styles.svg}
      >
        {/* 배경 */}
        <rect
          x={0}
          y={0}
          width={areaWidth}
          height={areaHeight}
          fill="#f5f5f5"
          stroke="#ccc"
        />

        {/* 타일 렌더링 */}
        {tiles.map(tile => (
          <g
            key={tile.id}
            transform={`translate(${tile.x + tile.width / 2}, ${tile.y + tile.height / 2}) rotate(${tile.rotation})`}
            onClick={() => onTileClick(tile.id)}
            style={{ cursor: 'pointer' }}
          >
            <rect
              x={-tile.width / 2}
              y={-tile.height / 2}
              width={tile.width}
              height={tile.height}
              fill={selectedTileId === tile.id ? '#4a90d9' : '#e8e8e8'}
              stroke={selectedTileId === tile.id ? '#2563eb' : '#999'}
              strokeWidth={selectedTileId === tile.id ? 3 : 1}
            />
          </g>
        ))}
      </svg>

      {/* 범례 */}
      <div style={styles.legend}>
        <span>
          <span style={{ ...styles.legendBox, background: '#e8e8e8' }} />
          일반 타일
        </span>
        <span>
          <span style={{ ...styles.legendBox, background: '#4a90d9' }} />
          선택됨
        </span>
      </div>
    </div>
  );
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    background: '#fff'
  },
  toolbar: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '12px 16px',
    borderBottom: '1px solid #eee',
    background: '#fafafa'
  },
  viewToggle: {
    padding: '8px 16px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500
  },
  stats: {
    display: 'flex',
    gap: '16px',
    fontSize: '14px',
    color: '#666'
  },
  loading: {
    color: '#f59e0b',
    fontSize: '14px'
  },
  viewArea: {
    flex: 1,
    overflow: 'hidden'
  },
  grid2D: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    height: '100%',
    padding: '20px'
  },
  svg: {
    border: '1px solid #ddd',
    borderRadius: '4px',
    background: '#fff'
  },
  legend: {
    display: 'flex',
    gap: '16px',
    marginTop: '12px',
    fontSize: '12px',
    color: '#666'
  },
  legendBox: {
    display: 'inline-block',
    width: '12px',
    height: '12px',
    marginRight: '4px',
    border: '1px solid #999',
    verticalAlign: 'middle'
  }
};

export default TileViewer;
