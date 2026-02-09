import { Model } from '@nozbe/watermelondb';
import { field } from '@nozbe/watermelondb/decorators';

/**
 * Setting 모델 (앱 설정 저장)
 */
export default class Setting extends Model {
  static table = 'settings';

  @field('key') key!: string;
  @field('value') value!: string;
}
