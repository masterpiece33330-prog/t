import React, { useRef, useEffect, useMemo } from 'react';
import * as THREE from 'three';
import type { Tile } from '@/types';

/**
 * 벽면 타일 시스템 (Option A 4.2)
 *
 * 씬 계층 구조:
 * RoomGroup (THREE.Group)
 *   ├─ FloorMesh (바닥)
 *   ├─ Wall1Mesh (전면 벽)
 *   ├─ Wall2Mesh (후면 벽)
 *   ├─ Wall3Mesh (좌측 벽)
 *   └─ Wall4Mesh (우측 벽)
 */

export type SurfaceType = 'floor' | 'wall1' | 'wall2' | 'wall3' | 'wall4';

interface SurfaceConfig {
  type: SurfaceType;
  tiles: Tile[];
  visible: boolean;
  color?: number;
}

interface RoomDimensions {
  width: number;   // X축 (mm)
  depth: number;   // Z축 (mm)
  height: number;  // Y축 (mm)
}

interface WallSurfacesProps {
  room: RoomDimensions;
  surfaces: SurfaceConfig[];
  onTileClick?: (tileId: string, surface: SurfaceType) => void;
  selectedTileId?: string | null;
}

// 기본 재질
const DEFAULT_TILE_COLOR = 0xe8e8e8;
const HIGHLIGHT_COLOR = 0x4a90d9;

/**
 * 벽면/바닥 메시 생성 헬퍼
 */
function createSurfaceMesh(
  surface: SurfaceType,
  room: RoomDimensions
): { position: THREE.Vector3; rotation: THREE.Euler; size: [number, number] } {
  const { width, depth, height } = room;

  switch (surface) {
    case 'floor':
      return {
        position: new THREE.Vector3(width / 2, 0, depth / 2),
        rotation: new THREE.Euler(-Math.PI / 2, 0, 0),
        size: [width, depth]
      };

    case 'wall1': // 전면 (Z = 0)
      return {
        position: new THREE.Vector3(width / 2, height / 2, 0),
        rotation: new THREE.Euler(0, 0, 0),
        size: [width, height]
      };

    case 'wall2': // 후면 (Z = depth)
      return {
        position: new THREE.Vector3(width / 2, height / 2, depth),
        rotation: new THREE.Euler(0, Math.PI, 0),
        size: [width, height]
      };

    case 'wall3': // 좌측 (X = 0)
      return {
        position: new THREE.Vector3(0, height / 2, depth / 2),
        rotation: new THREE.Euler(0, Math.PI / 2, 0),
        size: [depth, height]
      };

    case 'wall4': // 우측 (X = width)
      return {
        position: new THREE.Vector3(width, height / 2, depth / 2),
        rotation: new THREE.Euler(0, -Math.PI / 2, 0),
        size: [depth, height]
      };
  }
}

/**
 * 2D 타일 좌표를 3D 표면 좌표로 변환
 */
function convertTileTo3DPosition(
  tile: Tile,
  surface: SurfaceType,
  room: RoomDimensions
): THREE.Vector3 {
  const { width, depth, height } = room;

  switch (surface) {
    case 'floor':
      // 바닥: X-Z 평면, Y = 타일 두께/2
      return new THREE.Vector3(
        tile.x + tile.width / 2,
        tile.thickness / 2,
        tile.y + tile.height / 2
      );

    case 'wall1': // 전면: X-Y 평면, Z = 타일 두께/2
      return new THREE.Vector3(
        tile.x + tile.width / 2,
        tile.y + tile.height / 2,
        tile.thickness / 2
      );

    case 'wall2': // 후면: X-Y 평면, Z = depth - 타일 두께/2
      return new THREE.Vector3(
        width - (tile.x + tile.width / 2),
        tile.y + tile.height / 2,
        depth - tile.thickness / 2
      );

    case 'wall3': // 좌측: Z-Y 평면, X = 타일 두께/2
      return new THREE.Vector3(
        tile.thickness / 2,
        tile.y + tile.height / 2,
        tile.x + tile.width / 2
      );

    case 'wall4': // 우측: Z-Y 평면, X = width - 타일 두께/2
      return new THREE.Vector3(
        width - tile.thickness / 2,
        tile.y + tile.height / 2,
        depth - (tile.x + tile.width / 2)
      );
  }
}

/**
 * 표면별 타일 회전값 반환
 */
function getSurfaceRotation(surface: SurfaceType): THREE.Euler {
  switch (surface) {
    case 'floor':
      return new THREE.Euler(0, 0, 0);
    case 'wall1':
      return new THREE.Euler(Math.PI / 2, 0, 0);
    case 'wall2':
      return new THREE.Euler(Math.PI / 2, Math.PI, 0);
    case 'wall3':
      return new THREE.Euler(Math.PI / 2, Math.PI / 2, 0);
    case 'wall4':
      return new THREE.Euler(Math.PI / 2, -Math.PI / 2, 0);
  }
}

/**
 * 단일 표면의 InstancedMesh 컴포넌트
 */
interface SurfaceInstancesProps {
  surface: SurfaceType;
  tiles: Tile[];
  room: RoomDimensions;
  visible: boolean;
  color?: number;
  selectedTileId?: string | null;
  onTileClick?: (tileId: string) => void;
}

function SurfaceInstances({
  surface,
  tiles,
  room,
  visible,
  color = DEFAULT_TILE_COLOR,
  selectedTileId,
  onTileClick
}: SurfaceInstancesProps) {
  const meshRef = useRef<THREE.InstancedMesh>(null);
  const highlightRef = useRef<THREE.Mesh>(null);

  // 타일 ID -> 인덱스 매핑
  const tileIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    tiles.forEach((tile, index) => map.set(tile.id, index));
    return map;
  }, [tiles]);

  // 기본 타일 지오메트리 (300x10x350mm)
  const geometry = useMemo(() => {
    if (tiles.length === 0) return new THREE.BoxGeometry(300, 10, 350);
    return new THREE.BoxGeometry(
      tiles[0].width,
      tiles[0].thickness,
      tiles[0].height
    );
  }, [tiles]);

  // 재질
  const material = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color,
        roughness: 0.8,
        metalness: 0.2
      }),
    [color]
  );

  const highlightMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: HIGHLIGHT_COLOR,
        roughness: 0.6,
        metalness: 0.3,
        emissive: 0x2a5090,
        emissiveIntensity: 0.3
      }),
    []
  );

  // 타일 위치 업데이트
  useEffect(() => {
    if (!meshRef.current || tiles.length === 0) return;

    const mesh = meshRef.current;
    const matrix = new THREE.Matrix4();
    const surfaceRotation = getSurfaceRotation(surface);

    tiles.forEach((tile, index) => {
      const position = convertTileTo3DPosition(tile, surface, room);
      const rotation = new THREE.Quaternion().setFromEuler(
        new THREE.Euler(
          surfaceRotation.x,
          surfaceRotation.y + (tile.rotation * Math.PI) / 180,
          surfaceRotation.z
        )
      );

      matrix.compose(position, rotation, new THREE.Vector3(1, 1, 1));
      mesh.setMatrixAt(index, matrix);
    });

    mesh.instanceMatrix.needsUpdate = true;
  }, [tiles, surface, room]);

  // 선택 타일 하이라이트
  useEffect(() => {
    if (!highlightRef.current) return;

    if (!selectedTileId) {
      highlightRef.current.visible = false;
      return;
    }

    const tileIndex = tileIndexMap.get(selectedTileId);
    if (tileIndex === undefined) {
      highlightRef.current.visible = false;
      return;
    }

    const tile = tiles[tileIndex];
    const position = convertTileTo3DPosition(tile, surface, room);
    const surfaceRotation = getSurfaceRotation(surface);

    highlightRef.current.position.copy(position);
    highlightRef.current.position.y += 1; // Z-fighting 방지
    highlightRef.current.rotation.copy(surfaceRotation);
    highlightRef.current.visible = true;
  }, [selectedTileId, tiles, surface, room, tileIndexMap]);

  const handleClick = (event: THREE.Event) => {
    if (!onTileClick) return;

    const intersection = event as unknown as { instanceId?: number };
    if (intersection.instanceId !== undefined) {
      const tile = tiles[intersection.instanceId];
      if (tile) {
        onTileClick(tile.id);
      }
    }
  };

  if (!visible || tiles.length === 0) return null;

  return (
    <group name={`surface-${surface}`}>
      <instancedMesh
        ref={meshRef}
        args={[geometry, material, tiles.length]}
        onClick={handleClick}
        frustumCulled={true}
      />
      <mesh
        ref={highlightRef}
        geometry={geometry}
        material={highlightMaterial}
        visible={false}
      />
    </group>
  );
}

/**
 * 방 벽면 배경 (타일 뒤 벽)
 */
interface RoomBackgroundProps {
  room: RoomDimensions;
  showFloor?: boolean;
  showWalls?: boolean;
}

export function RoomBackground({
  room,
  showFloor = true,
  showWalls = true
}: RoomBackgroundProps) {
  const wallMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: 0xf5f5f5,
        roughness: 0.9,
        metalness: 0.1,
        side: THREE.DoubleSide
      }),
    []
  );

  const { width, depth, height } = room;

  return (
    <group name="room-background">
      {/* 바닥 배경 */}
      {showFloor && (
        <mesh
          position={[width / 2, -1, depth / 2]}
          rotation={[-Math.PI / 2, 0, 0]}
        >
          <planeGeometry args={[width, depth]} />
          <meshStandardMaterial color={0xe0e0e0} roughness={0.9} />
        </mesh>
      )}

      {/* 벽 배경 */}
      {showWalls && (
        <>
          {/* 전면 벽 */}
          <mesh position={[width / 2, height / 2, -10]}>
            <planeGeometry args={[width, height]} />
            <primitive object={wallMaterial} />
          </mesh>

          {/* 좌측 벽 */}
          <mesh
            position={[-10, height / 2, depth / 2]}
            rotation={[0, Math.PI / 2, 0]}
          >
            <planeGeometry args={[depth, height]} />
            <primitive object={wallMaterial} />
          </mesh>
        </>
      )}
    </group>
  );
}

/**
 * 전체 벽면 시스템 컴포넌트
 */
export function WallSurfaces({
  room,
  surfaces,
  onTileClick,
  selectedTileId
}: WallSurfacesProps) {
  return (
    <group name="wall-surfaces">
      <RoomBackground room={room} />

      {surfaces.map(surface => (
        <SurfaceInstances
          key={surface.type}
          surface={surface.type}
          tiles={surface.tiles}
          room={room}
          visible={surface.visible}
          color={surface.color}
          selectedTileId={selectedTileId}
          onTileClick={
            onTileClick
              ? (tileId: string) => onTileClick(tileId, surface.type)
              : undefined
          }
        />
      ))}
    </group>
  );
}

export default WallSurfaces;
