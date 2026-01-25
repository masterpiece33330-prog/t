import { Model } from '@nozbe/watermelondb';
import { field, relation } from '@nozbe/watermelondb/decorators';
import type { Associations } from '@nozbe/watermelondb/Model';

/**
 * Tile 모델 (개별 타일 저장)
 */
export default class TileModel extends Model {
  static table = 'tiles';

  static associations: Associations = {
    projects: { type: 'belongs_to', key: 'project_id' }
  };

  @field('tile_id') tileId!: string;
  @field('project_id') projectId!: string;
  @field('x') x!: number;
  @field('y') y!: number;
  @field('z') z!: number;
  @field('width') width!: number;
  @field('height') height!: number;
  @field('thickness') thickness!: number;
  @field('rotation') rotation!: number;
  @field('tile_type') tileType!: string;
  @field('tile_state') tileState!: string;
  @field('row_index') rowIndex!: number;
  @field('col_index') colIndex!: number;

  // 관계: 속한 프로젝트
  @relation('projects', 'project_id') project: any;
}
