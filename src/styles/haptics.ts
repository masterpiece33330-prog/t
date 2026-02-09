/**
 * TILE SET UP Haptic Feedback Patterns
 *
 * iOS/Android 햅틱 피드백 시스템
 * Web: Vibration API fallback
 * Native: React Native Haptics
 */

// ============================================================
// HAPTIC TYPES
// ============================================================

export type HapticStyle =
  | 'light'
  | 'medium'
  | 'heavy'
  | 'soft'
  | 'rigid'
  | 'selection'
  | 'success'
  | 'warning'
  | 'error';

export type NotificationType = 'success' | 'warning' | 'error';

// ============================================================
// HAPTIC PATTERNS (Vibration durations in ms)
// ============================================================

export const hapticPatterns = {
  /**
   * 키패드 탭
   * - 가벼운 피드백
   */
  keypadTap: {
    style: 'light' as HapticStyle,
    vibration: [10],
    intensity: 0.4,
  },

  /**
   * 버튼 탭
   * - 중간 강도
   */
  buttonTap: {
    style: 'medium' as HapticStyle,
    vibration: [15],
    intensity: 0.6,
  },

  /**
   * 선택 변경
   * - Selection feedback
   */
  selection: {
    style: 'selection' as HapticStyle,
    vibration: [5],
    intensity: 0.3,
  },

  /**
   * 토글 전환
   * - 짧고 선명한 피드백
   */
  toggle: {
    style: 'rigid' as HapticStyle,
    vibration: [8],
    intensity: 0.5,
  },

  /**
   * 슬라이더 스냅
   * - 값이 스냅될 때
   */
  sliderSnap: {
    style: 'light' as HapticStyle,
    vibration: [5],
    intensity: 0.3,
  },

  /**
   * 드래그 시작
   */
  dragStart: {
    style: 'medium' as HapticStyle,
    vibration: [20],
    intensity: 0.5,
  },

  /**
   * 드래그 종료/드롭
   */
  dragEnd: {
    style: 'heavy' as HapticStyle,
    vibration: [25],
    intensity: 0.7,
  },

  /**
   * 타일 선택
   */
  tileSelect: {
    style: 'medium' as HapticStyle,
    vibration: [15],
    intensity: 0.5,
  },

  /**
   * 타일 분할
   */
  tileSplit: {
    style: 'heavy' as HapticStyle,
    vibration: [10, 50, 20],
    intensity: 0.8,
  },

  /**
   * 뷰 전환 (2D/3D)
   */
  viewSwitch: {
    style: 'medium' as HapticStyle,
    vibration: [15, 30, 10],
    intensity: 0.6,
  },

  /**
   * 성공
   */
  success: {
    style: 'success' as HapticStyle,
    vibration: [10, 50, 10, 50, 20],
    intensity: 0.7,
  },

  /**
   * 경고
   */
  warning: {
    style: 'warning' as HapticStyle,
    vibration: [30, 50, 30],
    intensity: 0.8,
  },

  /**
   * 에러
   */
  error: {
    style: 'error' as HapticStyle,
    vibration: [50, 100, 50, 100, 50],
    intensity: 1.0,
  },

  /**
   * 롱 프레스 인식
   */
  longPress: {
    style: 'heavy' as HapticStyle,
    vibration: [30],
    intensity: 0.8,
  },

  /**
   * 삭제 확인
   */
  delete: {
    style: 'heavy' as HapticStyle,
    vibration: [20, 30, 40],
    intensity: 0.9,
  },

  /**
   * 저장 완료
   */
  save: {
    style: 'success' as HapticStyle,
    vibration: [10, 30, 15],
    intensity: 0.6,
  },
} as const;

// ============================================================
// HAPTIC ENGINE
// ============================================================

class HapticEngine {
  private isSupported: boolean;
  private isEnabled: boolean = true;

  constructor() {
    this.isSupported = this.checkSupport();
  }

  private checkSupport(): boolean {
    // React Native 환경 체크
    if (typeof navigator !== 'undefined' && navigator.product === 'ReactNative') {
      return true; // Native에서는 별도 모듈 사용
    }

    // Web Vibration API 체크
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      return true;
    }

    return false;
  }

  /**
   * 햅틱 활성화/비활성화
   */
  setEnabled(enabled: boolean): void {
    this.isEnabled = enabled;
  }

  /**
   * 햅틱 지원 여부
   */
  getSupport(): { supported: boolean; platform: string } {
    const isReactNative =
      typeof navigator !== 'undefined' && navigator.product === 'ReactNative';

    return {
      supported: this.isSupported,
      platform: isReactNative ? 'native' : 'web',
    };
  }

  /**
   * 햅틱 실행
   */
  trigger(pattern: keyof typeof hapticPatterns): void {
    if (!this.isEnabled || !this.isSupported) return;

    const config = hapticPatterns[pattern];

    // Web: Vibration API
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(config.vibration);
      } catch {
        // 무시 - 일부 브라우저에서 실패할 수 있음
      }
    }

    // React Native 환경에서는 별도 처리 필요
    // import * as Haptics from 'expo-haptics';
    // Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  }

  /**
   * iOS 스타일 Impact 피드백
   */
  impact(style: 'light' | 'medium' | 'heavy'): void {
    if (!this.isEnabled || !this.isSupported) return;

    const patterns = {
      light: [5],
      medium: [15],
      heavy: [30],
    };

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(patterns[style]);
      } catch {
        // 무시
      }
    }
  }

  /**
   * iOS 스타일 Notification 피드백
   */
  notification(type: NotificationType): void {
    if (!this.isEnabled || !this.isSupported) return;

    const pattern = hapticPatterns[type];

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(pattern.vibration);
      } catch {
        // 무시
      }
    }
  }

  /**
   * Selection 피드백
   */
  selection(): void {
    this.trigger('selection');
  }

  /**
   * 커스텀 진동 패턴
   */
  custom(vibrationPattern: number[]): void {
    if (!this.isEnabled || !this.isSupported) return;

    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(vibrationPattern);
      } catch {
        // 무시
      }
    }
  }

  /**
   * 진동 중지
   */
  cancel(): void {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(0);
      } catch {
        // 무시
      }
    }
  }
}

// ============================================================
// SINGLETON INSTANCE
// ============================================================

export const haptics = new HapticEngine();

// ============================================================
// REACT HOOK
// ============================================================

import { useCallback, useMemo } from 'react';

export function useHaptics() {
  const trigger = useCallback((pattern: keyof typeof hapticPatterns) => {
    haptics.trigger(pattern);
  }, []);

  const impact = useCallback((style: 'light' | 'medium' | 'heavy') => {
    haptics.impact(style);
  }, []);

  const notification = useCallback((type: NotificationType) => {
    haptics.notification(type);
  }, []);

  const selection = useCallback(() => {
    haptics.selection();
  }, []);

  const support = useMemo(() => haptics.getSupport(), []);

  return {
    trigger,
    impact,
    notification,
    selection,
    isSupported: support.supported,
    platform: support.platform,
    setEnabled: haptics.setEnabled.bind(haptics),
    cancel: haptics.cancel.bind(haptics),
  };
}

// ============================================================
// EXPORTS
// ============================================================

export type HapticPattern = keyof typeof hapticPatterns;

export default haptics;
