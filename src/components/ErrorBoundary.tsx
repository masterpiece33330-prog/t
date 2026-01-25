import React, { Component, ErrorInfo, ReactNode } from 'react';
import { ZodError } from 'zod';

/**
 * 에러 바운더리 (Option C 안정성 요구사항)
 *
 * 처리하는 에러:
 * - ZodError: 입력 검증 실패
 * - WebGL Context Lost: 3D 렌더링 오류
 * - 일반 런타임 에러
 */

interface Props {
  children: ReactNode;
  fallback?: ReactNode;
  onError?: (error: Error, errorInfo: ErrorInfo) => void;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorType: 'zod' | 'webgl' | 'general' | null;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    error: null,
    errorType: null
  };

  public static getDerivedStateFromError(error: Error): State {
    let errorType: State['errorType'] = 'general';

    if (error instanceof ZodError) {
      errorType = 'zod';
    } else if (
      error.message.includes('WebGL') ||
      error.message.includes('context')
    ) {
      errorType = 'webgl';
    }

    return {
      hasError: true,
      error,
      errorType
    };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
    this.props.onError?.(error, errorInfo);
  }

  private handleRetry = () => {
    this.setState({
      hasError: false,
      error: null,
      errorType: null
    });
  };

  private renderZodError(error: ZodError) {
    return (
      <div style={styles.container}>
        <div style={styles.icon}>⚠️</div>
        <h2 style={styles.title}>입력값 오류</h2>
        <p style={styles.description}>
          입력한 값이 올바르지 않습니다. 아래 내용을 확인하세요.
        </p>
        <div style={styles.errorList}>
          {error.errors.map((err, index) => (
            <div key={index} style={styles.errorItem}>
              <span style={styles.errorPath}>{err.path.join('.')}</span>
              <span style={styles.errorMessage}>{err.message}</span>
            </div>
          ))}
        </div>
        <button style={styles.retryButton} onClick={this.handleRetry}>
          다시 시도
        </button>
      </div>
    );
  }

  private renderWebGLError() {
    return (
      <div style={styles.container}>
        <div style={styles.icon}>🖥️</div>
        <h2 style={styles.title}>3D 렌더링 오류</h2>
        <p style={styles.description}>
          WebGL을 사용할 수 없거나 그래픽 컨텍스트가 손실되었습니다.
        </p>
        <div style={styles.suggestions}>
          <p>해결 방법:</p>
          <ul>
            <li>페이지를 새로고침하세요</li>
            <li>다른 탭을 닫아 메모리를 확보하세요</li>
            <li>브라우저를 업데이트하세요</li>
            <li>하드웨어 가속이 활성화되어 있는지 확인하세요</li>
          </ul>
        </div>
        <div style={styles.buttonGroup}>
          <button style={styles.retryButton} onClick={this.handleRetry}>
            다시 시도
          </button>
          <button
            style={styles.secondaryButton}
            onClick={() => window.location.reload()}
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    );
  }

  private renderGeneralError(error: Error) {
    return (
      <div style={styles.container}>
        <div style={styles.icon}>❌</div>
        <h2 style={styles.title}>오류가 발생했습니다</h2>
        <p style={styles.description}>
          예기치 않은 오류가 발생했습니다. 잠시 후 다시 시도해주세요.
        </p>
        <details style={styles.details}>
          <summary style={styles.summary}>기술적 세부정보</summary>
          <pre style={styles.errorCode}>
            {error.message}
            {error.stack && `\n\n${error.stack}`}
          </pre>
        </details>
        <div style={styles.buttonGroup}>
          <button style={styles.retryButton} onClick={this.handleRetry}>
            다시 시도
          </button>
          <button
            style={styles.secondaryButton}
            onClick={() => window.location.reload()}
          >
            페이지 새로고침
          </button>
        </div>
      </div>
    );
  }

  public render() {
    if (this.state.hasError && this.state.error) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      switch (this.state.errorType) {
        case 'zod':
          return this.renderZodError(this.state.error as ZodError);
        case 'webgl':
          return this.renderWebGLError();
        default:
          return this.renderGeneralError(this.state.error);
      }
    }

    return this.props.children;
  }
}

/**
 * 에러 토스트 컴포넌트
 */
interface ErrorToastProps {
  message: string;
  type?: 'error' | 'warning' | 'info';
  onClose: () => void;
  autoHide?: boolean;
  duration?: number;
}

export function ErrorToast({
  message,
  type = 'error',
  onClose,
  autoHide = true,
  duration = 5000
}: ErrorToastProps) {
  React.useEffect(() => {
    if (autoHide) {
      const timer = setTimeout(onClose, duration);
      return () => clearTimeout(timer);
    }
  }, [autoHide, duration, onClose]);

  const bgColors = {
    error: '#fef2f2',
    warning: '#fffbeb',
    info: '#eff6ff'
  };

  const textColors = {
    error: '#dc2626',
    warning: '#d97706',
    info: '#2563eb'
  };

  const icons = {
    error: '❌',
    warning: '⚠️',
    info: 'ℹ️'
  };

  return (
    <div
      style={{
        ...styles.toast,
        background: bgColors[type],
        color: textColors[type]
      }}
    >
      <span style={styles.toastIcon}>{icons[type]}</span>
      <span style={styles.toastMessage}>{message}</span>
      <button style={styles.toastClose} onClick={onClose}>
        ✕
      </button>
    </div>
  );
}

/**
 * 에러 컨텍스트
 */
interface ErrorContextValue {
  showError: (message: string, type?: 'error' | 'warning' | 'info') => void;
  clearError: () => void;
}

const ErrorContext = React.createContext<ErrorContextValue | null>(null);

export function ErrorProvider({ children }: { children: ReactNode }) {
  const [errorState, setErrorState] = React.useState<{
    message: string;
    type: 'error' | 'warning' | 'info';
  } | null>(null);

  const showError = React.useCallback(
    (message: string, type: 'error' | 'warning' | 'info' = 'error') => {
      setErrorState({ message, type });
    },
    []
  );

  const clearError = React.useCallback(() => {
    setErrorState(null);
  }, []);

  return (
    <ErrorContext.Provider value={{ showError, clearError }}>
      {children}
      {errorState && (
        <ErrorToast
          message={errorState.message}
          type={errorState.type}
          onClose={clearError}
        />
      )}
    </ErrorContext.Provider>
  );
}

export function useError() {
  const context = React.useContext(ErrorContext);
  if (!context) {
    throw new Error('useError must be used within ErrorProvider');
  }
  return context;
}

// 스타일
const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '40px',
    textAlign: 'center',
    minHeight: '400px'
  },
  icon: {
    fontSize: '48px',
    marginBottom: '16px'
  },
  title: {
    margin: '0 0 12px 0',
    fontSize: '24px',
    fontWeight: 600,
    color: '#111827'
  },
  description: {
    margin: '0 0 24px 0',
    fontSize: '16px',
    color: '#6b7280',
    maxWidth: '400px'
  },
  errorList: {
    width: '100%',
    maxWidth: '400px',
    marginBottom: '24px',
    textAlign: 'left'
  },
  errorItem: {
    display: 'flex',
    flexDirection: 'column',
    padding: '12px',
    background: '#fef2f2',
    borderRadius: '6px',
    marginBottom: '8px'
  },
  errorPath: {
    fontSize: '12px',
    fontWeight: 600,
    color: '#991b1b',
    textTransform: 'uppercase'
  },
  errorMessage: {
    fontSize: '14px',
    color: '#dc2626',
    marginTop: '4px'
  },
  suggestions: {
    textAlign: 'left',
    marginBottom: '24px',
    padding: '16px',
    background: '#f3f4f6',
    borderRadius: '8px'
  },
  buttonGroup: {
    display: 'flex',
    gap: '12px'
  },
  retryButton: {
    padding: '12px 24px',
    background: '#3b82f6',
    color: 'white',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px',
    fontWeight: 500
  },
  secondaryButton: {
    padding: '12px 24px',
    background: '#f3f4f6',
    color: '#374151',
    border: '1px solid #d1d5db',
    borderRadius: '8px',
    cursor: 'pointer',
    fontSize: '16px'
  },
  details: {
    width: '100%',
    maxWidth: '500px',
    marginBottom: '24px',
    textAlign: 'left'
  },
  summary: {
    cursor: 'pointer',
    fontSize: '14px',
    color: '#6b7280'
  },
  errorCode: {
    marginTop: '12px',
    padding: '12px',
    background: '#1f2937',
    color: '#f9fafb',
    borderRadius: '6px',
    fontSize: '12px',
    overflow: 'auto',
    maxHeight: '200px'
  },
  toast: {
    position: 'fixed',
    bottom: '20px',
    right: '20px',
    display: 'flex',
    alignItems: 'center',
    gap: '12px',
    padding: '14px 18px',
    borderRadius: '8px',
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
    zIndex: 2000,
    animation: 'slideIn 0.3s ease'
  },
  toastIcon: {
    fontSize: '16px'
  },
  toastMessage: {
    fontSize: '14px',
    fontWeight: 500
  },
  toastClose: {
    background: 'none',
    border: 'none',
    fontSize: '16px',
    cursor: 'pointer',
    opacity: 0.6,
    marginLeft: '8px'
  }
};

export default ErrorBoundary;
