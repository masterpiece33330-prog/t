import { Database } from '@nozbe/watermelondb';
import LokiJSAdapter from '@nozbe/watermelondb/adapters/lokijs';
import { schema } from './schema';
import Project from './models/Project';
import TileModel from './models/TileModel';
import Setting from './models/Setting';

/**
 * WatermelonDB 초기화 (Option D - Step 5)
 *
 * 웹 환경에서는 LokiJS 어댑터 사용
 * React Native/Expo에서는 SQLiteAdapter로 교체 필요
 */

const adapter = new LokiJSAdapter({
  schema,
  useWebWorker: false,
  useIncrementalIndexedDB: true,
  dbName: 'TileSetup',
  onSetUpError: (error: Error) => {
    console.error('Database Setup Error:', error);
  }
});

export const database = new Database({
  adapter,
  modelClasses: [Project, TileModel, Setting]
});

// 컬렉션 shortcuts
export const projectsCollection = database.get<Project>('projects');
export const tilesCollection = database.get<TileModel>('tiles');
export const settingsCollection = database.get<Setting>('settings');

export { Project, TileModel, Setting };
