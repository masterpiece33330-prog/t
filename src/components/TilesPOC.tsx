import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { HybridTileRenderer, type HybridTileRendererRef } from './3d/HybridTileRenderer';
import { TileCalculator } from '@/core/TileCalculator';
import type { Tile } from '@/types';

/**
 * PoC: 10,000 타일 + 1개 편집 테스트 (Option D)
 *
 * 전체 앱을 만들기 전에 반드시 이 PoC를 먼저 구현하여 검증하십시오.
 *
 * 통과 기준:
 * - [ ] 10,000 타일 렌더링: 초기 로딩 < 2초
 * - [ ] 360도 회전: 60 FPS 유지
 * - [ ] 타일 1개 선택: 하이라이트 표시
 * - [ ] 선택 타일 90도 회전: 즉시 반영
 * - [ ] 회전 후 다시 배치: 프레임 드롭 없음
 */

interface TilesPOCProps {
  tileCount?: number;
  onPerformanceResult?: (result: PerformanceResult) => void;
}

interface PerformanceResult {
  tileCount: number;
  loadTimeMs: number;
  avgFps: number;
  passedTests: string[];
  failedTests: string[];
}

export function TilesPOC({
  tileCount = 10000,
  onPerformanceResult
}: TilesPOCProps) {
  const rendererRef = useRef<HybridTileRendererRef>(null);
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [selectedTile, setSelectedTile] = useState<string | null>(null);
  const [loadTime, setLoadTime] = useState<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [fps, setFps] = useState<number>(0);

  // 타일 생성 및 초기화
  useEffect(() => {
    const startTime = performance.now();

    // 100x100 = 10,000 타일 생성
    const gridSize = Math.ceil(Math.sqrt(tileCount));
    const calculator = new TileCalculator();

    try {
      const result = calculator.calculate(
        {
          areaWidth: gridSize * 310, // 타일 300mm + gap 10mm
          areaHeight: gridSize * 360, // 타일 350mm + gap 10mm
          tileWidth: 300,
          tileHeight: 350,
          gapSize: 10,
          startLine: { x: 'LEFT', y: 'TOP' }
        },
        { pattern: 'STRAIGHT' }
      );

      setTiles(result.tiles.slice(0, tileCount));

      const endTime = performance.now();
      setLoadTime(endTime - startTime);
      setIsLoading(false);

      console.log(`[PoC] ${result.tiles.length} tiles generated in ${result.calculationTimeMs}ms`);
    } catch (error) {
      console.error('[PoC] Tile generation failed:', error);
      setIsLoading(false);
    }

    return () => {
      calculator.dispose();
    };
  }, [tileCount]);

  // HybridTileRenderer 초기화
  useEffect(() => {
    if (tiles.length > 0 && rendererRef.current) {
      rendererRef.current.initialize(tiles);
    }
  }, [tiles]);

  // 타일 클릭 핸들러
  const handleTileClick = useCallback((tileId: string) => {
    setSelectedTile(tileId);

    if (rendererRef.current) {
      // 이전 선택 취소
      const editingTiles = rendererRef.current.getEditingTiles();
      editingTiles.forEach(id => {
        if (id !== tileId) {
          rendererRef.current?.cancelEditing(id);
        }
      });

      // 새 타일 편집 모드
      rendererRef.current.startEditing(tileId);
    }
  }, []);

  // 90도 회전
  const handleRotate = useCallback(() => {
    if (selectedTile && rendererRef.current) {
      rendererRef.current.rotateTile(selectedTile, 90);
    }
  }, [selectedTile]);

  // 편집 완료
  const handleFinish = useCallback(() => {
    if (selectedTile && rendererRef.current) {
      rendererRef.current.finishEditing(selectedTile);
      setSelectedTile(null);
    }
  }, [selectedTile]);

  // 편집 취소
  const handleCancel = useCallback(() => {
    if (selectedTile && rendererRef.current) {
      rendererRef.current.cancelEditing(selectedTile);
      setSelectedTile(null);
    }
  }, [selectedTile]);

  if (isLoading) {
    return (
      <div style={styles.loading}>
        <p>타일 생성 중... ({tileCount.toLocaleString()}개)</p>
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* 3D 캔버스 */}
      <Canvas
        camera={{ position: [5000, 4000, 5000], fov: 75, near: 0.1, far: 100000 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          preserveDrawingBuffer: true
        }}
        style={styles.canvas}
      >
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        <HybridTileRenderer
          ref={rendererRef}
          onTileClick={handleTileClick}
          maxTiles={tileCount}
        />

        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={1000}
          maxDistance={50000}
          maxPolarAngle={Math.PI / 2}
        />

        {/* 바닥 그리드 */}
        <gridHelper args={[50000, 100, 0xcccccc, 0xeeeeee]} />

        {/* FPS 카운터 */}
        <FPSCounter onFpsUpdate={setFps} />
      </Canvas>

      {/* 정보 패널 */}
      <div style={styles.infoPanel}>
        <h3 style={styles.title}>PoC 테스트</h3>
        <div style={styles.stats}>
          <p>타일 수: {tiles.length.toLocaleString()}</p>
          <p>로딩 시간: {loadTime.toFixed(0)}ms</p>
          <p>FPS: {fps}</p>
        </div>

        {/* 통과 기준 체크리스트 */}
        <div style={styles.checklist}>
          <h4>통과 기준</h4>
          <CheckItem
            label="초기 로딩 < 2초"
            passed={loadTime < 2000}
          />
          <CheckItem
            label="60 FPS 유지"
            passed={fps >= 55}
          />
          <CheckItem
            label="타일 선택 가능"
            passed={selectedTile !== null}
          />
        </div>

        {/* 편집 컨트롤 */}
        {selectedTile && (
          <div style={styles.editPanel}>
            <p style={styles.selectedLabel}>선택된 타일: {selectedTile.slice(0, 8)}...</p>
            <div style={styles.buttonGroup}>
              <button style={styles.button} onClick={handleRotate}>
                90도 회전
              </button>
              <button style={styles.buttonSuccess} onClick={handleFinish}>
                완료
              </button>
              <button style={styles.buttonCancel} onClick={handleCancel}>
                취소
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * FPS 카운터 컴포넌트
 */
function FPSCounter({ onFpsUpdate }: { onFpsUpdate: (fps: number) => void }) {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  React.useEffect(() => {
    let animationId: number;

    const updateFps = () => {
      frameCount.current++;
      const now = performance.now();
      const elapsed = now - lastTime.current;

      if (elapsed >= 1000) {
        const fps = Math.round((frameCount.current * 1000) / elapsed);
        onFpsUpdate(fps);
        frameCount.current = 0;
        lastTime.current = now;
      }

      animationId = requestAnimationFrame(updateFps);
    };

    animationId = requestAnimationFrame(updateFps);

    return () => {
      cancelAnimationFrame(animationId);
    };
  }, [onFpsUpdate]);

  return null;
}

/**
 * 체크리스트 아이템
 */
function CheckItem({ label, passed }: { label: string; passed: boolean }) {
  return (
    <div style={styles.checkItem}>
      <span style={passed ? styles.checkPassed : styles.checkFailed}>
        {passed ? '✓' : '✗'}
      </span>
      <span>{label}</span>
    </div>
  );
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  container: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    position: 'relative'
  },
  canvas: {
    flex: 1
  },
  loading: {
    width: '100vw',
    height: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '18px'
  },
  infoPanel: {
    position: 'absolute',
    top: 20,
    left: 20,
    background: 'rgba(255, 255, 255, 0.95)',
    padding: '16px',
    borderRadius: '8px',
    boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
    minWidth: '250px'
  },
  title: {
    margin: '0 0 12px 0',
    fontSize: '18px',
    fontWeight: 'bold'
  },
  stats: {
    marginBottom: '16px',
    fontSize: '14px',
    lineHeight: '1.6'
  },
  checklist: {
    marginBottom: '16px'
  },
  checkItem: {
    display: 'flex',
    alignItems: 'center',
    gap: '8px',
    marginBottom: '4px',
    fontSize: '14px'
  },
  checkPassed: {
    color: '#22c55e',
    fontWeight: 'bold'
  },
  checkFailed: {
    color: '#ef4444',
    fontWeight: 'bold'
  },
  editPanel: {
    borderTop: '1px solid #eee',
    paddingTop: '12px'
  },
  selectedLabel: {
    fontSize: '12px',
    color: '#666',
    marginBottom: '8px'
  },
  buttonGroup: {
    display: 'flex',
    gap: '8px'
  },
  button: {
    padding: '8px 16px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  buttonSuccess: {
    padding: '8px 16px',
    background: '#22c55e',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  buttonCancel: {
    padding: '8px 16px',
    background: '#6b7280',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '14px'
  }
};

export default TilesPOC;
