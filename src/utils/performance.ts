/**
 * Performance Optimization Utilities
 *
 * 대규모 타일 세트 처리를 위한 최적화 유틸리티
 */

import { useMemo, useCallback, useRef, useEffect } from 'react';

// ============================================================
// VIRTUALIZATION
// ============================================================

/**
 * 뷰포트 기반 가상화를 위한 타일 필터링
 */
export interface ViewportBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export function filterVisibleTiles<T extends { x: number; y: number; width: number; height: number }>(
  tiles: T[],
  viewport: ViewportBounds,
  padding: number = 100
): T[] {
  const expandedViewport = {
    x: viewport.x - padding,
    y: viewport.y - padding,
    width: viewport.width + padding * 2,
    height: viewport.height + padding * 2,
  };

  return tiles.filter((tile) => {
    return (
      tile.x + tile.width >= expandedViewport.x &&
      tile.x <= expandedViewport.x + expandedViewport.width &&
      tile.y + tile.height >= expandedViewport.y &&
      tile.y <= expandedViewport.y + expandedViewport.height
    );
  });
}

// ============================================================
// OBJECT POOLING
// ============================================================

/**
 * 객체 풀 - 메모리 재사용으로 GC 압박 감소
 */
export class ObjectPool<T> {
  private pool: T[] = [];
  private createFn: () => T;
  private resetFn: (obj: T) => void;
  private maxSize: number;

  constructor(
    createFn: () => T,
    resetFn: (obj: T) => void,
    initialSize: number = 100,
    maxSize: number = 1000
  ) {
    this.createFn = createFn;
    this.resetFn = resetFn;
    this.maxSize = maxSize;

    // 초기 풀 생성
    for (let i = 0; i < initialSize; i++) {
      this.pool.push(createFn());
    }
  }

  acquire(): T {
    if (this.pool.length > 0) {
      return this.pool.pop()!;
    }
    return this.createFn();
  }

  release(obj: T): void {
    if (this.pool.length < this.maxSize) {
      this.resetFn(obj);
      this.pool.push(obj);
    }
  }

  clear(): void {
    this.pool.length = 0;
  }

  get size(): number {
    return this.pool.length;
  }
}

// ============================================================
// BATCH PROCESSING
// ============================================================

/**
 * 대규모 배열을 청크로 나누어 처리
 */
export async function processBatched<T, R>(
  items: T[],
  processor: (batch: T[]) => R[],
  batchSize: number = 1000,
  onProgress?: (processed: number, total: number) => void
): Promise<R[]> {
  const results: R[] = [];
  const totalItems = items.length;

  for (let i = 0; i < totalItems; i += batchSize) {
    const batch = items.slice(i, i + batchSize);
    const batchResults = processor(batch);
    results.push(...batchResults);

    if (onProgress) {
      onProgress(Math.min(i + batchSize, totalItems), totalItems);
    }

    // UI 블로킹 방지
    if (i + batchSize < totalItems) {
      await new Promise((resolve) => setTimeout(resolve, 0));
    }
  }

  return results;
}

/**
 * requestIdleCallback을 사용한 저우선순위 처리
 */
export function processWhenIdle<T>(
  items: T[],
  processor: (item: T, index: number) => void,
  onComplete?: () => void
): () => void {
  let index = 0;
  let cancelled = false;

  const processNext = (deadline: IdleDeadline) => {
    if (cancelled) return;

    while (index < items.length && deadline.timeRemaining() > 0) {
      processor(items[index], index);
      index++;
    }

    if (index < items.length) {
      requestIdleCallback(processNext);
    } else if (onComplete) {
      onComplete();
    }
  };

  // Fallback for browsers without requestIdleCallback
  if ('requestIdleCallback' in window) {
    requestIdleCallback(processNext);
  } else {
    setTimeout(() => {
      items.forEach(processor);
      onComplete?.();
    }, 0);
  }

  return () => {
    cancelled = true;
  };
}

// ============================================================
// MEMOIZATION
// ============================================================

/**
 * LRU 캐시 기반 메모이제이션
 */
export class LRUCache<K, V> {
  private cache = new Map<K, V>();
  private maxSize: number;

  constructor(maxSize: number = 100) {
    this.maxSize = maxSize;
  }

  get(key: K): V | undefined {
    const value = this.cache.get(key);
    if (value !== undefined) {
      // 최근 사용으로 이동
      this.cache.delete(key);
      this.cache.set(key, value);
    }
    return value;
  }

  set(key: K, value: V): void {
    if (this.cache.has(key)) {
      this.cache.delete(key);
    } else if (this.cache.size >= this.maxSize) {
      // 가장 오래된 항목 삭제
      const firstKey = this.cache.keys().next().value;
      if (firstKey !== undefined) {
        this.cache.delete(firstKey);
      }
    }
    this.cache.set(key, value);
  }

  has(key: K): boolean {
    return this.cache.has(key);
  }

  clear(): void {
    this.cache.clear();
  }

  get size(): number {
    return this.cache.size;
  }
}

/**
 * 계산 결과 캐싱 (타일 계산용)
 */
const calculationCache = new LRUCache<string, any>(50);

export function getCachedCalculation<T>(
  key: string,
  calculator: () => T
): T {
  const cached = calculationCache.get(key);
  if (cached !== undefined) {
    return cached;
  }

  const result = calculator();
  calculationCache.set(key, result);
  return result;
}

export function invalidateCalculationCache(): void {
  calculationCache.clear();
}

// ============================================================
// THROTTLING & DEBOUNCING
// ============================================================

/**
 * RAF 기반 쓰로틀링
 */
export function rafThrottle<T extends (...args: any[]) => any>(
  fn: T
): (...args: Parameters<T>) => void {
  let rafId: number | null = null;
  let lastArgs: Parameters<T> | null = null;

  return (...args: Parameters<T>) => {
    lastArgs = args;

    if (rafId === null) {
      rafId = requestAnimationFrame(() => {
        if (lastArgs) {
          fn(...lastArgs);
        }
        rafId = null;
      });
    }
  };
}

/**
 * 리딩 엣지 쓰로틀 (즉시 실행 + 쓰로틀)
 */
export function leadingThrottle<T extends (...args: any[]) => any>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => void {
  let lastCall = 0;

  return (...args: Parameters<T>) => {
    const now = Date.now();
    if (now - lastCall >= wait) {
      lastCall = now;
      fn(...args);
    }
  };
}

// ============================================================
// HOOKS
// ============================================================

/**
 * 가상화된 타일 리스트 훅
 */
export function useVirtualizedTiles<T extends { x: number; y: number; width: number; height: number }>(
  tiles: T[],
  viewport: ViewportBounds | null,
  padding: number = 200
): T[] {
  return useMemo(() => {
    if (!viewport) return tiles;
    return filterVisibleTiles(tiles, viewport, padding);
  }, [tiles, viewport, padding]);
}

/**
 * RAF 쓰로틀된 콜백 훅
 */
export function useRafCallback<T extends (...args: any[]) => any>(
  callback: T
): T {
  const rafId = useRef<number | null>(null);
  const lastArgs = useRef<Parameters<T> | null>(null);

  return useCallback(
    ((...args: Parameters<T>) => {
      lastArgs.current = args;

      if (rafId.current === null) {
        rafId.current = requestAnimationFrame(() => {
          if (lastArgs.current) {
            callback(...lastArgs.current);
          }
          rafId.current = null;
        });
      }
    }) as T,
    [callback]
  );
}

/**
 * 성능 측정 훅
 */
export function usePerformanceMonitor(label: string): {
  startMeasure: () => void;
  endMeasure: () => number;
  getAverageTime: () => number;
} {
  const measurements = useRef<number[]>([]);
  const startTime = useRef<number>(0);

  const startMeasure = useCallback(() => {
    startTime.current = performance.now();
  }, []);

  const endMeasure = useCallback(() => {
    const duration = performance.now() - startTime.current;
    measurements.current.push(duration);

    // 최근 100개만 유지
    if (measurements.current.length > 100) {
      measurements.current.shift();
    }

    return duration;
  }, []);

  const getAverageTime = useCallback(() => {
    if (measurements.current.length === 0) return 0;
    const sum = measurements.current.reduce((a, b) => a + b, 0);
    return sum / measurements.current.length;
  }, []);

  return { startMeasure, endMeasure, getAverageTime };
}

// ============================================================
// WEBGL OPTIMIZATION
// ============================================================

/**
 * WebGL 리소스 정리 헬퍼
 */
export function disposeThreeResources(object: any): void {
  if (!object) return;

  // Geometry 정리
  if (object.geometry) {
    object.geometry.dispose();
  }

  // Material 정리
  if (object.material) {
    if (Array.isArray(object.material)) {
      object.material.forEach((m: any) => {
        disposeMaterial(m);
      });
    } else {
      disposeMaterial(object.material);
    }
  }

  // 자식 재귀 정리
  if (object.children) {
    object.children.forEach((child: any) => {
      disposeThreeResources(child);
    });
  }
}

function disposeMaterial(material: any): void {
  if (!material) return;

  // Texture 정리
  const textureProps = [
    'map', 'lightMap', 'bumpMap', 'normalMap', 'specularMap',
    'envMap', 'alphaMap', 'aoMap', 'displacementMap', 'emissiveMap',
    'gradientMap', 'metalnessMap', 'roughnessMap',
  ];

  textureProps.forEach((prop) => {
    if (material[prop]) {
      material[prop].dispose();
    }
  });

  material.dispose();
}

// ============================================================
// MEMORY MONITORING
// ============================================================

/**
 * 메모리 사용량 확인 (Chrome only)
 */
export function getMemoryUsage(): {
  usedJSHeapSize: number;
  totalJSHeapSize: number;
  jsHeapSizeLimit: number;
} | null {
  if ('memory' in performance) {
    const memory = (performance as any).memory;
    return {
      usedJSHeapSize: memory.usedJSHeapSize,
      totalJSHeapSize: memory.totalJSHeapSize,
      jsHeapSizeLimit: memory.jsHeapSizeLimit,
    };
  }
  return null;
}

/**
 * 메모리 사용량 로깅
 */
export function logMemoryUsage(label: string): void {
  const memory = getMemoryUsage();
  if (memory) {
    const usedMB = (memory.usedJSHeapSize / 1024 / 1024).toFixed(2);
    const totalMB = (memory.totalJSHeapSize / 1024 / 1024).toFixed(2);
    console.log(`[Memory ${label}] Used: ${usedMB}MB / Total: ${totalMB}MB`);
  }
}
