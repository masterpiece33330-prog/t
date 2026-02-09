import { Model } from '@nozbe/watermelondb';
import { field, date, readonly, children } from '@nozbe/watermelondb/decorators';
import type { Associations } from '@nozbe/watermelondb/Model';

/**
 * Project 모델 (Option D - Step 4)
 */
export default class Project extends Model {
  static table = 'projects';

  static associations: Associations = {
    tiles: { type: 'has_many', foreignKey: 'project_id' }
  };

  @field('project_id') projectId!: string;
  @field('project_name') projectName!: string;
  @field('project_data') projectData!: string; // JSON
  @field('thumbnail') thumbnail?: string;

  @readonly @date('created_at') createdAt!: Date;
  @date('updated_at') updatedAt!: Date;

  // 관계: 프로젝트에 속한 타일들
  @children('tiles') tiles: any;
}
