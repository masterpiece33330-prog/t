import React, { useRef, useEffect, ReactNode } from 'react';
import {
  useDeviceInfo,
  useViewport,
  useFullHeight,
  usePreventOverscroll,
  useBreakpoints,
} from '@/utils/mobile';
import { colors } from '@/styles';

/**
 * Mobile Optimized Container
 *
 * 모바일 최적화된 루트 컨테이너
 * - Safe area 지원
 * - 뷰포트 높이 수정
 * - 오버스크롤 방지
 * - 터치 최적화
 */

interface MobileContainerProps {
  children: ReactNode;
  disableOverscroll?: boolean;
  className?: string;
}

export function MobileContainer({
  children,
  disableOverscroll = true,
  className,
}: MobileContainerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const device = useDeviceInfo();
  const viewport = useViewport();
  const fullHeight = useFullHeight();
  const breakpoints = useBreakpoints();

  // 오버스크롤 방지
  if (disableOverscroll) {
    usePreventOverscroll(containerRef);
  }

  // CSS 변수 설정
  useEffect(() => {
    const root = document.documentElement;

    // Safe area insets
    root.style.setProperty('--sat', `${viewport.safeAreaInsets.top}px`);
    root.style.setProperty('--sar', `${viewport.safeAreaInsets.right}px`);
    root.style.setProperty('--sab', `${viewport.safeAreaInsets.bottom}px`);
    root.style.setProperty('--sal', `${viewport.safeAreaInsets.left}px`);

    // Keyboard height
    root.style.setProperty('--keyboard-height', `${viewport.keyboardHeight}px`);

    // Device info
    root.style.setProperty('--pixel-ratio', `${device.pixelRatio}`);
  }, [viewport, device]);

  // 터치 최적화 스타일
  useEffect(() => {
    if (device.isTouch) {
      document.body.style.touchAction = 'manipulation';
      document.body.style.webkitUserSelect = 'none';
      (document.body.style as any).webkitTouchCallout = 'none';
      (document.body.style as any).webkitTapHighlightColor = 'transparent';
    }

    return () => {
      document.body.style.touchAction = '';
      document.body.style.webkitUserSelect = '';
    };
  }, [device.isTouch]);

  return (
    <div
      ref={containerRef}
      className={className}
      style={{
        ...styles.container,
        height: fullHeight,
        paddingTop: viewport.safeAreaInsets.top,
        paddingBottom: viewport.safeAreaInsets.bottom + viewport.keyboardHeight,
      }}
      data-device={device.isMobile ? 'mobile' : device.isTablet ? 'tablet' : 'desktop'}
      data-orientation={device.orientation}
      data-touch={device.isTouch}
    >
      {children}
    </div>
  );
}

/**
 * 반응형 레이아웃 컨테이너
 */
interface ResponsiveLayoutProps {
  children: ReactNode;
  sidebar?: ReactNode;
  sidebarWidth?: number | string;
}

export function ResponsiveLayout({
  children,
  sidebar,
  sidebarWidth = 280,
}: ResponsiveLayoutProps) {
  const breakpoints = useBreakpoints();
  const [showSidebar, setShowSidebar] = React.useState(false);

  // 태블릿 이상에서는 항상 사이드바 표시
  const isSidebarVisible = breakpoints.lg || showSidebar;

  return (
    <div style={styles.layout}>
      {/* Sidebar */}
      {sidebar && (
        <>
          {/* Mobile overlay */}
          {showSidebar && !breakpoints.lg && (
            <div
              style={styles.overlay}
              onClick={() => setShowSidebar(false)}
            />
          )}

          <aside
            style={{
              ...styles.sidebar,
              width: typeof sidebarWidth === 'number' ? `${sidebarWidth}px` : sidebarWidth,
              transform: isSidebarVisible ? 'translateX(0)' : 'translateX(-100%)',
            }}
          >
            {sidebar}
          </aside>
        </>
      )}

      {/* Main content */}
      <main
        style={{
          ...styles.main,
          marginLeft: breakpoints.lg && sidebar ? sidebarWidth : 0,
        }}
      >
        {/* Mobile sidebar toggle */}
        {sidebar && !breakpoints.lg && (
          <button
            style={styles.menuButton}
            onClick={() => setShowSidebar(true)}
            aria-label="메뉴 열기"
          >
            ☰
          </button>
        )}

        {children}
      </main>
    </div>
  );
}

/**
 * 터치 피드백 래퍼
 */
interface TouchFeedbackProps {
  children: ReactNode;
  onPress?: () => void;
  activeOpacity?: number;
  activeScale?: number;
  disabled?: boolean;
  style?: React.CSSProperties;
}

export function TouchFeedback({
  children,
  onPress,
  activeOpacity = 0.7,
  activeScale = 0.98,
  disabled = false,
  style,
}: TouchFeedbackProps) {
  const [isPressed, setIsPressed] = React.useState(false);

  const handlePressStart = () => {
    if (!disabled) setIsPressed(true);
  };

  const handlePressEnd = () => {
    setIsPressed(false);
  };

  const handleClick = () => {
    if (!disabled && onPress) {
      onPress();
    }
  };

  return (
    <div
      style={{
        ...style,
        opacity: isPressed ? activeOpacity : 1,
        transform: isPressed ? `scale(${activeScale})` : 'scale(1)',
        transition: 'all 0.1s ease',
        cursor: disabled ? 'default' : 'pointer',
      }}
      onMouseDown={handlePressStart}
      onMouseUp={handlePressEnd}
      onMouseLeave={handlePressEnd}
      onTouchStart={handlePressStart}
      onTouchEnd={handlePressEnd}
      onTouchCancel={handlePressEnd}
      onClick={handleClick}
    >
      {children}
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    width: '100%',
    minHeight: '100vh',
    background: colors.background.primary,
    color: colors.text.primary,
    overflow: 'hidden',
    position: 'relative',
  },

  layout: {
    display: 'flex',
    flex: 1,
    position: 'relative',
    overflow: 'hidden',
  },

  sidebar: {
    position: 'fixed',
    top: 0,
    left: 0,
    bottom: 0,
    background: colors.background.secondary,
    zIndex: 200,
    transition: 'transform 0.3s ease',
    overflowY: 'auto',
  },

  overlay: {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    background: 'rgba(0, 0, 0, 0.5)',
    zIndex: 199,
  },

  main: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    overflow: 'hidden',
    transition: 'margin-left 0.3s ease',
  },

  menuButton: {
    position: 'absolute',
    top: '12px',
    left: '12px',
    width: '44px',
    height: '44px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    background: colors.background.secondary,
    border: 'none',
    borderRadius: '12px',
    fontSize: '20px',
    color: colors.text.primary,
    cursor: 'pointer',
    zIndex: 100,
  },
};

export default MobileContainer;
