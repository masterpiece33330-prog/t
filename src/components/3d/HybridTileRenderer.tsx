import React, {
  useRef,
  useEffect,
  useMemo,
  useState,
  forwardRef,
  useImperativeHandle
} from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { Tile, TileState, TileRenderState } from '@/types';

/**
 * HybridTileRenderer (Option D - 리스크 #1 해결)
 *
 * 문제:
 * - InstancedMesh는 10,000개 타일을 단일 Draw Call로 렌더링
 * - 하지만 개별 타일 회전/분할(기획안 Ch7 19, 20번 기능)이 불가능
 *
 * 해결책:
 * - 타일 상태를 3가지로 분류: STATIC / EDITING / MODIFIED
 * - STATIC: InstancedMesh (대다수, 고성능)
 * - EDITING: 별도 Mesh (편집 중, 하이라이트)
 * - MODIFIED: 별도 Mesh 그룹 (편집 완료, 영구 분리)
 */

export interface HybridTileRendererRef {
  initialize: (tiles: Tile[]) => void;
  startEditing: (tileId: string) => void;
  rotateTile: (tileId: string, angle: number) => void;
  finishEditing: (tileId: string) => void;
  cancelEditing: (tileId: string) => void;
  getTileState: (tileId: string) => TileState | null;
  getEditingTiles: () => string[];
  getModifiedTiles: () => string[];
}

interface HybridTileRendererProps {
  onTileClick?: (tileId: string) => void;
  maxTiles?: number;
}

// 재질 정의
const createTileMaterial = () =>
  new THREE.MeshStandardMaterial({
    color: 0xe8e8e8,
    roughness: 0.8,
    metalness: 0.2
  });

const createHighlightMaterial = () =>
  new THREE.MeshStandardMaterial({
    color: 0x4a90d9,
    roughness: 0.6,
    metalness: 0.3,
    emissive: 0x2a5090,
    emissiveIntensity: 0.5
  });

export const HybridTileRenderer = forwardRef<
  HybridTileRendererRef,
  HybridTileRendererProps
>(function HybridTileRenderer({ onTileClick, maxTiles = 10000 }, ref) {
  const { scene } = useThree();

  // Refs
  const staticMeshRef = useRef<THREE.InstancedMesh | null>(null);
  const editingGroupRef = useRef<THREE.Group | null>(null);
  const modifiedGroupRef = useRef<THREE.Group | null>(null);

  // State
  const [tiles, setTiles] = useState<Tile[]>([]);
  const [tileStates, setTileStates] = useState<Map<string, TileRenderState>>(
    new Map()
  );

  // 재질 (메모이제이션)
  const tileMaterial = useMemo(createTileMaterial, []);
  const highlightMaterial = useMemo(createHighlightMaterial, []);

  // 지오메트리 (첫 타일 기준)
  const geometry = useMemo(() => {
    if (tiles.length === 0) {
      return new THREE.BoxGeometry(300, 10, 350);
    }
    return new THREE.BoxGeometry(
      tiles[0].width,
      tiles[0].thickness,
      tiles[0].height
    );
  }, [tiles]);

  // 초기화: 그룹 생성
  useEffect(() => {
    // 정적 타일용 InstancedMesh
    const staticMesh = new THREE.InstancedMesh(
      geometry,
      tileMaterial,
      maxTiles
    );
    staticMesh.name = 'staticTiles';
    staticMesh.frustumCulled = true;
    staticMeshRef.current = staticMesh;
    scene.add(staticMesh);

    // 편집 중 타일용 그룹
    const editingGroup = new THREE.Group();
    editingGroup.name = 'editingTiles';
    editingGroupRef.current = editingGroup;
    scene.add(editingGroup);

    // 수정 완료 타일용 그룹
    const modifiedGroup = new THREE.Group();
    modifiedGroup.name = 'modifiedTiles';
    modifiedGroupRef.current = modifiedGroup;
    scene.add(modifiedGroup);

    return () => {
      scene.remove(staticMesh);
      scene.remove(editingGroup);
      scene.remove(modifiedGroup);
      staticMesh.dispose();
      geometry.dispose();
    };
  }, [scene, geometry, tileMaterial, maxTiles]);

  // API 메서드 노출
  useImperativeHandle(
    ref,
    () => ({
      /**
       * 타일 초기화 (모두 STATIC 상태로)
       */
      initialize(newTiles: Tile[]) {
        setTiles(newTiles);

        if (!staticMeshRef.current) return;

        const mesh = staticMeshRef.current;
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3();
        const rotation = new THREE.Quaternion();
        const scale = new THREE.Vector3(1, 1, 1);

        const newStates = new Map<string, TileRenderState>();

        newTiles.forEach((tile, index) => {
          if (index >= maxTiles) return;

          position.set(
            tile.x + tile.width / 2,
            tile.z + tile.thickness / 2,
            tile.y + tile.height / 2
          );

          const euler = new THREE.Euler(0, (tile.rotation * Math.PI) / 180, 0);
          rotation.setFromEuler(euler);

          matrix.compose(position, rotation, scale);
          mesh.setMatrixAt(index, matrix);

          newStates.set(tile.id, {
            state: 'STATIC',
            instanceIndex: index,
            originalData: tile
          });
        });

        mesh.count = Math.min(newTiles.length, maxTiles);
        mesh.instanceMatrix.needsUpdate = true;
        setTileStates(newStates);
      },

      /**
       * 편집 모드 진입 (STATIC -> EDITING)
       */
      startEditing(tileId: string) {
        const tileState = tileStates.get(tileId);
        if (!tileState || tileState.state !== 'STATIC') return;
        if (!staticMeshRef.current || !editingGroupRef.current) return;

        // 1. InstancedMesh에서 해당 타일 숨김 (스케일 0)
        const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
        staticMeshRef.current.setMatrixAt(tileState.instanceIndex, hiddenMatrix);
        staticMeshRef.current.instanceMatrix.needsUpdate = true;

        // 2. 별도 Mesh 생성 (하이라이트 재질)
        const editMesh = new THREE.Mesh(geometry, highlightMaterial);
        editMesh.position.set(
          tileState.originalData.x + tileState.originalData.width / 2,
          tileState.originalData.z + tileState.originalData.thickness / 2,
          tileState.originalData.y + tileState.originalData.height / 2
        );
        editMesh.rotation.y =
          (tileState.originalData.rotation * Math.PI) / 180;
        editMesh.userData.tileId = tileId;

        editingGroupRef.current.add(editMesh);

        // 3. 상태 업데이트
        setTileStates(prev => {
          const newMap = new Map(prev);
          newMap.set(tileId, {
            ...tileState,
            state: 'EDITING',
            editMesh
          });
          return newMap;
        });
      },

      /**
       * 타일 회전 (EDITING 상태에서만)
       */
      rotateTile(tileId: string, angle: number) {
        const tileState = tileStates.get(tileId);
        if (!tileState || tileState.state !== 'EDITING' || !tileState.editMesh)
          return;

        tileState.editMesh.rotation.y += (angle * Math.PI) / 180;
      },

      /**
       * 편집 완료 (EDITING -> MODIFIED)
       */
      finishEditing(tileId: string) {
        const tileState = tileStates.get(tileId);
        if (!tileState || tileState.state !== 'EDITING' || !tileState.editMesh)
          return;
        if (!editingGroupRef.current || !modifiedGroupRef.current) return;

        // editingGroup에서 modifiedGroup으로 이동
        const mesh = tileState.editMesh;
        editingGroupRef.current.remove(mesh);

        // 재질을 원래 타일 재질로 변경
        mesh.material = tileMaterial;
        modifiedGroupRef.current.add(mesh);

        // 상태 업데이트
        setTileStates(prev => {
          const newMap = new Map(prev);
          newMap.set(tileId, {
            ...tileState,
            state: 'MODIFIED'
          });
          return newMap;
        });
      },

      /**
       * 편집 취소 (EDITING -> STATIC 복귀)
       */
      cancelEditing(tileId: string) {
        const tileState = tileStates.get(tileId);
        if (!tileState || tileState.state !== 'EDITING' || !tileState.editMesh)
          return;
        if (!staticMeshRef.current || !editingGroupRef.current) return;

        // 1. 편집 메시 제거 + 리소스 정리 (메모리 누수 방지)
        editingGroupRef.current.remove(tileState.editMesh);
        tileState.editMesh.geometry.dispose();
        if (tileState.editMesh.material instanceof THREE.Material) {
          tileState.editMesh.material.dispose();
        }

        // 2. InstancedMesh에 다시 표시
        const matrix = new THREE.Matrix4();
        const position = new THREE.Vector3(
          tileState.originalData.x + tileState.originalData.width / 2,
          tileState.originalData.z + tileState.originalData.thickness / 2,
          tileState.originalData.y + tileState.originalData.height / 2
        );
        const rotation = new THREE.Quaternion();
        rotation.setFromEuler(
          new THREE.Euler(0, (tileState.originalData.rotation * Math.PI) / 180, 0)
        );
        const scale = new THREE.Vector3(1, 1, 1);

        matrix.compose(position, rotation, scale);
        staticMeshRef.current.setMatrixAt(tileState.instanceIndex, matrix);
        staticMeshRef.current.instanceMatrix.needsUpdate = true;

        // 상태 업데이트
        setTileStates(prev => {
          const newMap = new Map(prev);
          newMap.set(tileId, {
            ...tileState,
            state: 'STATIC',
            editMesh: undefined
          });
          return newMap;
        });
      },

      /**
       * 타일 상태 조회
       */
      getTileState(tileId: string): TileState | null {
        return tileStates.get(tileId)?.state ?? null;
      },

      /**
       * 편집 중인 타일 ID 목록
       */
      getEditingTiles(): string[] {
        return Array.from(tileStates.entries())
          .filter(([, state]) => state.state === 'EDITING')
          .map(([id]) => id);
      },

      /**
       * 수정 완료된 타일 ID 목록
       */
      getModifiedTiles(): string[] {
        return Array.from(tileStates.entries())
          .filter(([, state]) => state.state === 'MODIFIED')
          .map(([id]) => id);
      }
    }),
    [tileStates, geometry, tileMaterial, highlightMaterial, maxTiles]
  );

  // 클릭 이벤트 처리
  useFrame(({ raycaster, camera, pointer }) => {
    if (!onTileClick) return;

    // Raycaster 업데이트는 상위에서 처리
  });

  return null; // 렌더링은 useEffect에서 직접 scene에 추가
});

export default HybridTileRenderer;
