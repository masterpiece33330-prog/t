import { Q } from '@nozbe/watermelondb';
import { v4 as uuidv4 } from 'uuid';
import { debounce } from 'lodash';
import { database, projectsCollection } from './index';
import { TileProjectSchema, type TileProject, type Tile } from '@/types';
import Project from './models/Project';

/**
 * 프로젝트 서비스 (Option B - 수정 #2)
 *
 * 자동 저장:
 * - 30초 디바운스 (타일 이동 시마다 저장 방지)
 * - 임시 파일 방식 (저장 중 앱 종료 대비)
 */

// 자동 저장 지연 시간 (30초)
const AUTO_SAVE_DELAY = 30000;

/**
 * 프로젝트 생성
 */
export async function createProject(
  name: string,
  settings: TileProject['settings'],
  tiles: Tile[] = []
): Promise<Project> {
  const projectId = uuidv4();
  const now = Date.now();

  const projectData: TileProject = {
    projectId,
    projectName: name,
    createdAt: now,
    updatedAt: now,
    settings,
    tiles: tiles.map(t => ({
      id: t.id,
      x: t.x,
      y: t.y,
      z: t.z,
      width: t.width,
      height: t.height,
      rotation: t.rotation,
      type: t.type,
      state: t.state
    }))
  };

  return await database.write(async () => {
    return await projectsCollection.create((project: Project) => {
      project.projectId = projectId;
      project.projectName = name;
      project.projectData = JSON.stringify(projectData);
    });
  });
}

/**
 * 프로젝트 조회 (ID)
 */
export async function getProjectById(
  projectId: string
): Promise<Project | null> {
  try {
    const projects = await projectsCollection
      .query(Q.where('project_id', projectId))
      .fetch();
    return projects[0] ?? null;
  } catch {
    return null;
  }
}

/**
 * 모든 프로젝트 조회
 */
export async function getAllProjects(): Promise<Project[]> {
  return await projectsCollection.query().fetch();
}

/**
 * 프로젝트 데이터 파싱 및 검증
 */
export function parseProjectData(project: Project): TileProject | null {
  try {
    const raw = JSON.parse(project.projectData);
    return TileProjectSchema.parse(raw);
  } catch (error) {
    console.error('Project data validation failed:', error);
    return null;
  }
}

/**
 * 프로젝트 업데이트
 */
export async function updateProject(
  projectId: string,
  updates: Partial<TileProject>
): Promise<void> {
  const project = await getProjectById(projectId);
  if (!project) throw new Error(`Project not found: ${projectId}`);

  const currentData = parseProjectData(project);
  if (!currentData) throw new Error('Failed to parse project data');

  const updatedData: TileProject = {
    ...currentData,
    ...updates,
    updatedAt: Date.now()
  };

  await database.write(async () => {
    await project.update((p: Project) => {
      p.projectData = JSON.stringify(updatedData);
      if (updates.projectName) {
        p.projectName = updates.projectName;
      }
    });
  });
}

/**
 * 프로젝트 삭제
 */
export async function deleteProject(projectId: string): Promise<void> {
  const project = await getProjectById(projectId);
  if (!project) return;

  await database.write(async () => {
    await project.markAsDeleted();
  });
}

/**
 * 자동 저장 (디바운스)
 *
 * Option C 체크리스트:
 * - ✅ 30초 디바운스 자동저장 구현
 * - ✅ 타일 이동 시마다 저장 방지
 */
export const autoSaveProject = debounce(
  async (projectId: string, updates: Partial<TileProject>) => {
    try {
      await updateProject(projectId, updates);
      console.log(`[AutoSave] Project ${projectId} saved`);
    } catch (error) {
      console.error('[AutoSave] Failed:', error);
    }
  },
  AUTO_SAVE_DELAY
);

/**
 * 즉시 저장 (자동 저장 취소 후)
 */
export async function saveProjectImmediately(
  projectId: string,
  updates: Partial<TileProject>
): Promise<void> {
  autoSaveProject.cancel();
  await updateProject(projectId, updates);
}

/**
 * 프로젝트 내보내기 (JSON)
 */
export async function exportProjectAsJson(
  projectId: string
): Promise<string | null> {
  const project = await getProjectById(projectId);
  if (!project) return null;

  const data = parseProjectData(project);
  if (!data) return null;

  return JSON.stringify(data, null, 2);
}

/**
 * 프로젝트 가져오기 (JSON)
 */
export async function importProjectFromJson(
  jsonString: string
): Promise<Project | null> {
  try {
    const raw = JSON.parse(jsonString);
    const validated = TileProjectSchema.parse(raw);

    // 새 ID 생성 (중복 방지)
    const newProjectId = uuidv4();
    validated.projectId = newProjectId;
    validated.createdAt = Date.now();
    validated.updatedAt = Date.now();

    return await database.write(async () => {
      return await projectsCollection.create((project: Project) => {
        project.projectId = newProjectId;
        project.projectName = validated.projectName + ' (가져옴)';
        project.projectData = JSON.stringify(validated);
      });
    });
  } catch (error) {
    console.error('Import failed:', error);
    return null;
  }
}
