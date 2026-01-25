import React, { useState, useCallback, useRef, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Environment } from '@react-three/drei';
import * as THREE from 'three';
import { colors, typography, spacing, borderRadius, shadows, zIndex } from '@/styles';
import { useHaptics } from '@/styles/haptics';
import type { Tile } from '@/types';

/**
 * 3D Editor View (Instagram Style)
 *
 * 기능:
 * - 전체화면 3D 캔버스
 * - 플로팅 툴바
 * - 2D/3D 뷰 전환
 * - 타일 선택/조작
 */

export type ViewMode = '2d' | '3d';
export type EditorTool = 'select' | 'pan' | 'rotate' | 'split' | 'delete';

interface EditorViewProps {
  tiles: Tile[];
  areaWidth: number;
  areaHeight: number;
  selectedTileId?: string | null;
  onTileSelect?: (tileId: string | null) => void;
  onTileSplit?: (tileId: string, count: 2 | 4) => void;
  onTileDelete?: (tileId: string) => void;
  onOpenSettings?: () => void;
}

export function EditorView({
  tiles,
  areaWidth,
  areaHeight,
  selectedTileId,
  onTileSelect,
  onTileSplit,
  onTileDelete,
  onOpenSettings,
}: EditorViewProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('3d');
  const [activeTool, setActiveTool] = useState<EditorTool>('select');
  const [showToolbar, setShowToolbar] = useState(true);
  const controlsRef = useRef<any>(null);

  const { trigger } = useHaptics();

  // 뷰 모드 전환
  const handleViewModeToggle = useCallback(() => {
    trigger('viewSwitch');
    setViewMode((prev) => (prev === '2d' ? '3d' : '2d'));
  }, [trigger]);

  // 도구 선택
  const handleToolSelect = useCallback(
    (tool: EditorTool) => {
      trigger('selection');
      setActiveTool(tool);

      // Split/Delete는 선택된 타일에 적용
      if (selectedTileId) {
        if (tool === 'split' && onTileSplit) {
          onTileSplit(selectedTileId, 2);
        } else if (tool === 'delete' && onTileDelete) {
          onTileDelete(selectedTileId);
        }
      }
    },
    [trigger, selectedTileId, onTileSplit, onTileDelete]
  );

  // 카메라 리셋
  const handleCameraReset = useCallback(() => {
    trigger('buttonTap');
    if (controlsRef.current) {
      controlsRef.current.reset();
    }
  }, [trigger]);

  // 타일 클릭 핸들러
  const handleTileClick = useCallback(
    (tileId: string) => {
      trigger('tileSelect');
      onTileSelect?.(tileId === selectedTileId ? null : tileId);
    },
    [trigger, selectedTileId, onTileSelect]
  );

  return (
    <div style={styles.container}>
      {/* 3D Canvas */}
      <Canvas
        shadows
        gl={{ antialias: true, alpha: true }}
        style={styles.canvas}
      >
        <PerspectiveCamera
          makeDefault
          position={viewMode === '3d' ? [areaWidth, areaHeight, areaWidth] : [areaWidth / 2, areaHeight * 2, 0.1]}
          fov={50}
        />

        {/* Lighting */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[areaWidth, areaHeight * 2, areaWidth]}
          intensity={0.8}
          castShadow
          shadow-mapSize={[2048, 2048]}
        />

        {/* Environment */}
        <Environment preset="city" />

        {/* Grid Helper */}
        <gridHelper
          args={[Math.max(areaWidth, areaHeight) * 1.5, 20]}
          position={[areaWidth / 2, 0, areaHeight / 2]}
        />

        {/* Tiles */}
        <TileInstances
          tiles={tiles}
          selectedTileId={selectedTileId}
          onClick={handleTileClick}
        />

        {/* Controls */}
        <OrbitControls
          ref={controlsRef}
          enableDamping
          dampingFactor={0.05}
          enablePan={activeTool === 'pan'}
          enableRotate={viewMode === '3d' && activeTool !== 'pan'}
          maxPolarAngle={viewMode === '2d' ? 0 : Math.PI / 2}
          minPolarAngle={viewMode === '2d' ? 0 : 0}
        />
      </Canvas>

      {/* Floating Toolbar */}
      {showToolbar && (
        <div style={styles.toolbar}>
          <ToolbarButton
            icon="🎯"
            label="선택"
            active={activeTool === 'select'}
            onClick={() => handleToolSelect('select')}
          />
          <ToolbarButton
            icon="✋"
            label="이동"
            active={activeTool === 'pan'}
            onClick={() => handleToolSelect('pan')}
          />
          <ToolbarButton
            icon="🔄"
            label="회전"
            active={activeTool === 'rotate'}
            onClick={() => handleToolSelect('rotate')}
          />
          <ToolbarDivider />
          <ToolbarButton
            icon="✂️"
            label="분할"
            disabled={!selectedTileId}
            onClick={() => handleToolSelect('split')}
          />
          <ToolbarButton
            icon="🗑️"
            label="삭제"
            disabled={!selectedTileId}
            onClick={() => handleToolSelect('delete')}
          />
        </div>
      )}

      {/* View Mode Toggle */}
      <button style={styles.viewToggle} onClick={handleViewModeToggle}>
        <span style={styles.viewToggleText}>
          {viewMode === '2d' ? '3D' : '2D'}
        </span>
      </button>

      {/* Camera Reset */}
      <button style={styles.cameraReset} onClick={handleCameraReset}>
        <span style={styles.cameraResetIcon}>⌂</span>
      </button>

      {/* Settings Button */}
      {onOpenSettings && (
        <button style={styles.settingsButton} onClick={onOpenSettings}>
          <span style={styles.settingsIcon}>⚙️</span>
        </button>
      )}

      {/* Selection Info */}
      {selectedTileId && (
        <div style={styles.selectionInfo}>
          <span style={styles.selectionInfoText}>
            타일 선택됨: {selectedTileId.slice(0, 8)}...
          </span>
        </div>
      )}
    </div>
  );
}

// ============================================================
// TILE INSTANCES
// ============================================================

interface TileInstancesProps {
  tiles: Tile[];
  selectedTileId?: string | null;
  onClick?: (tileId: string) => void;
}

function TileInstances({ tiles, selectedTileId, onClick }: TileInstancesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const highlightRef = useRef<THREE.Mesh>(null);

  // 기본 타일 크기 (첫 타일 기준)
  const tileSize = tiles[0] || { width: 300, height: 350, thickness: 10 };

  useEffect(() => {
    if (!meshRef.current || tiles.length === 0) return;

    const mesh = meshRef.current;
    const matrix = new THREE.Matrix4();
    const color = new THREE.Color();

    tiles.forEach((tile, index) => {
      const position = new THREE.Vector3(
        tile.x + tile.width / 2,
        tile.thickness / 2,
        tile.y + tile.height / 2
      );

      matrix.setPosition(position);
      mesh.setMatrixAt(index, matrix);

      // 색상 설정
      const isSelected = tile.id === selectedTileId;
      const isCut = tile.state === 'MODIFIED';

      if (isSelected) {
        color.setHex(0xd4ff00); // Lime
      } else if (isCut) {
        color.setHex(0xff9500); // Orange
      } else {
        color.setHex(0x4a4a4c); // Default gray
      }

      mesh.setColorAt(index, color);
    });

    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [tiles, selectedTileId]);

  // 선택된 타일 하이라이트
  useEffect(() => {
    if (!highlightRef.current) return;

    if (!selectedTileId) {
      highlightRef.current.visible = false;
      return;
    }

    const tile = tiles.find((t) => t.id === selectedTileId);
    if (!tile) {
      highlightRef.current.visible = false;
      return;
    }

    highlightRef.current.position.set(
      tile.x + tile.width / 2,
      tile.thickness + 2,
      tile.y + tile.height / 2
    );
    highlightRef.current.visible = true;
  }, [selectedTileId, tiles]);

  const handleClick = (event: any) => {
    event.stopPropagation();
    if (event.instanceId !== undefined && onClick) {
      const tile = tiles[event.instanceId];
      if (tile) {
        onClick(tile.id);
      }
    }
  };

  if (tiles.length === 0) return null;

  return (
    <group>
      <instancedMesh
        ref={meshRef}
        args={[undefined, undefined, tiles.length]}
        onClick={handleClick}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[tileSize.width, tileSize.thickness, tileSize.height]} />
        <meshStandardMaterial
          roughness={0.8}
          metalness={0.2}
          vertexColors
        />
      </instancedMesh>

      {/* Selection ring */}
      <mesh ref={highlightRef} visible={false}>
        <ringGeometry args={[Math.max(tileSize.width, tileSize.height) * 0.4, Math.max(tileSize.width, tileSize.height) * 0.45, 32]} />
        <meshBasicMaterial color={0xd4ff00} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

// ============================================================
// TOOLBAR COMPONENTS
// ============================================================

interface ToolbarButtonProps {
  icon: string;
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
}

function ToolbarButton({ icon, label, active, disabled, onClick }: ToolbarButtonProps) {
  return (
    <button
      style={{
        ...styles.toolbarButton,
        ...(active ? styles.toolbarButtonActive : {}),
        ...(disabled ? styles.toolbarButtonDisabled : {}),
      }}
      onClick={onClick}
      disabled={disabled}
      title={label}
    >
      <span style={styles.toolbarIcon}>{icon}</span>
    </button>
  );
}

function ToolbarDivider() {
  return <div style={styles.toolbarDivider} />;
}

// ============================================================
// STYLES
// ============================================================

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'relative',
    width: '100%',
    height: '100%',
    background: colors.background.primary,
    overflow: 'hidden',
  },

  canvas: {
    width: '100%',
    height: '100%',
  },

  // Floating Toolbar
  toolbar: {
    position: 'absolute',
    bottom: spacing['4xl'],
    left: '50%',
    transform: 'translateX(-50%)',
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.sm,
    background: colors.background.secondary,
    borderRadius: borderRadius['2xl'],
    boxShadow: shadows.floatingToolbar,
    zIndex: zIndex.floatingToolbar,
  },

  toolbarButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    background: 'transparent',
    border: 'none',
    borderRadius: borderRadius.md,
    cursor: 'pointer',
    transition: 'all 0.15s ease',
  },

  toolbarButtonActive: {
    background: colors.accent.limeMuted,
  },

  toolbarButtonDisabled: {
    opacity: 0.4,
    cursor: 'not-allowed',
  },

  toolbarIcon: {
    fontSize: '20px',
  },

  toolbarDivider: {
    width: '1px',
    height: '24px',
    background: colors.border.default,
    margin: `0 ${spacing.xs}`,
  },

  // View Toggle
  viewToggle: {
    position: 'absolute',
    top: spacing.xl,
    right: spacing.xl,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '56px',
    height: '56px',
    background: colors.background.secondary,
    border: 'none',
    borderRadius: borderRadius.full,
    boxShadow: shadows.md,
    cursor: 'pointer',
    zIndex: zIndex.viewToggle,
    transition: 'all 0.2s ease',
  },

  viewToggleText: {
    fontSize: typography.fontSize.bodyM,
    fontWeight: typography.fontWeight.bold,
    color: colors.accent.lime,
  },

  // Camera Reset
  cameraReset: {
    position: 'absolute',
    top: spacing.xl,
    right: `calc(${spacing.xl} + 68px)`,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    background: colors.background.secondary,
    border: 'none',
    borderRadius: borderRadius.full,
    boxShadow: shadows.md,
    cursor: 'pointer',
    zIndex: zIndex.viewToggle,
  },

  cameraResetIcon: {
    fontSize: '20px',
    color: colors.text.primary,
  },

  // Settings Button
  settingsButton: {
    position: 'absolute',
    top: spacing.xl,
    left: spacing.xl,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '48px',
    height: '48px',
    background: colors.background.secondary,
    border: 'none',
    borderRadius: borderRadius.full,
    boxShadow: shadows.md,
    cursor: 'pointer',
    zIndex: zIndex.viewToggle,
  },

  settingsIcon: {
    fontSize: '20px',
  },

  // Selection Info
  selectionInfo: {
    position: 'absolute',
    top: spacing.xl,
    left: '50%',
    transform: 'translateX(-50%)',
    padding: `${spacing.sm} ${spacing.lg}`,
    background: colors.accent.limeMuted,
    borderRadius: borderRadius.lg,
    zIndex: zIndex.viewToggle,
  },

  selectionInfoText: {
    fontSize: typography.fontSize.bodyS,
    color: colors.accent.lime,
    fontFamily: typography.fontFamily.mono,
  },
};

export default EditorView;
