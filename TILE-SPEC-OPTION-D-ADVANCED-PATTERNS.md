# TILE SET UP - 고급 구현 패턴

## Option D: 악마의 디테일 해결

> **이 문서를 읽어야 하는 이유**
>
> Option A, B, C 문서는 '무엇을 만들지'를 정의했지만, 실제 구현 시 마주칠 3가지 치명적 함정을 다루지 않았습니다:
> 1. InstancedMesh에서 개별 타일 편집 불가 문제
> 2. 쿼드트리 재구축 비용
> 3. WatermelonDB 초기 설정 지옥
>
> 본 문서는 이 3가지를 해결하는 실전 코드입니다.

---

## 리스크 #1: InstancedMesh 개별 편집 충돌

### 문제 상황

Option A에서 InstancedMesh를 도입하여 10,000개 타일을 단일 Draw Call로 렌더링하는 것까지는 좋습니다. 하지만 원본 기획안 Ch 7에는 다음 기능이 있습니다:

- **19번 기능**: 개별 타일 회전 (90도 단위)
- **20번 기능**: 타일 나누기 (2등분, 4등분)

InstancedMesh는 모든 타일을 하나의 지오메트리로 묶어서 그립니다. 특정 타일 1개만 선택해서 회전시키거나 쪼개는 것은 불가능합니다 (정확히는 가능하지만 매우 복잡합니다).

### 해결책: 하이브리드 렌더링

타일 상태를 3가지로 분류합니다:

| 상태 | 렌더링 방식 | 설명 |
|------|-------------|------|
| STATIC | InstancedMesh | 초기 배치 후 변경 없음 (대다수) |
| EDITING | 별도 Mesh | 편집 중 (회전/분할) |
| MODIFIED | 별도 Mesh 그룹 | 편집 완료 후 영구 분리 |

### 구현 코드

```typescript
class HybridTileRenderer {
  constructor(scene) {
    this.scene = scene;

    // 정적 타일용 InstancedMesh (최대 10,000개)
    this.staticMesh = new THREE.InstancedMesh(
      tileGeometry,
      tileMaterial,
      10000
    );
    this.staticCount = 0;

    // 편집 중/완료 타일용 별도 그룹
    this.editingGroup = new THREE.Group();
    this.modifiedGroup = new THREE.Group();

    this.scene.add(this.staticMesh);
    this.scene.add(this.editingGroup);
    this.scene.add(this.modifiedGroup);

    // 타일 상태 맵 (id -> state)
    this.tileStates = new Map();
  }

  // 초기 타일 배치 (모두 STATIC)
  addStaticTile(tile) {
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3(tile.x, tile.y, tile.z);
    const rotation = new THREE.Quaternion();
    const scale = new THREE.Vector3(1, 1, 1);

    matrix.compose(position, rotation, scale);
    this.staticMesh.setMatrixAt(this.staticCount, matrix);

    this.tileStates.set(tile.id, {
      state: 'STATIC',
      instanceIndex: this.staticCount,
      originalData: tile
    });

    this.staticCount++;
  }

  // 편집 모드 진입 (STATIC -> EDITING)
  startEditing(tileId) {
    const tileState = this.tileStates.get(tileId);
    if (!tileState || tileState.state !== 'STATIC') return;

    // 1. InstancedMesh에서 해당 타일 숨김
    const hiddenMatrix = new THREE.Matrix4().makeScale(0, 0, 0);
    this.staticMesh.setMatrixAt(tileState.instanceIndex, hiddenMatrix);
    this.staticMesh.instanceMatrix.needsUpdate = true;

    // 2. 별도 Mesh 생성
    const editMesh = new THREE.Mesh(tileGeometry, highlightMaterial);
    editMesh.position.set(
      tileState.originalData.x,
      tileState.originalData.y,
      tileState.originalData.z
    );
    editMesh.userData.tileId = tileId;

    this.editingGroup.add(editMesh);

    // 3. 상태 변경
    tileState.state = 'EDITING';
    tileState.editMesh = editMesh;
  }

  // 회전 적용 (EDITING 상태에서만)
  rotateTile(tileId, angle) {
    const tileState = this.tileStates.get(tileId);
    if (!tileState || tileState.state !== 'EDITING') return;

    tileState.editMesh.rotation.y += (angle * Math.PI / 180);
  }

  // 편집 완료 (EDITING -> MODIFIED)
  finishEditing(tileId) {
    const tileState = this.tileStates.get(tileId);
    if (!tileState || tileState.state !== 'EDITING') return;

    // editingGroup에서 modifiedGroup으로 이동
    const mesh = tileState.editMesh;
    this.editingGroup.remove(mesh);

    // 재질을 원래 타일 재질로 변경
    mesh.material = tileMaterial;
    this.modifiedGroup.add(mesh);

    tileState.state = 'MODIFIED';
  }

  // 편집 취소 (EDITING -> STATIC 복귀)
  cancelEditing(tileId) {
    const tileState = this.tileStates.get(tileId);
    if (!tileState || tileState.state !== 'EDITING') return;

    // 1. 편집 메시 제거
    this.editingGroup.remove(tileState.editMesh);

    // 2. InstancedMesh에 다시 표시
    const matrix = new THREE.Matrix4();
    const position = new THREE.Vector3(
      tileState.originalData.x,
      tileState.originalData.y,
      tileState.originalData.z
    );
    matrix.compose(position, new THREE.Quaternion(), new THREE.Vector3(1,1,1));
    this.staticMesh.setMatrixAt(tileState.instanceIndex, matrix);
    this.staticMesh.instanceMatrix.needsUpdate = true;

    tileState.state = 'STATIC';
    delete tileState.editMesh;
  }
}
```

---

## 리스크 #2: 쿼드트리 동적 재구축 비용

### 문제 상황

Option B에서 쿼드트리를 도입했지만, 사용자가 '타일 크기'나 'Gap'을 변경하면 전체 그리드가 바뀌므로 쿼드트리를 처음부터 다시 만들어야 합니다. 24,000개 타일을 다시 insert하는데 약 50ms가 걸립니다.

**사용자가 슬라이더로 Gap을 0.5 → 1.0 → 1.5로 바꿀 때마다 재구축하면 UI가 뚝뚝 끊깁니다.**

### 해결책 1: 디바운스 (Debounce)

입력값 변경 후 500ms 대기 → 변경이 멈추면 그때 재계산

```typescript
import { debounce } from 'lodash';

// 재계산 함수 (쿼드트리 + 타일 생성)
function recalculateTiles(input) {
  const { areaW, areaH, tileW, tileH, gap } = input;

  // 1. 새 그리드 계산
  const tiles = calculateTileGrid(input);

  // 2. 쿼드트리 재구축
  const quadTree = new QuadTreeNode({
    x: 0, y: 0, width: areaW, height: areaH
  });

  tiles.forEach(tile => quadTree.insert(tile));

  // 3. 상태 업데이트 (React/Zustand)
  updateTileState({ tiles, quadTree });
}

// 500ms 디바운스
const debouncedRecalculate = debounce(recalculateTiles, 500);

// 슬라이더 onChange
function onGapChange(newGap) {
  setGap(newGap); // 즉시 UI 업데이트 (프리뷰)
  debouncedRecalculate({ ...input, gap: newGap }); // 실제 계산은 지연
}
```

### 해결책 2: 증분 업데이트 (Advanced)

Gap만 변경된 경우, 타일 위치만 이동시키고 쿼드트리는 clear → re-insert (전체 재생성보다 빠름)

```typescript
function updateGapOnly(oldGap, newGap) {
  const delta = newGap - oldGap;

  // 1. 기존 타일 위치만 조정 (O(n))
  tiles.forEach(tile => {
    tile.x += tile.col * delta;
    tile.y += tile.row * delta;
  });

  // 2. 쿼드트리 재구축 (clear + insert, 새로 생성보다 빠름)
  quadTree.clear();
  tiles.forEach(tile => quadTree.insert(tile));
}
```

---

## 리스크 #3: WatermelonDB Expo 초기 설정

### 문제 상황

WatermelonDB는 Babel 플러그인, 데코레이터, JSI 네이티브 모듈 등 설정이 복잡하며, Expo 환경에서는 추가 작업이 필요합니다. 잘못 설정하면 'Invariant Violation' 오류가 연속으로 발생합니다.

### Step-by-Step 설정 가이드

#### Step 1: 패키지 설치

```bash
# 핵심 라이브러리
npm install @nozbe/watermelondb @nozbe/with-observables

# Expo SQLite
npx expo install expo-sqlite

# Babel 플러그인 (필수!)
npm install --save-dev @babel/plugin-proposal-decorators
```

#### Step 2: babel.config.js 수정

```javascript
module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: [
      // ⚠️ 순서 중요! decorators를 맨 앞에
      ['@babel/plugin-proposal-decorators', { legacy: true }],
      'react-native-reanimated/plugin', // 있다면 decorators 뒤에
    ],
  };
};
```

#### Step 3: 스키마 정의 (model/schema.js)

```javascript
import { appSchema, tableSchema } from '@nozbe/watermelondb';

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'projects',
      columns: [
        { name: 'project_id', type: 'string', isIndexed: true },
        { name: 'project_name', type: 'string' },
        { name: 'project_data', type: 'string' }, // JSON
        { name: 'thumbnail', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' },
      ]
    })
  ]
});
```

#### Step 4: 모델 정의 (model/Project.js)

```javascript
import { Model } from '@nozbe/watermelondb';
import { field, date, readonly } from '@nozbe/watermelondb/decorators';

export default class Project extends Model {
  static table = 'projects';

  @field('project_id') projectId;
  @field('project_name') projectName;
  @field('project_data') projectData;
  @field('thumbnail') thumbnail;

  @readonly @date('created_at') createdAt;
  @date('updated_at') updatedAt;
}
```

#### Step 5: 데이터베이스 초기화 (db/index.js)

```javascript
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
import { schema } from './model/schema';
import Project from './model/Project';

const adapter = new SQLiteAdapter({
  schema,
  // ⚠️ Expo는 jsi: false (네이티브 빌드 필요)
  jsi: false,
  onSetUpError: error => {
    console.error('DB Setup Error:', error);
  }
});

export const database = new Database({
  adapter,
  modelClasses: [Project],
});
```

#### Step 6: 사용 예시

```javascript
import { database } from './db';

// 프로젝트 생성
async function createProject(projectData) {
  await database.write(async () => {
    await database.collections.get('projects').create(project => {
      project.projectId = generateUUID();
      project.projectName = projectData.name;
      project.projectData = JSON.stringify(projectData);
      project.thumbnail = projectData.thumbnail;
    });
  });
}

// 프로젝트 조회
async function loadProjects() {
  const projects = await database.collections
    .get('projects')
    .query()
    .fetch();

  return projects.map(p => ({
    ...p._raw,
    projectData: JSON.parse(p.projectData)
  }));
}
```

---

## PoC: 10,000 타일 + 1개 편집 테스트

**전체 앱을 만들기 전에 반드시 이 PoC를 먼저 구현하여 검증하십시오:**

```tsx
import React, { useRef, useState, useEffect } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';

function TilesPOC() {
  const [selectedTile, setSelectedTile] = useState(null);
  const rendererRef = useRef();

  useEffect(() => {
    // 10,000개 타일 생성 테스트
    const renderer = rendererRef.current;
    if (!renderer) return;

    const tiles = [];
    for (let row = 0; row < 100; row++) {
      for (let col = 0; col < 100; col++) {
        tiles.push({
          id: `tile-${row}-${col}`,
          x: col * 310,
          y: 0,
          z: row * 360,
        });
      }
    }

    renderer.initialize(tiles);
  }, []);

  return (
    <div style={{ width: '100vw', height: '100vh' }}>
      <Canvas camera={{ position: [5000, 4000, 5000] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />

        <HybridRenderer ref={rendererRef} onTileClick={setSelectedTile} />

        <OrbitControls
          enableDamping
          dampingFactor={0.05}
          minDistance={1000}
          maxDistance={15000}
        />
      </Canvas>

      {selectedTile && (
        <div style={{ position: 'absolute', top: 20, left: 20, background: 'white', padding: 10 }}>
          <p>선택된 타일: {selectedTile}</p>
          <button onClick={() => rendererRef.current?.rotateTile(selectedTile, 90)}>
            90도 회전
          </button>
        </div>
      )}
    </div>
  );
}

const HybridRenderer = React.forwardRef(({ onTileClick }, ref) => {
  const staticMeshRef = useRef();
  const editingGroupRef = useRef();
  const [tiles, setTiles] = useState([]);

  React.useImperativeHandle(ref, () => ({
    initialize(tileData) {
      setTiles(tileData);
    },
    rotateTile(tileId, angle) {
      console.log('회전:', tileId, angle);
      // HybridTileRenderer 로직 적용
    }
  }));

  useEffect(() => {
    if (!staticMeshRef.current || tiles.length === 0) return;

    const mesh = staticMeshRef.current;
    tiles.forEach((tile, i) => {
      const matrix = new THREE.Matrix4();
      matrix.setPosition(tile.x, tile.y, tile.z);
      mesh.setMatrixAt(i, matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, [tiles]);

  return (
    <>
      <instancedMesh ref={staticMeshRef} args={[null, null, 10000]}>
        <boxGeometry args={[300, 10, 350]} />
        <meshStandardMaterial color="#E8E8E8" />
      </instancedMesh>
      <group ref={editingGroupRef} />
    </>
  );
});

export default TilesPOC;
```

### PoC 통과 기준

| 테스트 항목 | 기준 | 통과 여부 |
|------------|------|-----------|
| 10,000 타일 렌더링 | 초기 로딩 < 2초 | [ ] |
| 360도 회전 | 60 FPS 유지 | [ ] |
| 타일 1개 선택 | 하이라이트 표시 | [ ] |
| 선택 타일 90도 회전 | 즉시 반영 | [ ] |
| 회전 후 다시 배치 | 프레임 드롭 없음 | [ ] |

---

## 최종 경고

> 위 체크박스 5개 중 1개라도 통과하지 못하면 **전체 앱 개발을 시작하지 마세요.**
>
> 특히 '회전 후 다시 배치' 테스트에서 프레임 드롭이 발생하면, HybridTileRenderer 로직을 재설계해야 합니다.
>
> **PoC 없이 본 개발에 착수하면 나중에 3주치 코드를 폐기하게 됩니다.**

---

*작성일: 2026년 1월 | 이 3가지 리스크를 해결하면 프로덕션 레벨입니다.*
