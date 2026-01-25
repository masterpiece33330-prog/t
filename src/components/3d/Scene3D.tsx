import React, { useRef, useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera } from '@react-three/drei';
import * as THREE from 'three';
import type { Tile, Scene3DConfig } from '@/types';

/**
 * 3D 뷰 시스템 (Option A: Three.js 기반)
 *
 * 성능 기준:
 * - 1,000 타일 + 회전: 60 FPS 필수
 * - 5,000 타일 + 회전: 45 FPS 필수
 * - 10,000 타일 + 회전: 30 FPS 권장
 *
 * 금지 행위:
 * - ❌ 기존 명세의 convert2Dto3D 사용 (2.5D 가짜)
 * - ❌ 각 타일마다 Mesh 생성 (Draw Call 폭발)
 * - ❌ 뷰 전환마다 Scene 재생성 (메모리 누수)
 * - ❌ 그림자 활성화 (5,000+ 타일에서 렌더링 비용 10배)
 */

interface Scene3DProps {
  tiles: Tile[];
  config: Partial<Scene3DConfig>;
  onTileClick?: (tileId: string) => void;
  selectedTileId?: string | null;
}

// 기본 3D 씬 설정
const DEFAULT_CONFIG: Scene3DConfig = {
  room: {
    width: 5000,
    depth: 5000,
    height: 3000
  },
  camera: {
    fov: 75,
    initialPosition: { x: 5000, y: 4000, z: 5000 },
    initialTarget: { x: 0, y: 0, z: 0 }
  },
  lighting: {
    ambient: {
      color: 0xffffff,
      intensity: 0.6
    },
    directional: {
      color: 0xffffff,
      intensity: 0.8,
      position: { x: 10, y: 10, z: 5 },
      castShadow: false // 성능을 위해 비활성화
    }
  },
  surfaces: {
    floor: { tiles: [], pattern: 'STRAIGHT', material: { color: 0xe8e8e8, roughness: 0.8, metalness: 0.2 }, visible: true },
    wall1: { tiles: [], pattern: 'STRAIGHT', material: { color: 0xf0f0f0, roughness: 0.9, metalness: 0.1 }, visible: true },
    wall2: { tiles: [], pattern: 'STRAIGHT', material: { color: 0xf0f0f0, roughness: 0.9, metalness: 0.1 }, visible: true },
    wall3: { tiles: [], pattern: 'STRAIGHT', material: { color: 0xf0f0f0, roughness: 0.9, metalness: 0.1 }, visible: true },
    wall4: { tiles: [], pattern: 'STRAIGHT', material: { color: 0xf0f0f0, roughness: 0.9, metalness: 0.1 }, visible: true }
  }
};

/**
 * InstancedMesh 기반 타일 렌더러 (Option A 4.3)
 *
 * 단일 Draw Call로 최대 10,000개 타일 렌더링
 */
interface TileInstancesProps {
  tiles: Tile[];
  selectedTileId?: string | null;
  onTileClick?: (tileId: string) => void;
}

function TileInstances({ tiles, selectedTileId, onTileClick }: TileInstancesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const highlightRef = useRef<THREE.Mesh>(null);

  // 타일 ID -> 인덱스 매핑
  const tileIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    tiles.forEach((tile, index) => {
      map.set(tile.id, index);
    });
    return map;
  }, [tiles]);

  // 인덱스 -> 타일 ID 매핑 (클릭 이벤트용)
  const indexTileMap = useMemo(() => {
    const map = new Map<number, string>();
    tiles.forEach((tile, index) => {
      map.set(index, tile.id);
    });
    return map;
  }, [tiles]);

  // 재질 생성
  const tileMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xe8e8e8,
        roughness: 0.8,
        metalness: 0.2
      }),
    []
  );

  const highlightMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0x4a90d9,
        roughness: 0.6,
        metalness: 0.3,
        emissive: 0x2a5090,
        emissiveIntensity: 0.3
      }),
    []
  );

  // 지오메트리 (기본 300x10x350mm 타일)
  const geometry = useMemo(() => {
    // 첫 번째 타일 기준으로 지오메트리 생성
    if (tiles.length === 0) {
      return new THREE.BoxGeometry(300, 10, 350);
    }
    return new THREE.BoxGeometry(tiles[0].width, tiles[0].thickness, tiles[0].height);
  }, [tiles]);

  // 인스턴스 매트릭스 업데이트
  useEffect(() => {
    if (!meshRef.current || tiles.length === 0) return;

    const mesh = meshRef.current;
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3();
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);

    tiles.forEach((tile, index) => {
      position.set(tile.x + tile.width / 2, tile.z + tile.thickness / 2, tile.y + tile.height / 2);

      // 회전 적용 (Y축 기준, 라디안으로 변환)
      const euler = new THREE.Euler(0, (tile.rotation * Math.PI) / 180, 0);
      rotation.setFromEuler(euler);

      // 크기 조정 (기본 타일 대비 비율)
      if (tiles[0]) {
        scale.set(
          tile.width / tiles[0].width,
          tile.thickness / tiles[0].thickness,
          tile.height / tiles[0].height
        );
      }

      matrix.compose(position, rotation, scale);
      mesh.setMatrixAt(index, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  }, [tiles]);

  // 선택된 타일 하이라이트 업데이트
  useEffect(() => {
    if (!highlightRef.current || !selectedTileId) {
      if (highlightRef.current) {
        highlightRef.current.visible = false;
      }
      return;
    }

    const tileIndex = tileIndexMap.get(selectedTileId);
    if (tileIndex === undefined) {
      highlightRef.current.visible = false;
      return;
    }

    const tile = tiles[tileIndex];
    highlightRef.current.position.set(
      tile.x + tile.width / 2,
      tile.z + tile.thickness / 2 + 0.5, // 살짝 위에 (Z-fighting 방지)
      tile.y + tile.height / 2
    );
    highlightRef.current.rotation.y = (tile.rotation * Math.PI) / 180;
    highlightRef.current.scale.set(
      tile.width / (tiles[0]?.width ?? 300),
      1.1,
      tile.height / (tiles[0]?.height ?? 350)
    );
    highlightRef.current.visible = true;
  }, [selectedTileId, tileIndexMap, tiles]);

  // 클릭 핸들러
  const handleClick = (event: THREE.Event) => {
    if (!onTileClick) return;

    const intersection = event as unknown as { instanceId?: number };
    if (intersection.instanceId !== undefined) {
      const tileId = indexTileMap.get(intersection.instanceId);
      if (tileId) {
        onTileClick(tileId);
      }
    }
  };

  if (tiles.length === 0) return null;

  return (
    <>
      <instancedMesh
        ref={meshRef}
        args={[geometry, tileMaterial, Math.min(tiles.length, 10000)]}
        onClick={handleClick}
        frustumCulled={true}
      />
      <mesh
        ref={highlightRef}
        geometry={geometry}
        material={highlightMaterial}
        visible={false}
      />
    </>
  );
}

/**
 * 조명 설정 컴포넌트
 */
interface LightingProps {
  config: Scene3DConfig['lighting'];
}

function Lighting({ config }: LightingProps) {
  return (
    <>
      <ambientLight
        color={config.ambient.color}
        intensity={config.ambient.intensity}
      />
      <directionalLight
        color={config.directional.color}
        intensity={config.directional.intensity}
        position={[
          config.directional.position.x,
          config.directional.position.y,
          config.directional.position.z
        ]}
        castShadow={config.directional.castShadow}
      />
    </>
  );
}

/**
 * 바닥 그리드 (보조선)
 */
interface FloorGridProps {
  width: number;
  depth: number;
}

function FloorGrid({ width, depth }: FloorGridProps) {
  return (
    <gridHelper
      args={[Math.max(width, depth), 50, 0xcccccc, 0xeeeeee]}
      position={[width / 2, 0, depth / 2]}
      rotation={[0, 0, 0]}
    />
  );
}

/**
 * WebGL Context Lost 처리 훅
 */
function useContextLostHandler() {
  const { gl } = useThree();

  useEffect(() => {
    const canvas = gl.domElement;

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      console.warn('WebGL context lost. Attempting recovery...');
    };

    const handleContextRestored = () => {
      console.log('WebGL context restored.');
    };

    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    return () => {
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
    };
  }, [gl]);
}

/**
 * FPS 모니터링 훅 (디버깅용)
 */
function useFPSMonitor(enabled = false) {
  const frameCount = useRef(0);
  const lastTime = useRef(performance.now());

  useFrame(() => {
    if (!enabled) return;

    frameCount.current++;
    const now = performance.now();
    const elapsed = now - lastTime.current;

    if (elapsed >= 1000) {
      const fps = Math.round((frameCount.current * 1000) / elapsed);
      console.log(`FPS: ${fps}`);
      frameCount.current = 0;
      lastTime.current = now;
    }
  });
}

/**
 * 씬 내부 컴포넌트
 */
interface SceneContentProps {
  tiles: Tile[];
  config: Scene3DConfig;
  onTileClick?: (tileId: string) => void;
  selectedTileId?: string | null;
  debugMode?: boolean;
}

function SceneContent({
  tiles,
  config,
  onTileClick,
  selectedTileId,
  debugMode = false
}: SceneContentProps) {
  useContextLostHandler();
  useFPSMonitor(debugMode);

  return (
    <>
      <Lighting config={config.lighting} />
      <FloorGrid width={config.room.width} depth={config.room.depth} />
      <TileInstances
        tiles={tiles}
        selectedTileId={selectedTileId}
        onTileClick={onTileClick}
      />
    </>
  );
}

/**
 * 메인 3D 씬 컴포넌트
 */
export function Scene3D({
  tiles,
  config: partialConfig,
  onTileClick,
  selectedTileId
}: Scene3DProps) {
  const config = useMemo(
    () => ({
      ...DEFAULT_CONFIG,
      ...partialConfig,
      room: { ...DEFAULT_CONFIG.room, ...partialConfig?.room },
      camera: { ...DEFAULT_CONFIG.camera, ...partialConfig?.camera },
      lighting: {
        ...DEFAULT_CONFIG.lighting,
        ...partialConfig?.lighting,
        ambient: { ...DEFAULT_CONFIG.lighting.ambient, ...partialConfig?.lighting?.ambient },
        directional: { ...DEFAULT_CONFIG.lighting.directional, ...partialConfig?.lighting?.directional }
      }
    }),
    [partialConfig]
  );

  return (
    <Canvas
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        // WebGL Context 재사용 (뷰 전환 시 새로 생성 금지)
        preserveDrawingBuffer: true
      }}
      style={{ width: '100%', height: '100%' }}
    >
      <PerspectiveCamera
        makeDefault
        fov={config.camera.fov}
        near={0.1}
        far={100000}
        position={[
          config.camera.initialPosition.x,
          config.camera.initialPosition.y,
          config.camera.initialPosition.z
        ]}
      />

      {/* OrbitControls (Option A 4.4) */}
      <OrbitControls
        enableDamping={true}
        dampingFactor={0.05}
        minDistance={1000}
        maxDistance={15000}
        maxPolarAngle={Math.PI / 2} // 바닥 밑으로 못가게
        enablePan={true}
        panSpeed={0.5}
        rotateSpeed={0.5}
        target={[
          config.camera.initialTarget.x,
          config.camera.initialTarget.y,
          config.camera.initialTarget.z
        ]}
      />

      <SceneContent
        tiles={tiles}
        config={config}
        onTileClick={onTileClick}
        selectedTileId={selectedTileId}
      />
    </Canvas>
  );
}

export default Scene3D;
