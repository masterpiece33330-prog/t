import React, { useEffect, useState } from 'react';
import { useTileStore } from './store/useTileStore';
import TileViewer from './components/TileViewer';
import TilesPOC from './components/TilesPOC';

/**
 * TILE SET UP 메인 앱
 *
 * 기능:
 * - 타일 물량 산출 (Ch 1)
 * - 패턴 적용 (Ch 3)
 * - 2D/3D 뷰 전환 (Ch 4)
 * - 프로젝트 저장/불러오기 (Ch 6)
 */

type AppMode = 'app' | 'poc';

function App() {
  const [mode, setMode] = useState<AppMode>('app');
  const {
    projectName,
    areaWidth,
    areaHeight,
    tileWidth,
    tileHeight,
    gapSize,
    pattern,
    setAreaDimensions,
    setTileDimensions,
    setGapSize,
    setPattern,
    calculateTiles
  } = useTileStore();

  // 초기 계산
  useEffect(() => {
    calculateTiles();
  }, []);

  // PoC 모드
  if (mode === 'poc') {
    return (
      <div style={styles.container}>
        <button
          style={styles.modeButton}
          onClick={() => setMode('app')}
        >
          ← 앱으로 돌아가기
        </button>
        <TilesPOC tileCount={10000} />
      </div>
    );
  }

  return (
    <div style={styles.container}>
      {/* 헤더 */}
      <header style={styles.header}>
        <h1 style={styles.title}>TILE SET UP</h1>
        <p style={styles.subtitle}>{projectName}</p>
        <button
          style={styles.pocButton}
          onClick={() => setMode('poc')}
        >
          PoC 테스트
        </button>
      </header>

      <div style={styles.main}>
        {/* 사이드바: 설정 패널 */}
        <aside style={styles.sidebar}>
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>면적 설정</h3>
            <div style={styles.inputGroup}>
              <label style={styles.label}>
                가로 (mm)
                <input
                  type="number"
                  value={areaWidth}
                  onChange={e => setAreaDimensions(Number(e.target.value), areaHeight)}
                  style={styles.input}
                  min={100}
                  max={99999999}
                />
              </label>
              <label style={styles.label}>
                세로 (mm)
                <input
                  type="number"
                  value={areaHeight}
                  onChange={e => setAreaDimensions(areaWidth, Number(e.target.value))}
                  style={styles.input}
                  min={100}
                  max={99999999}
                />
              </label>
            </div>
          </section>

          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>타일 설정</h3>
            <div style={styles.inputGroup}>
              <label style={styles.label}>
                타일 가로 (mm)
                <input
                  type="number"
                  value={tileWidth}
                  onChange={e => setTileDimensions(Number(e.target.value), tileHeight)}
                  style={styles.input}
                  min={10}
                  max={9999}
                />
              </label>
              <label style={styles.label}>
                타일 세로 (mm)
                <input
                  type="number"
                  value={tileHeight}
                  onChange={e => setTileDimensions(tileWidth, Number(e.target.value))}
                  style={styles.input}
                  min={10}
                  max={9999}
                />
              </label>
              <label style={styles.label}>
                줄눈 (mm)
                <input
                  type="number"
                  value={gapSize}
                  onChange={e => setGapSize(Number(e.target.value))}
                  style={styles.input}
                  min={0}
                  max={50}
                  step={0.1}
                />
              </label>
            </div>
          </section>

          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>패턴</h3>
            <select
              value={pattern}
              onChange={e => setPattern(e.target.value as any)}
              style={styles.select}
            >
              <option value="STRAIGHT">직선 배치</option>
              <option value="BRICK">벽돌 패턴</option>
              <option value="HERRINGBONE">헤링본</option>
              <option value="DIAGONAL">대각선</option>
              <option value="RANDOM">랜덤</option>
            </select>
          </section>
        </aside>

        {/* 메인: 뷰어 */}
        <main style={styles.viewer}>
          <TileViewer />
        </main>
      </div>
    </div>
  );
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    gap: '16px',
    padding: '12px 20px',
    background: '#1e293b',
    color: 'white'
  },
  title: {
    margin: 0,
    fontSize: '20px',
    fontWeight: 'bold'
  },
  subtitle: {
    margin: 0,
    fontSize: '14px',
    color: '#94a3b8',
    flex: 1
  },
  pocButton: {
    padding: '6px 12px',
    background: '#f59e0b',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '12px'
  },
  modeButton: {
    position: 'absolute',
    top: '10px',
    right: '10px',
    padding: '8px 16px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    zIndex: 1000
  },
  main: {
    display: 'flex',
    flex: 1,
    overflow: 'hidden'
  },
  sidebar: {
    width: '280px',
    padding: '16px',
    background: '#f8fafc',
    borderRight: '1px solid #e2e8f0',
    overflowY: 'auto'
  },
  section: {
    marginBottom: '24px'
  },
  sectionTitle: {
    margin: '0 0 12px 0',
    fontSize: '14px',
    fontWeight: 600,
    color: '#334155'
  },
  inputGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px'
  },
  label: {
    display: 'flex',
    flexDirection: 'column',
    gap: '4px',
    fontSize: '12px',
    color: '#64748b'
  },
  input: {
    padding: '8px 10px',
    border: '1px solid #cbd5e1',
    borderRadius: '4px',
    fontSize: '14px'
  },
  select: {
    padding: '8px 10px',
    border: '1px solid #cbd5e1',
    borderRadius: '4px',
    fontSize: '14px',
    width: '100%'
  },
  viewer: {
    flex: 1,
    overflow: 'hidden'
  }
};

export default App;
