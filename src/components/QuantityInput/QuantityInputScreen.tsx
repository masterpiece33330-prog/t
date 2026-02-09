import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { colors, typography, spacing, borderRadius, shadows } from '@/styles';
import { useHaptics } from '@/styles/haptics';
import { animationPresets } from '@/styles/physics';

/**
 * Quantity Input Screen (Toss Style)
 *
 * 기능:
 * - Hero 숫자 디스플레이
 * - 가로/세로 토글
 * - 커스텀 숫자 키패드
 * - 실시간 프리뷰
 */

interface QuantityInputScreenProps {
  initialWidth?: number;
  initialHeight?: number;
  onConfirm: (width: number, height: number) => void;
  onCancel?: () => void;
  maxValue?: number;
  minValue?: number;
  unit?: string;
}

type DimensionType = 'width' | 'height';

export function QuantityInputScreen({
  initialWidth = 3000,
  initialHeight = 2000,
  onConfirm,
  onCancel,
  maxValue = 99999999,
  minValue = 100,
  unit = 'mm',
}: QuantityInputScreenProps) {
  const [activeDimension, setActiveDimension] = useState<DimensionType>('width');
  const [width, setWidth] = useState(initialWidth.toString());
  const [height, setHeight] = useState(initialHeight.toString());
  const [isAnimating, setIsAnimating] = useState(false);
  const displayRef = useRef<HTMLDivElement>(null);

  const { trigger } = useHaptics();

  // 현재 활성 값
  const activeValue = activeDimension === 'width' ? width : height;
  const setActiveValue = activeDimension === 'width' ? setWidth : setHeight;

  // 숫자 포맷팅
  const formattedValue = useMemo(() => {
    const num = parseInt(activeValue) || 0;
    return num.toLocaleString();
  }, [activeValue]);

  // 면적 계산
  const areaM2 = useMemo(() => {
    const w = parseInt(width) || 0;
    const h = parseInt(height) || 0;
    return ((w * h) / 1000000).toFixed(2);
  }, [width, height]);

  // 키패드 입력 핸들러
  const handleKeyPress = useCallback(
    (key: string) => {
      trigger('keypadTap');

      if (key === 'delete') {
        setActiveValue((prev) => {
          if (prev.length <= 1) return '0';
          return prev.slice(0, -1);
        });
        return;
      }

      if (key === 'clear') {
        setActiveValue('0');
        return;
      }

      setActiveValue((prev) => {
        const newValue = prev === '0' ? key : prev + key;
        const num = parseInt(newValue);

        if (num > maxValue) {
          trigger('warning');
          return prev;
        }

        return newValue;
      });

      // 숫자 변경 애니메이션
      setIsAnimating(true);
      setTimeout(() => setIsAnimating(false), 150);
    },
    [setActiveValue, maxValue, trigger]
  );

  // 차원 전환
  const handleDimensionToggle = useCallback(
    (dimension: DimensionType) => {
      if (dimension !== activeDimension) {
        trigger('toggle');
        setActiveDimension(dimension);
      }
    },
    [activeDimension, trigger]
  );

  // 확인 핸들러
  const handleConfirm = useCallback(() => {
    const w = parseInt(width) || minValue;
    const h = parseInt(height) || minValue;

    if (w < minValue || h < minValue) {
      trigger('error');
      return;
    }

    trigger('success');
    onConfirm(w, h);
  }, [width, height, minValue, onConfirm, trigger]);

  // 키보드 이벤트
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key >= '0' && e.key <= '9') {
        handleKeyPress(e.key);
      } else if (e.key === 'Backspace') {
        handleKeyPress('delete');
      } else if (e.key === 'Enter') {
        handleConfirm();
      } else if (e.key === 'Tab') {
        e.preventDefault();
        handleDimensionToggle(activeDimension === 'width' ? 'height' : 'width');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyPress, handleConfirm, handleDimensionToggle, activeDimension]);

  return (
    <div style={styles.container}>
      {/* Header */}
      <header style={styles.header}>
        {onCancel && (
          <button style={styles.cancelButton} onClick={onCancel}>
            취소
          </button>
        )}
        <h1 style={styles.title}>면적 입력</h1>
        <div style={{ width: 60 }} />
      </header>

      {/* Hero Display */}
      <section style={styles.heroSection}>
        {/* Dimension Toggle */}
        <div style={styles.dimensionToggle}>
          <button
            style={{
              ...styles.dimensionButton,
              ...(activeDimension === 'width' ? styles.dimensionButtonActive : {}),
            }}
            onClick={() => handleDimensionToggle('width')}
          >
            가로
          </button>
          <button
            style={{
              ...styles.dimensionButton,
              ...(activeDimension === 'height' ? styles.dimensionButtonActive : {}),
            }}
            onClick={() => handleDimensionToggle('height')}
          >
            세로
          </button>
        </div>

        {/* Value Display */}
        <div
          ref={displayRef}
          style={{
            ...styles.valueDisplay,
            ...(isAnimating ? styles.valueDisplayAnimating : {}),
          }}
        >
          <span style={styles.valueText}>{formattedValue}</span>
          <span style={styles.unitText}>{unit}</span>
        </div>

        {/* Preview Values */}
        <div style={styles.previewValues}>
          <div style={styles.previewItem}>
            <span style={styles.previewLabel}>가로</span>
            <span
              style={{
                ...styles.previewValue,
                ...(activeDimension === 'width' ? styles.previewValueActive : {}),
              }}
            >
              {parseInt(width).toLocaleString()} {unit}
            </span>
          </div>
          <span style={styles.previewDivider}>×</span>
          <div style={styles.previewItem}>
            <span style={styles.previewLabel}>세로</span>
            <span
              style={{
                ...styles.previewValue,
                ...(activeDimension === 'height' ? styles.previewValueActive : {}),
              }}
            >
              {parseInt(height).toLocaleString()} {unit}
            </span>
          </div>
        </div>

        {/* Area Display */}
        <div style={styles.areaDisplay}>
          <span style={styles.areaLabel}>면적</span>
          <span style={styles.areaValue}>{areaM2} m²</span>
        </div>
      </section>

      {/* Keypad */}
      <section style={styles.keypadSection}>
        <div style={styles.keypadGrid}>
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'delete'].map(
            (key) => (
              <KeypadButton
                key={key}
                value={key}
                onPress={handleKeyPress}
              />
            )
          )}
        </div>
      </section>

      {/* Confirm Button */}
      <section style={styles.confirmSection}>
        <button style={styles.confirmButton} onClick={handleConfirm}>
          확인
        </button>
      </section>
    </div>
  );
}

// ============================================================
// KEYPAD BUTTON
// ============================================================

interface KeypadButtonProps {
  value: string;
  onPress: (value: string) => void;
}

function KeypadButton({ value, onPress }: KeypadButtonProps) {
  const [isPressed, setIsPressed] = useState(false);

  const handlePress = () => {
    setIsPressed(true);
    onPress(value);
    setTimeout(() => setIsPressed(false), 100);
  };

  const getLabel = () => {
    if (value === 'delete') return '⌫';
    if (value === 'clear') return 'C';
    return value;
  };

  const isSpecial = value === 'delete' || value === 'clear';

  return (
    <button
      style={{
        ...styles.keypadButton,
        ...(isSpecial ? styles.keypadButtonSpecial : {}),
        ...(isPressed ? styles.keypadButtonPressed : {}),
      }}
      onMouseDown={handlePress}
      onTouchStart={(e) => {
        e.preventDefault();
        handlePress();
      }}
    >
      <span
        style={{
          ...styles.keypadButtonText,
          ...(isSpecial ? styles.keypadButtonTextSpecial : {}),
        }}
      >
        {getLabel()}
      </span>
    </button>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    background: colors.background.primary,
    color: colors.text.primary,
    fontFamily: typography.fontFamily.sans,
    paddingTop: spacing.safeAreaTop,
    paddingBottom: spacing.safeAreaBottom,
  },

  // Header
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: `${spacing.lg} ${spacing.xl}`,
  },

  cancelButton: {
    background: 'none',
    border: 'none',
    color: colors.accent.lime,
    fontSize: typography.fontSize.bodyL,
    fontWeight: typography.fontWeight.medium,
    cursor: 'pointer',
    padding: spacing.sm,
  },

  title: {
    margin: 0,
    fontSize: typography.fontSize.headingS,
    fontWeight: typography.fontWeight.semibold,
    color: colors.text.primary,
  },

  // Hero Section
  heroSection: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing['3xl'],
    gap: spacing['2xl'],
  },

  dimensionToggle: {
    display: 'flex',
    background: colors.background.secondary,
    borderRadius: borderRadius.full,
    padding: spacing.xs,
  },

  dimensionButton: {
    padding: `${spacing.sm} ${spacing['2xl']}`,
    background: 'transparent',
    border: 'none',
    borderRadius: borderRadius.full,
    color: colors.text.secondary,
    fontSize: typography.fontSize.bodyM,
    fontWeight: typography.fontWeight.medium,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },

  dimensionButtonActive: {
    background: colors.accent.lime,
    color: colors.text.inverse,
  },

  valueDisplay: {
    display: 'flex',
    alignItems: 'baseline',
    gap: spacing.md,
    transition: 'transform 0.15s ease',
  },

  valueDisplayAnimating: {
    transform: 'scale(1.02)',
  },

  valueText: {
    fontSize: typography.fontSize.displayXL,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.primary,
    letterSpacing: typography.letterSpacing.tight,
  },

  unitText: {
    fontSize: typography.fontSize.headingL,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
  },

  previewValues: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.xl,
  },

  previewItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.xs,
  },

  previewLabel: {
    fontSize: typography.fontSize.caption,
    color: colors.text.tertiary,
    textTransform: 'uppercase',
    letterSpacing: typography.letterSpacing.wide,
  },

  previewValue: {
    fontSize: typography.fontSize.bodyL,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.secondary,
    transition: 'color 0.2s ease',
  },

  previewValueActive: {
    color: colors.accent.lime,
  },

  previewDivider: {
    fontSize: typography.fontSize.headingM,
    color: colors.text.tertiary,
  },

  areaDisplay: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.md,
    padding: `${spacing.md} ${spacing.xl}`,
    background: colors.accent.limeMuted,
    borderRadius: borderRadius.lg,
  },

  areaLabel: {
    fontSize: typography.fontSize.bodyS,
    color: colors.text.secondary,
  },

  areaValue: {
    fontSize: typography.fontSize.headingS,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.mono,
    color: colors.accent.lime,
  },

  // Keypad Section
  keypadSection: {
    padding: `${spacing.lg} ${spacing['2xl']}`,
  },

  keypadGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(3, 1fr)',
    gap: spacing.md,
    maxWidth: '360px',
    margin: '0 auto',
  },

  keypadButton: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    height: '64px',
    background: colors.background.secondary,
    border: 'none',
    borderRadius: borderRadius.keypadButton,
    cursor: 'pointer',
    transition: 'all 0.1s ease',
    WebkitTapHighlightColor: 'transparent',
  },

  keypadButtonSpecial: {
    background: colors.background.tertiary,
  },

  keypadButtonPressed: {
    transform: 'scale(0.95)',
    background: colors.background.tertiary,
  },

  keypadButtonText: {
    fontSize: typography.fontSize.headingL,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.primary,
    fontFamily: typography.fontFamily.mono,
  },

  keypadButtonTextSpecial: {
    fontSize: typography.fontSize.headingM,
    color: colors.text.secondary,
  },

  // Confirm Section
  confirmSection: {
    padding: `${spacing.lg} ${spacing['2xl']} ${spacing['3xl']}`,
  },

  confirmButton: {
    width: '100%',
    padding: spacing.lg,
    background: colors.accent.lime,
    border: 'none',
    borderRadius: borderRadius.button,
    color: colors.text.inverse,
    fontSize: typography.fontSize.bodyL,
    fontWeight: typography.fontWeight.semibold,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
  },
};

export default QuantityInputScreen;
