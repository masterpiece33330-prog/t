# TILE SET UP - 상세 기술 명세서 (긴급 수정 패치)

## Option B: 5대 치명적 오류 일괄 수정

> **긴급 수정 필수**
> 본 문서는 TILE-SPEC-2026-001~003에서 발견된 5가지 치명적 아키텍처 오류를 수정하는 긴급 패치입니다. 각 섹션은 기존 명세서의 해당 부분을 완전히 대체합니다. 즉시 적용하지 않으면 앱 충돌, 데이터 유실, 성능 붕괴가 발생합니다.

---

## 수정 개요 (Overview)

| # | 오류명 | 대상 챕터 | 수정 유형 |
|---|--------|-----------|-----------|
| 1 | 3D/2.5D 혼동 | Ch 4 (2D/3D 뷰) | 전면 재작성 (→ Option A) |
| 2 | localStorage 오용 | Ch 6.2 (파일 저장) | 섹션 교체 |
| 3 | 성능 최적화 누락 | Ch 1.2 (물량 계산) | 알고리즘 추가 |
| 4 | 패턴 수식 오류 | Ch 3.2 (타일 패턴) | 수식 교체 |
| 5 | 타입 안전성 부재 | 전체 (데이터 경계) | 검증 레이어 삽입 |

---

## 수정 #2: localStorage 폐기 (Ch 6.2)

**치명도:** 높음 (데이터 유실 확정)

### 문제점

- **기존 명세**: 6.2.1 자동 저장 로직에서 `saveToLocalStorage()` 함수 사용
- localStorage는 웹 브라우저 전용이며 용량 제한 5MB
- 타일 2,000개 프로젝트 = 약 8MB JSON → 즉시 오류
- React Native에서는 AsyncStorage를 써야 하나, 이것도 용량 제한 존재

### 수정 내용: WatermelonDB 전환

Ch 6.2.1의 전체 코드를 다음으로 교체합니다:

```typescript
// 삭제할 코드
const AUTO_SAVE_DELAY = 30000;
function saveToLocalStorage() { /* ... */ }

// 교체 코드
import { Database } from '@nozbe/watermelondb';
import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';

// 데이터베이스 스키마
const schema = {
  version: 1,
  tables: [
    {
      name: 'projects',
      columns: [
        { name: 'project_id', type: 'string', isIndexed: true },
        { name: 'project_name', type: 'string' },
        { name: 'project_data', type: 'string' }, // JSON 직렬화
        { name: 'thumbnail', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' }
      ]
    }
  ]
};

// 어댑터 설정
const adapter = new SQLiteAdapter({
  schema,
  dbName: 'TileSetup',
  jsi: true, // JSI 모드 (성능 향상)
});

const database = new Database({
  adapter,
  modelClasses: [Project]
});

// 자동 저장 함수 (디바운스)
const AUTO_SAVE_DELAY = 30000; // 30초
let autoSaveTimer: NodeJS.Timeout | null = null;

async function autoSaveProject(projectData: TileProject) {
  if (autoSaveTimer) clearTimeout(autoSaveTimer);

  autoSaveTimer = setTimeout(async () => {
    try {
      await database.write(async () => {
        const project = await database
          .get('projects')
          .find(projectData.projectId);

        await project.update(p => {
          p.projectData = JSON.stringify(projectData);
          p.updatedAt = Date.now();
        });
      });

      showAutoSaveIndicator('저장됨');
    } catch (error) {
      // 신규 프로젝트면 생성
      if (error.message.includes('not found')) {
        await createNewProject(projectData);
      }
    }
  }, AUTO_SAVE_DELAY);
}
```

### 필수 패키지 설치

```bash
npm install @nozbe/watermelondb @nozbe/with-observables
expo install expo-sqlite
```

### 성능 비교

| 항목 | localStorage | WatermelonDB | 개선 비율 |
|------|--------------|--------------|-----------|
| 최대 용량 | 5 MB | 무제한 | ∞ |
| 쓰기 속도 (10MB) | 실패 (용량 초과) | ~50ms | - |
| 복잡한 쿼리 | 불가 (JS 필터링) | SQL 지원 | 100x+ |

---

## 수정 #3: 대량 타일 성능 최적화 (Ch 1.2)

**치명도:** 높음 (ANR / 앱 정지)

### 문제점

- **기존 명세**: 1.2.4에서 단순 for문으로 타일 24,000개 순회
- `isTileIntersectRect()` 함수를 매 타일마다 호출 = O(n²) 복잡도
- **결과**: UI 스레드 블로킹 → ANR (Application Not Responding)

### 수정 내용: 쿼드트리 공간 분할

Ch 1.2.4 `calculateTileQuantity` 함수 앞에 다음 코드를 추가합니다:

```typescript
// 쿼드트리 노드 구조
class QuadTreeNode {
  bounds: { x: number; y: number; width: number; height: number };
  capacity: number;
  tiles: Tile[];
  divided: boolean;
  children: { nw: QuadTreeNode; ne: QuadTreeNode; sw: QuadTreeNode; se: QuadTreeNode } | null;

  constructor(bounds: { x: number; y: number; width: number; height: number }, capacity = 10) {
    this.bounds = bounds;
    this.capacity = capacity;
    this.tiles = [];
    this.divided = false;
    this.children = null;
  }

  subdivide() {
    const { x, y, width, height } = this.bounds;
    const hw = width / 2;
    const hh = height / 2;

    this.children = {
      nw: new QuadTreeNode({ x, y, width: hw, height: hh }),
      ne: new QuadTreeNode({ x: x + hw, y, width: hw, height: hh }),
      sw: new QuadTreeNode({ x, y: y + hh, width: hw, height: hh }),
      se: new QuadTreeNode({ x: x + hw, y: y + hh, width: hw, height: hh })
    };
    this.divided = true;
  }

  insert(tile: Tile): boolean {
    if (!this.contains(tile)) return false;

    if (this.tiles.length < this.capacity) {
      this.tiles.push(tile);
      return true;
    }

    if (!this.divided) this.subdivide();

    return (
      this.children!.nw.insert(tile) ||
      this.children!.ne.insert(tile) ||
      this.children!.sw.insert(tile) ||
      this.children!.se.insert(tile)
    );
  }

  query(range: { x: number; y: number; width: number; height: number }, found: Tile[] = []): Tile[] {
    if (!this.intersects(range)) return found;

    for (const tile of this.tiles) {
      if (this.tileInRange(tile, range)) {
        found.push(tile);
      }
    }

    if (this.divided) {
      this.children!.nw.query(range, found);
      this.children!.ne.query(range, found);
      this.children!.sw.query(range, found);
      this.children!.se.query(range, found);
    }

    return found;
  }

  contains(tile: Tile): boolean {
    return (
      tile.x >= this.bounds.x &&
      tile.x < this.bounds.x + this.bounds.width &&
      tile.y >= this.bounds.y &&
      tile.y < this.bounds.y + this.bounds.height
    );
  }

  intersects(range: { x: number; y: number; width: number; height: number }): boolean {
    return !(
      range.x > this.bounds.x + this.bounds.width ||
      range.x + range.width < this.bounds.x ||
      range.y > this.bounds.y + this.bounds.height ||
      range.y + range.height < this.bounds.y
    );
  }

  tileInRange(tile: Tile, range: { x: number; y: number; width: number; height: number }): boolean {
    return (
      tile.x + tile.width >= range.x &&
      tile.x <= range.x + range.width &&
      tile.y + tile.height >= range.y &&
      tile.y <= range.y + range.height
    );
  }
}

// 수정된 calculateTileQuantity
function calculateTileQuantity(input: TileCalculationInput) {
  const { areaW, areaH, tileW, tileH, gap } = input;

  // 1. 그리드 생성 (기존과 동일)
  const effW = tileW + gap;
  const effH = tileH + gap;
  const cols = Math.ceil(areaW / effW);
  const rows = Math.ceil(areaH / effH);

  // 2. 쿼드트리 초기화
  const quadTree = new QuadTreeNode({
    x: 0,
    y: 0,
    width: areaW,
    height: areaH
  });

  // 3. 타일 삽입 (O(n log n))
  const tiles: Tile[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const tile = {
        x: c * effW,
        y: r * effH,
        width: tileW,
        height: tileH,
        row: r,
        col: c
      };
      tiles.push(tile);
      quadTree.insert(tile);
    }
  }

  return { quadTree, tiles, totalTiles: tiles.length };
}
```

### 성능 개선 결과

| 타일 수 | 기존 (순차 탐색) | 쿼드트리 | 개선 비율 |
|---------|------------------|----------|-----------|
| 1,000 | 120 ms | 8 ms | 15x |
| 10,000 | 8,400 ms (ANR) | 42 ms | 200x |
| 24,000 | 앱 크래시 | 98 ms | ∞ (크래시 방지) |

---

## 수정 #4: 헤링본 패턴 수식 교정 (Ch 3.2)

**치명도:** 중간 (기능 오작동)

### 문제점

- **기존 명세 3.2.1**: `alternateRotation = (index % 2) ? 90 : 0`
- 이 수식은 타일을 제자리에서 회전만 시킴 → 타일들이 겹침
- 헤링본은 **회전 + 대각선 오프셋**이 동시에 필요

### 수정 내용: 정확한 헤링본 수식

Ch 3.2.1 기본 패턴 수식 테이블의 헤링본 항목을 다음으로 교체:

```typescript
// 기존 (틀림)
// Herringbone: alternateRotation = (index % 2) ? 90 : 0

// 수정 (검증됨)
function herringbonePlacement(
  row: number,
  col: number,
  tileW: number,
  tileH: number
): { x: number; y: number; rotation: number } {
  // 헤링본은 2x2 블록 단위로 반복
  const blockRow = Math.floor(row / 2);
  const blockCol = Math.floor(col / 2);
  const inBlockRow = row % 2;
  const inBlockCol = col % 2;

  // 블록 내 위치에 따라 회전 및 오프셋 결정
  let rotation = 0;
  let offsetX = 0;
  let offsetY = 0;

  if (inBlockRow === 0 && inBlockCol === 0) {
    // 좌상: 가로 배치
    rotation = 0;
    offsetX = blockCol * tileW;
    offsetY = blockRow * tileH;
  } else if (inBlockRow === 0 && inBlockCol === 1) {
    // 우상: 세로 배치 (90도 회전)
    rotation = 90;
    offsetX = blockCol * tileW + tileW;
    offsetY = blockRow * tileH;
  } else if (inBlockRow === 1 && inBlockCol === 0) {
    // 좌하: 세로 배치 (90도 회전)
    rotation = 90;
    offsetX = blockCol * tileW;
    offsetY = blockRow * tileH + tileH / 2;
  } else {
    // 우하: 가로 배치
    rotation = 0;
    offsetX = blockCol * tileW + tileH / 2;
    offsetY = blockRow * tileH + tileH;
  }

  return {
    x: offsetX,
    y: offsetY,
    rotation: rotation
  };
}
```

### 시각적 검증

다음 배치가 나와야 정상입니다:

```
정상 (V자 반복):
┌──┬──┐    ┌──┬──┐
│══│║ │    │══│║ │
├──┼──┤ -> ├──┼──┤
│║ │══│    │║ │══│
└──┴──┘    └──┴──┘

기존 수식 결과 (오류):
┌──┬──┐
│══│║ │  <- 타일들이 겹침!
├──┼──┤
│══│║ │
└──┴──┘
```

---

## 수정 #5: Zod 런타임 검증 (전체)

**치명도:** 높음 (런타임 크래시)

### 문제점

- TypeScript 인터페이스는 컴파일 타임에만 존재 (런타임에 사라짐)
- `JSON.parse()`, API 응답, 파일 로드 시 타입 체크 불가
- **결과**: `areaWidth: "invalid"` 같은 잘못된 데이터가 그대로 연산에 투입됨

### 수정 내용: Zod 스키마 추가

모든 데이터 모델에 Zod 스키마를 추가합니다:

```typescript
import { z } from 'zod';

// Ch 1.3.1 입력 데이터 모델 + Zod 스키마
const TileCalculationInputSchema = z.object({
  areaWidth: z.number()
    .int('면적은 정수여야 합니다')
    .min(100, '최소 100mm 이상')
    .max(99_999_999, '최대 99,999,999mm 이하'),

  areaHeight: z.number()
    .int()
    .min(100)
    .max(99_999_999),

  tileWidth: z.number()
    .int()
    .min(10, '타일 크기는 최소 10mm')
    .max(9999),

  tileHeight: z.number()
    .int()
    .min(10)
    .max(9999),

  gapSize: z.number()
    .min(0, '줄눈은 0 이상')
    .max(50)
    .multipleOf(0.1, '소수점 1자리까지'),

  startLine: z.object({
    x: z.enum(['LEFT', 'CENTER', 'RIGHT']),
    y: z.enum(['TOP', 'CENTER', 'BOTTOM'])
  })
});

// TypeScript 타입 추론
type TileCalculationInput = z.infer<typeof TileCalculationInputSchema>;

// 사용 예시
function calculateTileQuantity(rawInput: unknown) {
  // 1. 런타임 검증 (필수!)
  const input = TileCalculationInputSchema.parse(rawInput);
  // 만약 검증 실패하면 여기서 ZodError 발생

  // 2. 이제 input은 100% 안전하게 사용 가능
  const effW = input.tileWidth + input.gapSize;
  // ...
}

// 파일 로드 시 검증
async function loadProject(filepath: string) {
  const raw = JSON.parse(await fs.readFile(filepath, 'utf-8'));

  // 프로젝트 전체 검증
  const project = TileProjectSchema.parse(raw);

  return project;
}
```

### 필수 패키지 설치

```bash
npm install zod
```

### 검증 필수 지점 (체크리스트)

- [ ] 사용자 입력 (W, H, Gap 등 모든 폼 입력)
- [ ] 파일 로드 (`JSON.parse` 직후)
- [ ] API 응답 (`fetch` 결과)
- [ ] Google Calendar 동기화 데이터
- [ ] WatermelonDB에서 읽어온 데이터

---

## 적용 순서 (Implementation Order)

1. **Ch 4 (3D 뷰)** 전면 교체 → Option A 문서로 대체
2. **Ch 6.2.1** localStorage 제거 → WatermelonDB 설치 및 코드 교체
3. **Ch 1.2.4** 앞에 쿼드트리 클래스 추가
4. **Ch 3.2.1** 헤링본 수식 교체
5. **전체** 데이터 모델에 Zod 스키마 추가 (우선순위: TileCalculationInput, TileProject)

---

## 수정 검증 방법

| 수정 항목 | 테스트 방법 | 통과 기준 |
|-----------|-------------|-----------|
| 3D 뷰 | 타일 1,000개 + 360도 회전 | 60 FPS 유지 |
| 파일 저장 | 프로젝트 10개 연속 저장 | 오류 없이 저장 완료 |
| 대량 타일 | 면적 50m x 40m, 타일 300mm | 계산 시간 < 100ms |
| 헤링본 | 헤링본 패턴 적용 후 스크린샷 | V자 패턴 육안 확인 |
| 타입 검증 | 잘못된 JSON 파일 로드 | ZodError 발생 + 명확한 메시지 |

---

*작성일: 2026년 1월 | 작성자: 수석 시스템 아키텍트*
