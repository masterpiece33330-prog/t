/**
 * Lazy Loading Utilities
 *
 * 코드 스플리팅과 동적 임포트를 위한 유틸리티
 */

import React, { lazy, Suspense, ComponentType } from 'react';

// ============================================================
// LAZY COMPONENT LOADER
// ============================================================

interface LazyComponentOptions {
  fallback?: React.ReactNode;
  errorFallback?: React.ReactNode;
  delay?: number;
}

/**
 * 향상된 lazy 로더 with 로딩 상태
 */
export function lazyLoad<T extends ComponentType<any>>(
  importFn: () => Promise<{ default: T }>,
  options: LazyComponentOptions = {}
): React.LazyExoticComponent<T> {
  const { delay = 0 } = options;

  if (delay > 0) {
    return lazy(() =>
      Promise.all([
        importFn(),
        new Promise((resolve) => setTimeout(resolve, delay)),
      ]).then(([module]) => module)
    );
  }

  return lazy(importFn);
}

/**
 * Suspense 래퍼 컴포넌트
 */
export function LazyWrapper({
  children,
  fallback = null,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  return React.createElement(Suspense, { fallback }, children);
}

// ============================================================
// PRELOAD UTILITIES
// ============================================================

type PreloadFunction = () => Promise<any>;

const preloadCache = new Set<string>();

/**
 * 컴포넌트 미리 로드
 */
export function preloadComponent(
  key: string,
  importFn: PreloadFunction
): void {
  if (preloadCache.has(key)) return;

  preloadCache.add(key);
  importFn().catch(() => {
    preloadCache.delete(key);
  });
}

/**
 * 유휴 시간에 컴포넌트 미리 로드
 */
export function preloadOnIdle(
  key: string,
  importFn: PreloadFunction
): void {
  if (preloadCache.has(key)) return;

  if ('requestIdleCallback' in window) {
    requestIdleCallback(() => {
      preloadComponent(key, importFn);
    });
  } else {
    setTimeout(() => {
      preloadComponent(key, importFn);
    }, 200);
  }
}

/**
 * 인터섹션 옵저버로 뷰포트 진입 시 로드
 */
export function preloadOnVisible(
  key: string,
  importFn: PreloadFunction,
  element: HTMLElement | null
): () => void {
  if (!element || preloadCache.has(key)) {
    return () => {};
  }

  const observer = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        preloadComponent(key, importFn);
        observer.disconnect();
      }
    },
    { rootMargin: '100px' }
  );

  observer.observe(element);

  return () => observer.disconnect();
}

// ============================================================
// LAZY LOADED COMPONENTS
// ============================================================

/**
 * 3D 뷰어 컴포넌트 (무거움 - 지연 로드)
 */
export const LazyScene3D = lazyLoad(
  () => import('@/components/3d/Scene3D').then(m => ({ default: m.Scene3D })),
  { delay: 0 }
);

/**
 * 하이브리드 타일 렌더러 (무거움 - 지연 로드)
 */
export const LazyHybridTileRenderer = lazyLoad(
  () => import('@/components/3d/HybridTileRenderer').then(m => ({ default: m.HybridTileRenderer }))
);

/**
 * 벽면 시스템 (지연 로드)
 */
export const LazyWallSurfaces = lazyLoad(
  () => import('@/components/3d/WallSurfaces').then(m => ({ default: m.WallSurfaces }))
);

/**
 * 프로젝트 목록 (모달이므로 지연 로드)
 */
export const LazyProjectList = lazyLoad(
  () => import('@/components/ProjectList').then(m => ({ default: m.ProjectList }))
);

/**
 * PoC 테스트 컴포넌트 (선택적 기능이므로 지연 로드)
 */
export const LazyTilesPOC = lazyLoad(
  () => import('@/components/TilesPOC').then(m => ({ default: m.TilesPOC }))
);

/**
 * 수량 입력 화면 (화면 전환 시 로드)
 */
export const LazyQuantityInputScreen = lazyLoad(
  () => import('@/components/QuantityInput').then(m => ({ default: m.QuantityInputScreen }))
);

/**
 * 에디터 뷰 (화면 전환 시 로드)
 */
export const LazyEditorView = lazyLoad(
  () => import('@/components/EditorView').then(m => ({ default: m.EditorView }))
);

/**
 * 하단 컨텍스트 패널 (선택적 기능)
 */
export const LazyBottomContextPanel = lazyLoad(
  () => import('@/components/BottomPanel').then(m => ({ default: m.BottomContextPanel }))
);

// ============================================================
// PRELOAD TRIGGERS
// ============================================================

/**
 * 핵심 컴포넌트 미리 로드 (앱 시작 후)
 */
export function preloadCoreComponents(): void {
  preloadOnIdle('Scene3D', () => import('@/components/3d/Scene3D'));
  preloadOnIdle('TileViewer', () => import('@/components/TileViewer'));
}

/**
 * 에디터 관련 컴포넌트 미리 로드
 */
export function preloadEditorComponents(): void {
  preloadOnIdle('EditorView', () => import('@/components/EditorView'));
  preloadOnIdle('BottomPanel', () => import('@/components/BottomPanel'));
  preloadOnIdle('HybridTileRenderer', () => import('@/components/3d/HybridTileRenderer'));
}

/**
 * 프로젝트 관련 컴포넌트 미리 로드
 */
export function preloadProjectComponents(): void {
  preloadOnIdle('ProjectList', () => import('@/components/ProjectList'));
}

// ============================================================
// HOOKS
// ============================================================

import { useEffect, useRef } from 'react';

/**
 * 컴포넌트 마운트 시 미리 로드 훅
 */
export function usePreload(
  preloadFn: () => void,
  deps: React.DependencyList = []
): void {
  useEffect(() => {
    preloadFn();
  }, deps);
}

/**
 * 요소가 뷰포트에 보일 때 미리 로드 훅
 */
export function usePreloadOnVisible(
  key: string,
  importFn: PreloadFunction
): React.RefObject<HTMLDivElement> {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cleanup = preloadOnVisible(key, importFn, ref.current);
    return cleanup;
  }, [key, importFn]);

  return ref;
}
