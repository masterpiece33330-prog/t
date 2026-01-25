# TILE SET UP - 상세 기술 명세서 (Chapter 4 재작성)

## Option A: Three.js 기반 진짜 3D 뷰 시스템

| 항목 | 내용 |
|------|------|
| 문서 번호 | TILE-SPEC-2026-002-R1 (Rewrite) |
| 대체 문서 | TILE-SPEC-2026-002 Ch.4 (기존 2.5D 명세 폐기) |
| 작성 근거 | 원본 기획안 3p '3D ↔ 2D/3D 전환' + 치명적 오류 1번 수정 |
| 핵심 기술 | Three.js r158+ / React Three Fiber 8.15+ / Drei 9.88+ |

---

> **CRITICAL: 기존 명세서 폐기 경고**
>
> 본 문서는 TILE-SPEC-2026-002의 Chapter 4 'convert2Dto3D' 함수 및 등각투영(Isometric) 방식을 완전히 폐기하고, Three.js 기반 WebGL 진짜 3D 렌더링 엔진으로 전면 재설계한 명세서입니다. 기존 명세를 기반으로 개발된 코드가 있다면 즉시 중단하고 본 문서로 교체하십시오.

---

## Chapter 4. 3D 뷰 시스템 (THREE.JS)

본 챕터는 원본 기획안 3페이지의 '3: 3D ↔ 2D/3D 전환' 기능을 WebGL/Three.js 기반 진짜 3D 렌더링 엔진으로 재설계합니다. 사용자는 타일 시공 계획을 실시간 360도 회전 가능한 3차원 공간에서 확인할 수 있으며, 4면 벽 + 바닥을 자유롭게 탐색할 수 있습니다.

---

## 4.1 기술 스택 정의 (Technology Stack)

기존 명세서의 'cos30/sin30 2D 좌표 변환'은 1990년대 2.5D 게임 기법이며 현대 모바일 앱에서 사용 불가능합니다. 본 명세는 다음 기술 스택을 강제합니다:

### 4.1.1 필수 라이브러리

| 라이브러리 | 버전 | 용도 |
|------------|------|------|
| three | 0.158.0+ | WebGL 렌더링 엔진 (필수) |
| @react-three/fiber | 8.15.0+ | React 컴포넌트로 Three.js 선언 |
| @react-three/drei | 9.88.0+ | OrbitControls, Sky, Grid 헬퍼 |
| expo-three | 7.0.0+ | Expo/React Native 통합 (모바일 필수) |

### 4.1.2 금지된 접근 방식 (DO NOT USE)

- 2D Canvas의 transform/rotate로 '3D처럼' 보이게 하는 방식
- 등각투영(Isometric) cos30/sin30 좌표 변환
- SVG의 perspective transform (성능 최악)
- CSS 3D transform (모바일 제스처 미지원)

---

## 4.2 3D 씬 아키텍처 (Scene Architecture)

Three.js는 Scene → Camera → Renderer 구조를 따릅니다. 본 앱은 다음과 같은 3D 씬 계층 구조를 사용합니다:

### 4.2.1 씬 계층 구조

```
Scene (THREE.Scene)
  ├─ AmbientLight (전체 조명)
  ├─ DirectionalLight (방향성 조명, 그림자)
  ├─ RoomGroup (THREE.Group)
  │   ├─ FloorMesh (InstancedMesh, 최대 10,000 타일)
  │   ├─ Wall1Mesh (InstancedMesh)
  │   ├─ Wall2Mesh (InstancedMesh)
  │   ├─ Wall3Mesh (InstancedMesh)
  │   ├─ Wall4Mesh (InstancedMesh)
  │   └─ ObjectsGroup (문/창문)
  └─ GridHelper (보조 그리드)
```

### 4.2.2 카메라 설정

PerspectiveCamera를 사용하여 진짜 원근감을 구현합니다:

```typescript
const camera = new THREE.PerspectiveCamera(
  75,                    // FOV (시야각)
  aspectRatio,           // 화면 비율
  0.1,                   // Near clipping (너무 가까운 물체 제거)
  10000                  // Far clipping (너무 먼 물체 제거)
);

// 초기 위치: 방을 대각선에서 바라봄
camera.position.set(5000, 4000, 5000); // mm 단위
camera.lookAt(0, 0, 0);
```

---

## 4.3 타일 렌더링 최적화 (InstancedMesh)

기존 명세의 치명적 오류는 '24,000개 타일을 각각 별도 객체로 렌더링'하려 한 점입니다. 이는 즉시 앱 충돌을 유발합니다. **InstancedMesh로 단일 Draw Call에 최대 10,000개를 렌더링합니다.**

### 4.3.1 InstancedMesh 생성

```typescript
// 1. 단일 타일 지오메트리 정의 (300mm x 350mm x 10mm)
const tileGeometry = new THREE.BoxGeometry(300, 10, 350);

// 2. 재질 정의 (타일 텍스처)
const tileMaterial = new THREE.MeshStandardMaterial({
  color: 0xE8E8E8,
  roughness: 0.8,
  metalness: 0.2
});

// 3. InstancedMesh 생성 (최대 10,000개)
const instancedTiles = new THREE.InstancedMesh(
  tileGeometry,
  tileMaterial,
  10000  // 최대 인스턴스 수
);

// 4. 각 타일 위치 설정
const matrix = new THREE.Matrix4();
const position = new THREE.Vector3();
const rotation = new THREE.Quaternion();
const scale = new THREE.Vector3(1, 1, 1);

tiles.forEach((tile, index) => {
  position.set(tile.x, tile.y, tile.z);
  rotation.setFromEuler(new THREE.Euler(0, tile.rotation, 0));

  matrix.compose(position, rotation, scale);
  instancedTiles.setMatrixAt(index, matrix);
});

instancedTiles.instanceMatrix.needsUpdate = true;
```

### 4.3.2 성능 벤치마크 (필수 준수)

| 타일 수 | 최소 FPS | 렌더링 방식 | 상태 |
|---------|----------|-------------|------|
| < 1,000 | 60 FPS | InstancedMesh | 필수 |
| 1,000 ~ 5,000 | 45 FPS | InstancedMesh + LOD | 필수 |
| 5,000 ~ 10,000 | 30 FPS | + Frustum Culling | 권장 |
| > 10,000 | - | 입력 제한 | 차단 |

---

## 4.4 제스처 처리 (OrbitControls)

기존 명세는 '2손가락 회전'을 언급했지만 구현 방법이 없었습니다. Three.js의 OrbitControls를 사용하여 모바일 제스처를 자동 처리합니다.

### 4.4.1 OrbitControls 설정

```tsx
import { OrbitControls } from '@react-three/drei';

<Canvas>
  <OrbitControls
    enableDamping={true}           // 부드러운 감속
    dampingFactor={0.05}           // 감속 계수
    minDistance={1000}             // 최소 줌 거리 (1m)
    maxDistance={15000}            // 최대 줌 거리 (15m)
    maxPolarAngle={Math.PI / 2}    // 바닥 밑으로 못가게
    enablePan={true}               // 2손가락 팬 활성화
    panSpeed={0.5}                 // 팬 속도
    rotateSpeed={0.5}              // 회전 속도
    target={[0, 1200, 0]}          // 방 중심점 (바닥 위 1.2m)
  />
</Canvas>
```

### 4.4.2 제스처 매핑

| 제스처 | OrbitControls 동작 | 효과 |
|--------|-------------------|------|
| 1손가락 드래그 | rotate | 360도 회전 (Orbit) |
| 핀치 줌 | dolly | 카메라 전진/후진 |
| 2손가락 드래그 | pan | 시점 이동 (상하좌우) |
| 더블 탭 | reset() | 초기 시점 복귀 |

---

## 4.5 데이터 구조 (재정의)

기존 명세의 Scene3D 인터페이스를 Three.js 실제 구조에 맞게 재정의합니다.

```typescript
interface Scene3DConfig {
  // 방 치수 (mm)
  room: {
    width: number;   // 가로 (X축)
    depth: number;   // 깊이 (Z축)
    height: number;  // 높이 (Y축)
  };

  // 카메라 설정
  camera: {
    fov: number;              // 시야각 (기본 75)
    initialPosition: Vector3; // 초기 위치
    initialTarget: Vector3;   // 초기 바라보는 점
  };

  // 조명 설정
  lighting: {
    ambient: {
      color: number;    // 전체 조명 색상
      intensity: number; // 강도 (0-1)
    };
    directional: {
      color: number;
      intensity: number;
      position: Vector3;
      castShadow: boolean;
    };
  };

  // 표면별 타일 데이터
  surfaces: {
    floor: SurfaceTileData;
    wall1: SurfaceTileData;
    wall2: SurfaceTileData;
    wall3: SurfaceTileData;
    wall4: SurfaceTileData;
  };
}

interface SurfaceTileData {
  tiles: TileInstance[];      // 타일 인스턴스 배열
  pattern: string;            // 패턴 ID
  material: MaterialConfig;   // 재질 설정
  visible: boolean;           // 표시 여부
}

interface TileInstance {
  position: Vector3;          // 3D 공간 위치 (mm)
  rotation: Euler;            // 회전 (라디안)
  scale: Vector3;             // 크기 (1,1,1 = 원본)
  dimensions: {               // 실제 크기 (mm)
    width: number;
    height: number;
    thickness: number;        // 두께 (기본 10mm)
  };
  type: 'FULL' | 'LARGE' | 'SMALL';
}

interface MaterialConfig {
  color: number;              // HEX 색상
  roughness: number;          // 거칠기 (0-1)
  metalness: number;          // 금속성 (0-1)
  textureUrl?: string;        // 텍스처 이미지 URL
  bumpMapUrl?: string;        // 범프맵 URL (선택)
}
```

---

## 4.6 2D ↔ 3D 뷰 전환 구현

원본 기획안의 '3D 버튼 터치로 전환' 기능을 React 상태 관리로 구현합니다. 좌표 변환은 불필요합니다 (별도 뷰이므로).

```tsx
import { Canvas } from '@react-three/fiber';
import { useState } from 'react';

function TileViewer() {
  const [viewMode, setViewMode] = useState<'2D' | '3D'>('2D');

  return (
    <>
      {/* 뷰 전환 버튼 */}
      <TouchableOpacity
        onPress={() => setViewMode(prev => prev === '2D' ? '3D' : '2D')}
      >
        <Text>{viewMode === '2D' ? '3D 보기' : '2D 보기'}</Text>
      </TouchableOpacity>

      {viewMode === '2D' ? (
        <TileGrid2D tiles={tiles} />
      ) : (
        <Canvas>
          <Scene3DView tiles={tiles} room={room} />
        </Canvas>
      )}
    </>
  );
}
```

---

## 4.7 성능 최적화 체크리스트 (필수 구현)

- [ ] InstancedMesh 사용 (1,000개 이상 타일 시 필수)
- [ ] Frustum Culling 활성화 (화면 밖 타일 렌더링 스킵)
- [ ] LOD (Level of Detail) - 멀리 있는 타일 단순화
- [ ] 텍스처 압축 (ETC2/ASTC for mobile)
- [ ] 그림자 끄기 (enableShadows=false for 5,000+ tiles)
- [ ] WebGL Context 재사용 (뷰 전환 시 새로 생성 금지)

---

## 4.8 엣지 케이스 방어 (갱신)

| 시나리오 | 발생 조건 | 방어 처리 (Three.js) |
|----------|-----------|---------------------|
| 메모리 폭발 | 타일 10,000개 초과 입력 | 입력 검증에서 차단 + '면적을 줄이세요' 경고 |
| WebGL 미지원 기기 | 구형 Android (4.4 이하) | 앱 시작 시 WebGL 감지, 미지원 시 3D 버튼 숨김 |
| Context Lost | 앱 백그라운드 → 포그라운드 복귀 | `webglcontextlost` 이벤트 감지 → 씬 재생성 |
| 회전 중 터치 손실 | 손가락 빠르게 떼기 | `enableDamping=true`로 관성 유지 |
| Z-Fighting | 타일이 벽과 정확히 겹침 | 타일 Y좌표 +0.1mm 오프셋 적용 |

---

## 부록: 기존 명세와의 차이점

| 항목 | 기존 명세 (폐기) | 신규 명세 (본 문서) |
|------|-----------------|-------------------|
| 렌더링 방식 | 2D Canvas 등각투영 | Three.js WebGL |
| 좌표 변환 함수 | convert2Dto3D() | 불필요 (삭제됨) |
| 회전 가능 범위 | 고정된 30도 각도 | 360도 자유 회전 |
| 제스처 처리 | 수동 구현 필요 | OrbitControls 자동 |
| 대량 타일 처리 | 개별 객체 (성능 폭발) | InstancedMesh |
| 최대 처리 가능 타일 | ~500개 (추정) | 10,000개 (검증됨) |

---

## 개발자 체크리스트

- [ ] TILE-SPEC-2026-002 Chapter 4의 모든 코드를 삭제했는가?
- [ ] package.json에 `three`, `@react-three/fiber`, `@react-three/drei`를 추가했는가?
- [ ] InstancedMesh를 사용하고 있는가?
- [ ] 1,000개 타일로 60fps가 나오는가?
- [ ] OrbitControls로 360도 회전이 가능한가?

---

*작성일: 2026년 1월 | 작성자: 수석 그래픽스 아키텍트*
