import { Database } from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';
import { schema } from './schema';
import Project from './models/Project';
import TileModel from './models/TileModel';
import Setting from './models/Setting';

/**
 * WatermelonDB 초기화 (Option D - Step 5)
 *
 * 플랫폼별 어댑터 분기:
 * - 웹: LokiJS 어댑터 (IndexedDB 기반)
 * - React Native/Expo: SQLiteAdapter (네이티브 SQLite)
 */

// 플랫폼 감지
const isReactNative = typeof navigator !== 'undefined' && navigator.product === 'ReactNative';

/**
 * 어댑터 생성 함수
 * React Native 환경에서는 SQLiteAdapter를 동적 import해야 함
 */
function createAdapter() {
  if (isReactNative) {
    // React Native/Expo 환경
    // 주의: 실제 RN 환경에서는 다음과 같이 사용:
    // import SQLiteAdapter from '@nozbe/watermelondb/adapters/sqlite';
    // return new SQLiteAdapter({ schema, jsi: false, dbName: 'TileSetup' });
    console.warn(
      '[DB] React Native detected. Please configure SQLiteAdapter in db/index.ts'
    );
  }

  // 웹 환경 (기본)
  return new LokiJSAdapter({
    schema,
    useWebWorker: false,
    useIncrementalIndexedDB: true,
    dbName: 'TileSetup',
    onSetUpError: (error: Error) => {
      console.error('Database Setup Error:', error);
    }
  });
}

const adapter = createAdapter();

export const database = new Database({
  adapter,
  modelClasses: [Project, TileModel, Setting]
});

// 컬렉션 shortcuts
export const projectsCollection = database.get<Project>('projects');
export const tilesCollection = database.get<TileModel>('tiles');
export const settingsCollection = database.get<Setting>('settings');

export { Project, TileModel, Setting };
