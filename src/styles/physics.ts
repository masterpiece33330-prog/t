/**
 * TILE SET UP Physics Constants
 *
 * Spring animation configs and gesture thresholds
 * Based on react-spring / framer-motion conventions
 */

// ============================================================
// SPRING CONFIGURATIONS
// ============================================================

export const springConfigs = {
  /**
   * 버튼 스케일 효과
   * - 빠른 반응, 약간의 바운스
   */
  buttonScale: {
    tension: 300,
    friction: 20,
    mass: 1,
  },

  /**
   * 슬라이드 업 (바텀시트, 패널)
   * - 부드럽고 자연스러운 등장
   */
  slideUp: {
    tension: 280,
    friction: 25,
    mass: 1,
  },

  /**
   * 입력 전환
   * - 숫자 변경 시 사용
   */
  inputChange: {
    tension: 400,
    friction: 30,
    mass: 1,
  },

  /**
   * 카메라 이동 (3D)
   * - 매우 부드러운 전환
   */
  camera: {
    tension: 170,
    friction: 26,
    mass: 1,
  },

  /**
   * 드래그 해제
   * - 탄성 있는 복귀
   */
  dragRelease: {
    tension: 200,
    friction: 22,
    mass: 0.8,
  },

  /**
   * 부드러운 전환
   * - 페이지 전환, 모달
   */
  gentle: {
    tension: 120,
    friction: 14,
    mass: 1,
  },

  /**
   * 빠른 반응
   * - 호버, 포커스 효과
   */
  snappy: {
    tension: 400,
    friction: 28,
    mass: 1,
  },

  /**
   * 강조 바운스
   * - 성공/완료 애니메이션
   */
  bouncy: {
    tension: 300,
    friction: 10,
    mass: 1,
  },

  /**
   * 무거운 느낌
   * - 큰 요소 이동
   */
  heavy: {
    tension: 200,
    friction: 30,
    mass: 2,
  },

  /**
   * 즉각 반응 (거의 스프링 없음)
   */
  instant: {
    tension: 500,
    friction: 40,
    mass: 1,
  },
} as const;

// ============================================================
// GESTURE THRESHOLDS
// ============================================================

export const gestureThresholds = {
  /**
   * 탭 인식
   */
  tap: {
    maxDistance: 10,        // px - 탭으로 인식할 최대 이동 거리
    maxDuration: 300,       // ms - 탭으로 인식할 최대 시간
  },

  /**
   * 롱 프레스
   */
  longPress: {
    duration: 500,          // ms - 롱 프레스 인식 시간
    maxMovement: 5,         // px - 허용 이동 거리
  },

  /**
   * 스와이프 (dismiss 등)
   */
  swipe: {
    velocityThreshold: 0.5, // velocity - 스와이프로 인식할 최소 속도
    distanceThreshold: 50,  // px - 스와이프로 인식할 최소 거리
  },

  /**
   * 핀치 줌
   */
  pinch: {
    minScale: 0.5,          // 최소 줌 배율
    maxScale: 3.0,          // 최대 줌 배율
    sensitivity: 1.0,       // 줌 감도
  },

  /**
   * 회전
   */
  rotation: {
    snapAngles: [0, 90, 180, 270], // 스냅할 각도들
    snapThreshold: 15,      // deg - 스냅 인식 범위
  },

  /**
   * 드래그
   */
  drag: {
    activationDistance: 3,  // px - 드래그 시작 인식 거리
    momentumMultiplier: 0.95, // 관성 계수
  },

  /**
   * 더블 탭
   */
  doubleTap: {
    maxDelay: 300,          // ms - 탭 사이 최대 간격
    maxDistance: 20,        // px - 탭 사이 최대 거리
  },
} as const;

// ============================================================
// ANIMATION PRESETS
// ============================================================

export const animationPresets = {
  /**
   * 버튼 눌림 효과
   */
  buttonPress: {
    scale: 0.97,
    duration: 100,
    spring: springConfigs.buttonScale,
  },

  /**
   * 카드 눌림 효과
   */
  cardPress: {
    scale: 0.98,
    duration: 150,
    spring: springConfigs.buttonScale,
  },

  /**
   * 페이드 인
   */
  fadeIn: {
    opacity: { from: 0, to: 1 },
    duration: 250,
    delay: 0,
  },

  /**
   * 슬라이드 업 등장
   */
  slideUpEnter: {
    y: { from: 100, to: 0 },
    opacity: { from: 0, to: 1 },
    spring: springConfigs.slideUp,
  },

  /**
   * 스케일 등장
   */
  scaleEnter: {
    scale: { from: 0.9, to: 1 },
    opacity: { from: 0, to: 1 },
    spring: springConfigs.gentle,
  },

  /**
   * 숫자 변경 애니메이션
   */
  numberChange: {
    y: { from: -20, to: 0 },
    opacity: { from: 0, to: 1 },
    spring: springConfigs.inputChange,
  },

  /**
   * 흔들기 (에러)
   */
  shake: {
    x: [0, -10, 10, -10, 10, 0],
    duration: 400,
  },

  /**
   * 펄스 (강조)
   */
  pulse: {
    scale: [1, 1.05, 1],
    duration: 300,
  },
} as const;

// ============================================================
// 3D SPECIFIC PHYSICS
// ============================================================

export const physics3D = {
  /**
   * 카메라 설정
   */
  camera: {
    defaultFov: 50,
    minDistance: 500,
    maxDistance: 5000,
    dampingFactor: 0.05,
    rotateSpeed: 0.5,
    panSpeed: 0.5,
    zoomSpeed: 1.0,
  },

  /**
   * 타일 인터랙션
   */
  tileInteraction: {
    hoverLift: 5,           // mm - 호버 시 타일 상승
    selectLift: 10,         // mm - 선택 시 타일 상승
    dragHeight: 50,         // mm - 드래그 중 타일 높이
    snapDistance: 20,       // mm - 스냅 그리드 거리
  },

  /**
   * 조명
   */
  lighting: {
    ambientIntensity: 0.4,
    directionalIntensity: 0.8,
    shadowMapSize: 2048,
  },
} as const;

// ============================================================
// TIMING FUNCTIONS (CSS Compatible)
// ============================================================

export const easingFunctions = {
  // Standard
  linear: 'linear',
  ease: 'ease',
  easeIn: 'ease-in',
  easeOut: 'ease-out',
  easeInOut: 'ease-in-out',

  // Custom cubic-bezier (iOS 느낌)
  iosDefault: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
  iosSpring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
  iosBounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',

  // Material Design
  materialStandard: 'cubic-bezier(0.4, 0, 0.2, 1)',
  materialDecelerate: 'cubic-bezier(0, 0, 0.2, 1)',
  materialAccelerate: 'cubic-bezier(0.4, 0, 1, 1)',
} as const;

// ============================================================
// EXPORTS
// ============================================================

export const physics = {
  springs: springConfigs,
  gestures: gestureThresholds,
  animations: animationPresets,
  physics3D,
  easing: easingFunctions,
} as const;

export type SpringConfig = typeof springConfigs[keyof typeof springConfigs];
export type GestureThreshold = typeof gestureThresholds;
export type AnimationPreset = typeof animationPresets;

export default physics;
