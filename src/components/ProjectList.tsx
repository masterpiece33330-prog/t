import React, { useEffect, useState, useCallback } from 'react';
import {
  getAllProjects,
  createProject,
  deleteProject,
  parseProjectData,
  exportProjectAsJson,
  importProjectFromJson
} from '@/db/ProjectService';
import { useTileStore } from '@/store/useTileStore';
import type Project from '@/db/models/Project';
import type { TileProject } from '@/types';

/**
 * 프로젝트 목록 UI (Ch 6)
 *
 * 기능:
 * - 프로젝트 목록 표시
 * - 새 프로젝트 생성
 * - 프로젝트 불러오기
 * - 프로젝트 삭제
 * - JSON 내보내기/가져오기
 */

interface ProjectListProps {
  isOpen: boolean;
  onClose: () => void;
  onProjectLoad: (project: TileProject) => void;
}

interface ProjectItem {
  id: string;
  projectId: string;
  projectName: string;
  updatedAt: number;
  tileCount: number;
}

export function ProjectList({ isOpen, onClose, onProjectLoad }: ProjectListProps) {
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [newProjectName, setNewProjectName] = useState('');
  const [showNewProjectForm, setShowNewProjectForm] = useState(false);

  const {
    areaWidth,
    areaHeight,
    tileWidth,
    tileHeight,
    gapSize,
    pattern,
    tiles
  } = useTileStore();

  // 프로젝트 목록 로드
  const loadProjects = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      const allProjects = await getAllProjects();
      const items: ProjectItem[] = allProjects.map((p: Project) => {
        const data = parseProjectData(p);
        return {
          id: p.id,
          projectId: p.projectId,
          projectName: p.projectName,
          updatedAt: data?.updatedAt ?? Date.now(),
          tileCount: data?.tiles.length ?? 0
        };
      });

      // 최근 수정순 정렬
      items.sort((a, b) => b.updatedAt - a.updatedAt);
      setProjects(items);
    } catch (err) {
      setError('프로젝트 목록을 불러오는데 실패했습니다.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadProjects();
    }
  }, [isOpen, loadProjects]);

  // 새 프로젝트 생성
  const handleCreateProject = async () => {
    if (!newProjectName.trim()) {
      setError('프로젝트 이름을 입력하세요.');
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      await createProject(
        newProjectName.trim(),
        {
          areaWidth,
          areaHeight,
          tileWidth,
          tileHeight,
          gapSize,
          pattern,
          startLine: { x: 'LEFT', y: 'TOP' }
        },
        tiles
      );

      setNewProjectName('');
      setShowNewProjectForm(false);
      await loadProjects();
    } catch (err) {
      setError('프로젝트 생성에 실패했습니다.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // 프로젝트 불러오기
  const handleLoadProject = async (projectId: string) => {
    setIsLoading(true);
    setError(null);

    try {
      const allProjects = await getAllProjects();
      const project = allProjects.find((p: Project) => p.projectId === projectId);

      if (!project) {
        setError('프로젝트를 찾을 수 없습니다.');
        return;
      }

      const data = parseProjectData(project);
      if (!data) {
        setError('프로젝트 데이터가 손상되었습니다.');
        return;
      }

      onProjectLoad(data);
      onClose();
    } catch (err) {
      setError('프로젝트 불러오기에 실패했습니다.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // 프로젝트 삭제
  const handleDeleteProject = async (projectId: string) => {
    if (!confirm('정말 삭제하시겠습니까?')) return;

    setIsLoading(true);
    setError(null);

    try {
      await deleteProject(projectId);
      await loadProjects();
    } catch (err) {
      setError('프로젝트 삭제에 실패했습니다.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  // JSON 내보내기
  const handleExport = async (projectId: string) => {
    try {
      const json = await exportProjectAsJson(projectId);
      if (!json) {
        setError('내보내기에 실패했습니다.');
        return;
      }

      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `tile-project-${projectId.slice(0, 8)}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError('내보내기에 실패했습니다.');
      console.error(err);
    }
  };

  // JSON 가져오기
  const handleImport = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsLoading(true);
    setError(null);

    try {
      const text = await file.text();
      const project = await importProjectFromJson(text);

      if (!project) {
        setError('유효하지 않은 프로젝트 파일입니다.');
        return;
      }

      await loadProjects();
    } catch (err) {
      setError('가져오기에 실패했습니다.');
      console.error(err);
    } finally {
      setIsLoading(false);
      event.target.value = '';
    }
  };

  // 날짜 포맷
  const formatDate = (timestamp: number) => {
    return new Date(timestamp).toLocaleDateString('ko-KR', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  if (!isOpen) return null;

  return (
    <div style={styles.overlay}>
      <div style={styles.modal}>
        {/* 헤더 */}
        <div style={styles.header}>
          <h2 style={styles.title}>프로젝트 관리</h2>
          <button style={styles.closeButton} onClick={onClose}>
            ✕
          </button>
        </div>

        {/* 에러 메시지 */}
        {error && <div style={styles.error}>{error}</div>}

        {/* 툴바 */}
        <div style={styles.toolbar}>
          <button
            style={styles.primaryButton}
            onClick={() => setShowNewProjectForm(true)}
          >
            + 새 프로젝트
          </button>
          <label style={styles.importButton}>
            가져오기
            <input
              type="file"
              accept=".json"
              onChange={handleImport}
              style={{ display: 'none' }}
            />
          </label>
        </div>

        {/* 새 프로젝트 폼 */}
        {showNewProjectForm && (
          <div style={styles.newProjectForm}>
            <input
              type="text"
              placeholder="프로젝트 이름"
              value={newProjectName}
              onChange={e => setNewProjectName(e.target.value)}
              style={styles.input}
              autoFocus
            />
            <button style={styles.saveButton} onClick={handleCreateProject}>
              저장
            </button>
            <button
              style={styles.cancelButton}
              onClick={() => {
                setShowNewProjectForm(false);
                setNewProjectName('');
              }}
            >
              취소
            </button>
          </div>
        )}

        {/* 프로젝트 목록 */}
        <div style={styles.list}>
          {isLoading ? (
            <div style={styles.loading}>불러오는 중...</div>
          ) : projects.length === 0 ? (
            <div style={styles.empty}>저장된 프로젝트가 없습니다.</div>
          ) : (
            projects.map(project => (
              <div key={project.id} style={styles.projectItem}>
                <div style={styles.projectInfo}>
                  <div style={styles.projectName}>{project.projectName}</div>
                  <div style={styles.projectMeta}>
                    타일 {project.tileCount.toLocaleString()}개 · {formatDate(project.updatedAt)}
                  </div>
                </div>
                <div style={styles.projectActions}>
                  <button
                    style={styles.actionButton}
                    onClick={() => handleLoadProject(project.projectId)}
                  >
                    불러오기
                  </button>
                  <button
                    style={styles.actionButton}
                    onClick={() => handleExport(project.projectId)}
                  >
                    내보내기
                  </button>
                  <button
                    style={styles.deleteButton}
                    onClick={() => handleDeleteProject(project.projectId)}
                  >
                    삭제
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000
  },
  modal: {
    background: 'white',
    borderRadius: '12px',
    width: '90%',
    maxWidth: '600px',
    maxHeight: '80vh',
    display: 'flex',
    flexDirection: 'column',
    boxShadow: '0 4px 20px rgba(0, 0, 0, 0.15)'
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb'
  },
  title: {
    margin: 0,
    fontSize: '18px',
    fontWeight: 600
  },
  closeButton: {
    background: 'none',
    border: 'none',
    fontSize: '20px',
    cursor: 'pointer',
    color: '#6b7280'
  },
  error: {
    margin: '12px 20px 0',
    padding: '10px 14px',
    background: '#fef2f2',
    color: '#dc2626',
    borderRadius: '6px',
    fontSize: '14px'
  },
  toolbar: {
    display: 'flex',
    gap: '10px',
    padding: '16px 20px',
    borderBottom: '1px solid #e5e7eb'
  },
  primaryButton: {
    padding: '8px 16px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 500
  },
  importButton: {
    padding: '8px 16px',
    background: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  newProjectForm: {
    display: 'flex',
    gap: '10px',
    padding: '16px 20px',
    background: '#f9fafb',
    borderBottom: '1px solid #e5e7eb'
  },
  input: {
    flex: 1,
    padding: '8px 12px',
    border: '1px solid #d1d5db',
    borderRadius: '6px',
    fontSize: '14px'
  },
  saveButton: {
    padding: '8px 16px',
    background: '#22c55e',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  cancelButton: {
    padding: '8px 16px',
    background: '#6b7280',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px'
  },
  list: {
    flex: 1,
    overflowY: 'auto',
    padding: '8px 0'
  },
  loading: {
    padding: '40px',
    textAlign: 'center',
    color: '#6b7280'
  },
  empty: {
    padding: '40px',
    textAlign: 'center',
    color: '#9ca3af'
  },
  projectItem: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: '12px 20px',
    borderBottom: '1px solid #f3f4f6'
  },
  projectInfo: {
    flex: 1
  },
  projectName: {
    fontSize: '15px',
    fontWeight: 500,
    color: '#111827'
  },
  projectMeta: {
    fontSize: '13px',
    color: '#6b7280',
    marginTop: '2px'
  },
  projectActions: {
    display: 'flex',
    gap: '8px'
  },
  actionButton: {
    padding: '6px 12px',
    background: '#f3f4f6',
    color: '#374151',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px'
  },
  deleteButton: {
    padding: '6px 12px',
    background: '#fef2f2',
    color: '#dc2626',
    border: 'none',
    borderRadius: '4px',
    cursor: 'pointer',
    fontSize: '13px'
  }
};

export default ProjectList;
