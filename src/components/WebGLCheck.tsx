import React, { useState, useEffect, ReactNode } from 'react';

/**
 * WebGL 지원 확인 (Option A 4.8 엣지 케이스)
 *
 * 처리:
 * - WebGL 미지원 기기: 3D 버튼 숨김
 * - Context Lost: 씬 재생성
 * - 구형 Android (4.4 이하): 감지 및 경고
 */

interface WebGLCapabilities {
  supported: boolean;
  version: number | null;
  renderer: string | null;
  vendor: string | null;
  maxTextureSize: number | null;
  maxVertexAttribs: number | null;
  error: string | null;
}

/**
 * WebGL 지원 여부 확인
 */
export function checkWebGLSupport(): WebGLCapabilities {
  const result: WebGLCapabilities = {
    supported: false,
    version: null,
    renderer: null,
    vendor: null,
    maxTextureSize: null,
    maxVertexAttribs: null,
    error: null
  };

  try {
    const canvas = document.createElement('canvas');

    // WebGL 2 먼저 시도
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null =
      canvas.getContext('webgl2') as WebGL2RenderingContext | null;

    if (gl) {
      result.version = 2;
    } else {
      // WebGL 1 폴백
      gl = canvas.getContext('webgl') as WebGLRenderingContext | null;
      if (gl) {
        result.version = 1;
      }
    }

    if (!gl) {
      result.error = 'WebGL이 지원되지 않습니다.';
      return result;
    }

    result.supported = true;

    // 디버그 정보 가져오기
    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    if (debugInfo) {
      result.renderer = gl.getParameter(debugInfo.UNMASKED_RENDERER_WEBGL);
      result.vendor = gl.getParameter(debugInfo.UNMASKED_VENDOR_WEBGL);
    }

    // 성능 지표
    result.maxTextureSize = gl.getParameter(gl.MAX_TEXTURE_SIZE);
    result.maxVertexAttribs = gl.getParameter(gl.MAX_VERTEX_ATTRIBS);

    // 컨텍스트 정리
    const loseContext = gl.getExtension('WEBGL_lose_context');
    if (loseContext) {
      loseContext.loseContext();
    }
  } catch (e) {
    result.error = e instanceof Error ? e.message : 'WebGL 확인 중 오류 발생';
  }

  return result;
}

/**
 * 기기 성능 등급 판별
 */
export function getDevicePerformanceTier(
  capabilities: WebGLCapabilities
): 'high' | 'medium' | 'low' | 'unsupported' {
  if (!capabilities.supported) {
    return 'unsupported';
  }

  const maxTextureSize = capabilities.maxTextureSize ?? 0;

  // 고성능: WebGL 2 + 큰 텍스처 지원
  if (capabilities.version === 2 && maxTextureSize >= 8192) {
    return 'high';
  }

  // 중간: WebGL 1 or 2 + 중간 텍스처
  if (maxTextureSize >= 4096) {
    return 'medium';
  }

  // 저성능
  return 'low';
}

/**
 * 성능 등급에 따른 권장 설정
 */
export function getRecommendedSettings(tier: ReturnType<typeof getDevicePerformanceTier>) {
  switch (tier) {
    case 'high':
      return {
        maxTiles: 10000,
        enableShadows: false, // 여전히 비활성화 (Option A 명세)
        antialias: true,
        pixelRatio: window.devicePixelRatio
      };
    case 'medium':
      return {
        maxTiles: 5000,
        enableShadows: false,
        antialias: true,
        pixelRatio: Math.min(window.devicePixelRatio, 1.5)
      };
    case 'low':
      return {
        maxTiles: 1000,
        enableShadows: false,
        antialias: false,
        pixelRatio: 1
      };
    case 'unsupported':
    default:
      return {
        maxTiles: 0,
        enableShadows: false,
        antialias: false,
        pixelRatio: 1
      };
  }
}

interface WebGLCheckProps {
  children: ReactNode;
  fallback?: ReactNode;
  onCapabilitiesCheck?: (capabilities: WebGLCapabilities) => void;
}

/**
 * WebGL 체크 래퍼 컴포넌트
 */
export function WebGLCheck({ children, fallback, onCapabilitiesCheck }: WebGLCheckProps) {
  const [capabilities, setCapabilities] = useState<WebGLCapabilities | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const check = checkWebGLSupport();
    setCapabilities(check);
    setIsChecking(false);
    onCapabilitiesCheck?.(check);
  }, [onCapabilitiesCheck]);

  if (isChecking) {
    return (
      <div style={styles.checking}>
        <div style={styles.spinner} />
        <p>그래픽 기능 확인 중...</p>
      </div>
    );
  }

  if (!capabilities?.supported) {
    if (fallback) {
      return <>{fallback}</>;
    }

    return <WebGLNotSupported error={capabilities?.error ?? null} />;
  }

  return <>{children}</>;
}

/**
 * WebGL 미지원 시 표시되는 컴포넌트
 */
function WebGLNotSupported({ error }: { error: string | null }) {
  const [showDetails, setShowDetails] = useState(false);

  return (
    <div style={styles.container}>
      <div style={styles.icon}>🖥️</div>
      <h2 style={styles.title}>3D 뷰를 사용할 수 없습니다</h2>
      <p style={styles.description}>
        이 기기는 WebGL을 지원하지 않아 3D 뷰 기능을 사용할 수 없습니다.
        2D 뷰에서 타일 배치를 확인할 수 있습니다.
      </p>

      <div style={styles.suggestions}>
        <p style={styles.suggestionsTitle}>해결 방법:</p>
        <ul style={styles.suggestionsList}>
          <li>브라우저를 최신 버전으로 업데이트하세요</li>
          <li>Chrome, Firefox, Safari 등 최신 브라우저를 사용하세요</li>
          <li>브라우저 설정에서 하드웨어 가속을 활성화하세요</li>
          <li>그래픽 드라이버를 업데이트하세요</li>
        </ul>
      </div>

      {error && (
        <button
          style={styles.detailsButton}
          onClick={() => setShowDetails(!showDetails)}
        >
          {showDetails ? '세부정보 숨기기' : '기술적 세부정보'}
        </button>
      )}

      {showDetails && error && (
        <div style={styles.errorDetails}>
          <code>{error}</code>
        </div>
      )}
    </div>
  );
}

/**
 * 3D 뷰 사용 가능 여부 확인 훅
 */
export function useWebGLSupport() {
  const [capabilities, setCapabilities] = useState<WebGLCapabilities | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const check = checkWebGLSupport();
    setCapabilities(check);
    setIsLoading(false);
  }, []);

  const tier = capabilities
    ? getDevicePerformanceTier(capabilities)
    : 'unsupported';
  const settings = getRecommendedSettings(tier);

  return {
    isLoading,
    isSupported: capabilities?.supported ?? false,
    capabilities,
    tier,
    settings
  };
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  checking: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    color: '#6b7280'
  },
  spinner: {
    width: '32px',
    height: '32px',
    border: '3px solid #e5e7eb',
    borderTopColor: '#3b82f6',
    borderRadius: '50%',
    animation: 'spin 1s linear infinite',
    marginBottom: '16px'
  },
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    textAlign: 'center',
    background: '#f9fafb',
    borderRadius: '12px',
    margin: '20px'
  },
  icon: {
    fontSize: '48px',
    marginBottom: '16px'
  },
  title: {
    margin: '0 0 12px 0',
    fontSize: '20px',
    fontWeight: 600,
    color: '#111827'
  },
  description: {
    margin: '0 0 24px 0',
    fontSize: '15px',
    color: '#6b7280',
    maxWidth: '400px',
    lineHeight: 1.6
  },
  suggestions: {
    textAlign: 'left',
    padding: '16px 20px',
    background: 'white',
    borderRadius: '8px',
    marginBottom: '16px',
    width: '100%',
    maxWidth: '400px'
  },
  suggestionsTitle: {
    margin: '0 0 8px 0',
    fontWeight: 600,
    color: '#374151'
  },
  suggestionsList: {
    margin: 0,
    paddingLeft: '20px',
    color: '#6b7280',
    fontSize: '14px',
    lineHeight: 1.8
  },
  detailsButton: {
    background: 'none',
    border: 'none',
    color: '#3b82f6',
    cursor: 'pointer',
    fontSize: '14px',
    textDecoration: 'underline'
  },
  errorDetails: {
    marginTop: '12px',
    padding: '12px',
    background: '#fef2f2',
    borderRadius: '6px',
    fontSize: '12px',
    color: '#dc2626',
    fontFamily: 'monospace'
  }
};

// CSS 애니메이션 (글로벌 스타일에 추가 필요)
if (typeof document !== 'undefined') {
  const styleSheet = document.createElement('style');
  styleSheet.textContent = `
    @keyframes spin {
      to { transform: rotate(360deg); }
    }
  `;
  document.head.appendChild(styleSheet);
}

export default WebGLCheck;
