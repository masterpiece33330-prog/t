/**
 * TILE SET UP Design Tokens
 *
 * Component Blueprint 기반 디자인 시스템
 * Dark mode only (iOS 스타일)
 */

// ============================================================
// COLOR PALETTE
// ============================================================

export const colors = {
  // Background
  background: {
    primary: '#1C1C1E',      // 메인 배경
    secondary: '#2C2C2E',    // 카드/패널 배경
    tertiary: '#3A3A3C',     // 입력 필드 배경
    elevated: '#48484A',     // 상승된 요소
  },

  // Accent
  accent: {
    lime: '#D4FF00',         // 주요 액션/강조
    limePressed: '#B8E000',  // 버튼 눌림 상태
    limeMuted: 'rgba(212, 255, 0, 0.15)', // 배경 하이라이트
  },

  // Text
  text: {
    primary: '#FFFFFF',      // 주요 텍스트
    secondary: '#8E8E93',    // 보조 텍스트
    tertiary: '#636366',     // 비활성 텍스트
    inverse: '#000000',      // 반전 텍스트 (라임 버튼 위)
  },

  // Status
  status: {
    success: '#30D158',      // 성공
    warning: '#FF9500',      // 경고
    error: '#FF3B30',        // 에러
    info: '#0A84FF',         // 정보
  },

  // Border
  border: {
    default: 'rgba(255, 255, 255, 0.1)',
    focused: 'rgba(212, 255, 0, 0.5)',
    error: 'rgba(255, 59, 48, 0.5)',
  },

  // 3D Viewer specific
  viewer: {
    gridLine: 'rgba(255, 255, 255, 0.05)',
    tileDefault: '#4A4A4C',
    tileSelected: '#D4FF00',
    tileHover: '#5A5A5C',
    tileCut: '#FF9500',
  },
} as const;

// ============================================================
// TYPOGRAPHY
// ============================================================

export const typography = {
  // Font families
  fontFamily: {
    mono: '"SF Mono", "Menlo", "Monaco", "Consolas", monospace',
    sans: '"Pretendard", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  },

  // Font sizes
  fontSize: {
    // Display
    displayXL: '72px',       // Hero input
    displayL: '48px',        // 큰 숫자
    displayM: '32px',        // 중간 숫자

    // Heading
    headingL: '24px',
    headingM: '20px',
    headingS: '17px',

    // Body
    bodyL: '17px',
    bodyM: '15px',
    bodyS: '13px',

    // Caption
    caption: '11px',
  },

  // Font weights
  fontWeight: {
    regular: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },

  // Line heights
  lineHeight: {
    tight: 1.1,
    normal: 1.4,
    relaxed: 1.6,
  },

  // Letter spacing
  letterSpacing: {
    tight: '-0.02em',
    normal: '0',
    wide: '0.02em',
  },
} as const;

// ============================================================
// SPACING
// ============================================================

export const spacing = {
  // Base unit: 4px
  xs: '4px',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  '3xl': '32px',
  '4xl': '40px',
  '5xl': '48px',
  '6xl': '64px',

  // Safe areas (iOS)
  safeAreaTop: 'env(safe-area-inset-top, 47px)',
  safeAreaBottom: 'env(safe-area-inset-bottom, 34px)',
  safeAreaLeft: 'env(safe-area-inset-left, 0px)',
  safeAreaRight: 'env(safe-area-inset-right, 0px)',
} as const;

// ============================================================
// BORDER RADIUS
// ============================================================

export const borderRadius = {
  none: '0',
  sm: '8px',
  md: '12px',
  lg: '16px',
  xl: '20px',
  '2xl': '24px',
  full: '9999px',

  // Component specific
  button: '14px',
  input: '12px',
  card: '20px',
  modal: '32px',
  keypadButton: '16px',
} as const;

// ============================================================
// SHADOWS
// ============================================================

export const shadows = {
  // Elevation levels
  sm: '0 1px 2px rgba(0, 0, 0, 0.3)',
  md: '0 4px 8px rgba(0, 0, 0, 0.4)',
  lg: '0 8px 16px rgba(0, 0, 0, 0.5)',
  xl: '0 16px 32px rgba(0, 0, 0, 0.6)',

  // Special
  glow: '0 0 20px rgba(212, 255, 0, 0.3)',
  glowStrong: '0 0 40px rgba(212, 255, 0, 0.5)',
  inset: 'inset 0 1px 2px rgba(0, 0, 0, 0.3)',

  // Floating elements
  floatingToolbar: '0 4px 20px rgba(0, 0, 0, 0.5)',
  bottomSheet: '0 -4px 20px rgba(0, 0, 0, 0.3)',
} as const;

// ============================================================
// Z-INDEX
// ============================================================

export const zIndex = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  overlay: 300,
  modal: 400,
  popover: 500,
  tooltip: 600,
  toast: 700,

  // Component specific
  floatingToolbar: 100,
  bottomPanel: 50,
  viewToggle: 150,
} as const;

// ============================================================
// LAYOUT
// ============================================================

export const layout = {
  // Max widths
  maxWidth: {
    xs: '320px',
    sm: '375px',
    md: '428px',     // iPhone 14 Pro Max
    lg: '768px',     // iPad mini
    xl: '1024px',    // iPad
    full: '100%',
  },

  // Component heights
  height: {
    header: '56px',
    tabBar: '49px',
    floatingToolbar: '56px',
    bottomPanel: '280px',
    keypadButton: '64px',
    actionButton: '56px',
  },

  // Grid
  grid: {
    columns: 12,
    gutter: '16px',
    margin: '20px',
  },
} as const;

// ============================================================
// TRANSITIONS
// ============================================================

export const transitions = {
  // Durations
  duration: {
    instant: '0ms',
    fast: '150ms',
    normal: '250ms',
    slow: '350ms',
    slower: '500ms',
  },

  // Easing curves (iOS 느낌)
  easing: {
    default: 'cubic-bezier(0.25, 0.1, 0.25, 1)',
    easeIn: 'cubic-bezier(0.42, 0, 1, 1)',
    easeOut: 'cubic-bezier(0, 0, 0.58, 1)',
    easeInOut: 'cubic-bezier(0.42, 0, 0.58, 1)',
    spring: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
    bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)',
  },
} as const;

// ============================================================
// THEME OBJECT (Combined)
// ============================================================

export const theme = {
  colors,
  typography,
  spacing,
  borderRadius,
  shadows,
  zIndex,
  layout,
  transitions,
} as const;

export type Theme = typeof theme;
export type Colors = typeof colors;
export type Typography = typeof typography;
export type Spacing = typeof spacing;

export default theme;
