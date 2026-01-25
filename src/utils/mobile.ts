/**
 * Mobile Optimization Utilities
 *
 * 터치 인터랙션, 뷰포트 관리, 제스처 처리
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { gestureThresholds } from '@/styles/physics';

// ============================================================
// DEVICE DETECTION
// ============================================================

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isTouch: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  isSafari: boolean;
  pixelRatio: number;
  screenWidth: number;
  screenHeight: number;
  orientation: 'portrait' | 'landscape';
}

export function getDeviceInfo(): DeviceInfo {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const isTouch = typeof window !== 'undefined' && 'ontouchstart' in window;

  const isIOS = /iPhone|iPad|iPod/.test(ua);
  const isAndroid = /Android/.test(ua);
  const isMobile = /iPhone|iPod|Android.*Mobile/.test(ua);
  const isTablet = /iPad|Android(?!.*Mobile)/.test(ua);
  const isSafari = /Safari/.test(ua) && !/Chrome/.test(ua);

  const screenWidth = typeof window !== 'undefined' ? window.innerWidth : 0;
  const screenHeight = typeof window !== 'undefined' ? window.innerHeight : 0;

  return {
    isMobile,
    isTablet,
    isTouch,
    isIOS,
    isAndroid,
    isSafari,
    pixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio : 1,
    screenWidth,
    screenHeight,
    orientation: screenWidth > screenHeight ? 'landscape' : 'portrait',
  };
}

export function useDeviceInfo(): DeviceInfo {
  const [info, setInfo] = useState<DeviceInfo>(getDeviceInfo);

  useEffect(() => {
    const handleResize = () => {
      setInfo(getDeviceInfo());
    };

    window.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('orientationchange', handleResize);
    };
  }, []);

  return info;
}

// ============================================================
// VIEWPORT MANAGEMENT
// ============================================================

export interface ViewportState {
  width: number;
  height: number;
  safeAreaInsets: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  keyboardHeight: number;
  isKeyboardVisible: boolean;
}

export function useViewport(): ViewportState {
  const [viewport, setViewport] = useState<ViewportState>({
    width: typeof window !== 'undefined' ? window.innerWidth : 0,
    height: typeof window !== 'undefined' ? window.innerHeight : 0,
    safeAreaInsets: { top: 0, right: 0, bottom: 0, left: 0 },
    keyboardHeight: 0,
    isKeyboardVisible: false,
  });

  useEffect(() => {
    const updateViewport = () => {
      // Safe area insets (CSS env() fallback)
      const safeAreaTop = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--sat') || '0'
      );
      const safeAreaBottom = parseInt(
        getComputedStyle(document.documentElement).getPropertyValue('--sab') || '0'
      );

      setViewport((prev) => ({
        ...prev,
        width: window.innerWidth,
        height: window.innerHeight,
        safeAreaInsets: {
          top: safeAreaTop || 47,
          right: 0,
          bottom: safeAreaBottom || 34,
          left: 0,
        },
      }));
    };

    // Virtual keyboard detection (iOS)
    const handleFocus = (e: FocusEvent) => {
      const target = e.target as HTMLElement;
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        // 키보드가 나타날 때 viewport 높이 변화 감지
        setTimeout(() => {
          const keyboardHeight = window.innerHeight - document.documentElement.clientHeight;
          setViewport((prev) => ({
            ...prev,
            keyboardHeight: Math.max(0, keyboardHeight),
            isKeyboardVisible: keyboardHeight > 100,
          }));
        }, 300);
      }
    };

    const handleBlur = () => {
      setViewport((prev) => ({
        ...prev,
        keyboardHeight: 0,
        isKeyboardVisible: false,
      }));
    };

    window.addEventListener('resize', updateViewport);
    document.addEventListener('focusin', handleFocus);
    document.addEventListener('focusout', handleBlur);
    updateViewport();

    return () => {
      window.removeEventListener('resize', updateViewport);
      document.removeEventListener('focusin', handleFocus);
      document.removeEventListener('focusout', handleBlur);
    };
  }, []);

  return viewport;
}

/**
 * 모바일 뷰포트 높이 수정 (100vh 버그 해결)
 */
export function useFullHeight(): string {
  const [height, setHeight] = useState('100vh');

  useEffect(() => {
    const updateHeight = () => {
      const vh = window.innerHeight * 0.01;
      document.documentElement.style.setProperty('--vh', `${vh}px`);
      setHeight(`calc(var(--vh, 1vh) * 100)`);
    };

    updateHeight();
    window.addEventListener('resize', updateHeight);
    window.addEventListener('orientationchange', updateHeight);

    return () => {
      window.removeEventListener('resize', updateHeight);
      window.removeEventListener('orientationchange', updateHeight);
    };
  }, []);

  return height;
}

// ============================================================
// TOUCH HANDLING
// ============================================================

export interface TouchState {
  isPressed: boolean;
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
  deltaX: number;
  deltaY: number;
  velocity: { x: number; y: number };
  duration: number;
}

export function useTouch(
  elementRef: React.RefObject<HTMLElement>,
  options?: {
    onTap?: (x: number, y: number) => void;
    onLongPress?: (x: number, y: number) => void;
    onSwipe?: (direction: 'up' | 'down' | 'left' | 'right', velocity: number) => void;
    onDragStart?: (x: number, y: number) => void;
    onDrag?: (deltaX: number, deltaY: number) => void;
    onDragEnd?: (velocity: { x: number; y: number }) => void;
  }
): TouchState {
  const [state, setState] = useState<TouchState>({
    isPressed: false,
    startX: 0,
    startY: 0,
    currentX: 0,
    currentY: 0,
    deltaX: 0,
    deltaY: 0,
    velocity: { x: 0, y: 0 },
    duration: 0,
  });

  const startTime = useRef(0);
  const lastPosition = useRef({ x: 0, y: 0, time: 0 });
  const longPressTimer = useRef<number | null>(null);
  const isDragging = useRef(false);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const handleTouchStart = (e: TouchEvent) => {
      const touch = e.touches[0];
      startTime.current = Date.now();
      lastPosition.current = { x: touch.clientX, y: touch.clientY, time: Date.now() };

      setState({
        isPressed: true,
        startX: touch.clientX,
        startY: touch.clientY,
        currentX: touch.clientX,
        currentY: touch.clientY,
        deltaX: 0,
        deltaY: 0,
        velocity: { x: 0, y: 0 },
        duration: 0,
      });

      // Long press detection
      if (options?.onLongPress) {
        longPressTimer.current = window.setTimeout(() => {
          if (!isDragging.current) {
            options.onLongPress!(touch.clientX, touch.clientY);
          }
        }, gestureThresholds.longPress.duration);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const touch = e.touches[0];
      const now = Date.now();
      const deltaTime = now - lastPosition.current.time;

      const deltaX = touch.clientX - state.startX;
      const deltaY = touch.clientY - state.startY;

      // Check if dragging
      if (
        !isDragging.current &&
        Math.hypot(deltaX, deltaY) > gestureThresholds.drag.activationDistance
      ) {
        isDragging.current = true;
        if (longPressTimer.current) {
          clearTimeout(longPressTimer.current);
        }
        options?.onDragStart?.(touch.clientX, touch.clientY);
      }

      if (isDragging.current) {
        options?.onDrag?.(
          touch.clientX - lastPosition.current.x,
          touch.clientY - lastPosition.current.y
        );
      }

      const velocityX = deltaTime > 0 ? (touch.clientX - lastPosition.current.x) / deltaTime : 0;
      const velocityY = deltaTime > 0 ? (touch.clientY - lastPosition.current.y) / deltaTime : 0;

      lastPosition.current = { x: touch.clientX, y: touch.clientY, time: now };

      setState((prev) => ({
        ...prev,
        currentX: touch.clientX,
        currentY: touch.clientY,
        deltaX,
        deltaY,
        velocity: { x: velocityX, y: velocityY },
        duration: now - startTime.current,
      }));
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
      }

      const duration = Date.now() - startTime.current;
      const distance = Math.hypot(state.deltaX, state.deltaY);

      // Tap detection
      if (
        !isDragging.current &&
        duration < gestureThresholds.tap.maxDuration &&
        distance < gestureThresholds.tap.maxDistance
      ) {
        options?.onTap?.(state.startX, state.startY);
      }

      // Swipe detection
      if (isDragging.current) {
        const velocity = Math.hypot(state.velocity.x, state.velocity.y);
        if (velocity > gestureThresholds.swipe.velocityThreshold) {
          const absX = Math.abs(state.deltaX);
          const absY = Math.abs(state.deltaY);

          if (absX > absY) {
            options?.onSwipe?.(state.deltaX > 0 ? 'right' : 'left', velocity);
          } else {
            options?.onSwipe?.(state.deltaY > 0 ? 'down' : 'up', velocity);
          }
        }

        options?.onDragEnd?.(state.velocity);
      }

      isDragging.current = false;
      setState((prev) => ({
        ...prev,
        isPressed: false,
        duration,
      }));
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: true });
    element.addEventListener('touchend', handleTouchEnd);
    element.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchEnd);
      if (longPressTimer.current) {
        clearTimeout(longPressTimer.current);
      }
    };
  }, [elementRef, options, state.startX, state.startY, state.deltaX, state.deltaY, state.velocity]);

  return state;
}

// ============================================================
// PINCH ZOOM
// ============================================================

export interface PinchState {
  scale: number;
  centerX: number;
  centerY: number;
  isPinching: boolean;
}

export function usePinchZoom(
  elementRef: React.RefObject<HTMLElement>,
  options?: {
    minScale?: number;
    maxScale?: number;
    onZoom?: (scale: number, center: { x: number; y: number }) => void;
  }
): PinchState {
  const minScale = options?.minScale ?? gestureThresholds.pinch.minScale;
  const maxScale = options?.maxScale ?? gestureThresholds.pinch.maxScale;

  const [state, setState] = useState<PinchState>({
    scale: 1,
    centerX: 0,
    centerY: 0,
    isPinching: false,
  });

  const initialDistance = useRef(0);
  const initialScale = useRef(1);

  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    const getDistance = (touches: TouchList): number => {
      if (touches.length < 2) return 0;
      const dx = touches[0].clientX - touches[1].clientX;
      const dy = touches[0].clientY - touches[1].clientY;
      return Math.hypot(dx, dy);
    };

    const getCenter = (touches: TouchList): { x: number; y: number } => {
      if (touches.length < 2) return { x: 0, y: 0 };
      return {
        x: (touches[0].clientX + touches[1].clientX) / 2,
        y: (touches[0].clientY + touches[1].clientY) / 2,
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        initialDistance.current = getDistance(e.touches);
        initialScale.current = state.scale;
        const center = getCenter(e.touches);
        setState((prev) => ({
          ...prev,
          isPinching: true,
          centerX: center.x,
          centerY: center.y,
        }));
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && state.isPinching) {
        const currentDistance = getDistance(e.touches);
        const center = getCenter(e.touches);

        if (initialDistance.current > 0) {
          let newScale = initialScale.current * (currentDistance / initialDistance.current);
          newScale = Math.max(minScale, Math.min(maxScale, newScale));

          setState((prev) => ({
            ...prev,
            scale: newScale,
            centerX: center.x,
            centerY: center.y,
          }));

          options?.onZoom?.(newScale, center);
        }
      }
    };

    const handleTouchEnd = () => {
      setState((prev) => ({ ...prev, isPinching: false }));
    };

    element.addEventListener('touchstart', handleTouchStart);
    element.addEventListener('touchmove', handleTouchMove);
    element.addEventListener('touchend', handleTouchEnd);
    element.addEventListener('touchcancel', handleTouchEnd);

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
      element.removeEventListener('touchend', handleTouchEnd);
      element.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [elementRef, state.isPinching, state.scale, minScale, maxScale, options]);

  return state;
}

// ============================================================
// SCROLL PREVENTION
// ============================================================

/**
 * 모바일에서 pull-to-refresh 및 오버스크롤 방지
 */
export function usePreventOverscroll(elementRef: React.RefObject<HTMLElement>): void {
  useEffect(() => {
    const element = elementRef.current;
    if (!element) return;

    let startY = 0;

    const handleTouchStart = (e: TouchEvent) => {
      startY = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      const y = e.touches[0].clientY;
      const scrollTop = element.scrollTop;
      const scrollHeight = element.scrollHeight;
      const clientHeight = element.clientHeight;

      // 맨 위에서 아래로 당기거나, 맨 아래에서 위로 당기는 것 방지
      if (
        (scrollTop <= 0 && y > startY) ||
        (scrollTop + clientHeight >= scrollHeight && y < startY)
      ) {
        e.preventDefault();
      }
    };

    element.addEventListener('touchstart', handleTouchStart, { passive: true });
    element.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      element.removeEventListener('touchstart', handleTouchStart);
      element.removeEventListener('touchmove', handleTouchMove);
    };
  }, [elementRef]);
}

// ============================================================
// RESPONSIVE STYLES
// ============================================================

export interface Breakpoints {
  xs: boolean; // < 375px
  sm: boolean; // >= 375px
  md: boolean; // >= 428px
  lg: boolean; // >= 768px
  xl: boolean; // >= 1024px
}

export function useBreakpoints(): Breakpoints {
  const [breakpoints, setBreakpoints] = useState<Breakpoints>({
    xs: false,
    sm: false,
    md: false,
    lg: false,
    xl: false,
  });

  useEffect(() => {
    const updateBreakpoints = () => {
      const width = window.innerWidth;
      setBreakpoints({
        xs: width < 375,
        sm: width >= 375,
        md: width >= 428,
        lg: width >= 768,
        xl: width >= 1024,
      });
    };

    updateBreakpoints();
    window.addEventListener('resize', updateBreakpoints);
    return () => window.removeEventListener('resize', updateBreakpoints);
  }, []);

  return breakpoints;
}

/**
 * 반응형 값 선택
 */
export function useResponsiveValue<T>(values: {
  xs?: T;
  sm?: T;
  md?: T;
  lg?: T;
  xl?: T;
  default: T;
}): T {
  const breakpoints = useBreakpoints();

  return useMemo(() => {
    if (breakpoints.xl && values.xl !== undefined) return values.xl;
    if (breakpoints.lg && values.lg !== undefined) return values.lg;
    if (breakpoints.md && values.md !== undefined) return values.md;
    if (breakpoints.sm && values.sm !== undefined) return values.sm;
    if (breakpoints.xs && values.xs !== undefined) return values.xs;
    return values.default;
  }, [breakpoints, values]);
}

// ============================================================
// HAPTIC OPTIMIZATION
// ============================================================

/**
 * 모바일 최적화된 햅틱 (배터리 절약)
 */
export function useOptimizedHaptic(): {
  trigger: (pattern: number[]) => void;
  isEnabled: boolean;
  setEnabled: (enabled: boolean) => void;
} {
  const [isEnabled, setEnabled] = useState(true);
  const lastTrigger = useRef(0);
  const minInterval = 50; // 최소 50ms 간격

  const trigger = useCallback(
    (pattern: number[]) => {
      if (!isEnabled) return;

      const now = Date.now();
      if (now - lastTrigger.current < minInterval) return;

      lastTrigger.current = now;

      if ('vibrate' in navigator) {
        try {
          navigator.vibrate(pattern);
        } catch {
          // 무시
        }
      }
    },
    [isEnabled]
  );

  return { trigger, isEnabled, setEnabled };
}
