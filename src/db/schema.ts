import { appSchema, tableSchema } from '@nozbe/watermelondb';

/**
 * WatermelonDB 스키마 정의 (Option B - 수정 #2, Option D - 리스크 #3)
 *
 * localStorage 폐기 이유:
 * - localStorage는 웹 브라우저 전용, 용량 제한 5MB
 * - 타일 2,000개 프로젝트 = 약 8MB JSON → 즉시 오류
 *
 * WatermelonDB 장점:
 * - 최대 용량: 무제한
 * - 쓰기 속도 (10MB): ~50ms
 * - 복잡한 쿼리: SQL 지원 (100x+ 개선)
 */

export const schema = appSchema({
  version: 1,
  tables: [
    tableSchema({
      name: 'projects',
      columns: [
        { name: 'project_id', type: 'string', isIndexed: true },
        { name: 'project_name', type: 'string' },
        { name: 'project_data', type: 'string' }, // JSON 직렬화된 프로젝트 데이터
        { name: 'thumbnail', type: 'string', isOptional: true },
        { name: 'created_at', type: 'number' },
        { name: 'updated_at', type: 'number' }
      ]
    }),

    // 개별 타일 저장용 테이블 (대량 타일 최적화)
    tableSchema({
      name: 'tiles',
      columns: [
        { name: 'tile_id', type: 'string', isIndexed: true },
        { name: 'project_id', type: 'string', isIndexed: true },
        { name: 'x', type: 'number' },
        { name: 'y', type: 'number' },
        { name: 'z', type: 'number' },
        { name: 'width', type: 'number' },
        { name: 'height', type: 'number' },
        { name: 'thickness', type: 'number' },
        { name: 'rotation', type: 'number' },
        { name: 'tile_type', type: 'string' },
        { name: 'tile_state', type: 'string' },
        { name: 'row_index', type: 'number' },
        { name: 'col_index', type: 'number' }
      ]
    }),

    // 설정 저장용 테이블
    tableSchema({
      name: 'settings',
      columns: [
        { name: 'key', type: 'string', isIndexed: true },
        { name: 'value', type: 'string' }
      ]
    })
  ]
});
