import React, { useState, useCallback, useRef, useEffect } from 'react';
import { colors, typography, spacing, borderRadius, shadows, zIndex } from '@/styles';
import { useHaptics } from '@/styles/haptics';
import type { Tile, PatternType, TileCalculationResult } from '@/types';

/**
 * Bottom Context Panel
 *
 * 기능:
 * - 드래그로 확장/축소
 * - 계산 결과 표시
 * - 패턴 선택
 * - 타일 정보 표시
 */

interface BottomContextPanelProps {
  // 계산 결과
  calculationResult?: TileCalculationResult;
  isCalculating?: boolean;

  // 타일 설정
  tileWidth: number;
  tileHeight: number;
  gapSize: number;
  pattern: PatternType;

  // 선택된 타일
  selectedTile?: Tile | null;

  // 콜백
  onTileWidthChange?: (width: number) => void;
  onTileHeightChange?: (height: number) => void;
  onGapChange?: (gap: number) => void;
  onPatternChange?: (pattern: PatternType) => void;
}

type PanelState = 'collapsed' | 'half' | 'expanded';

const PANEL_HEIGHTS: Record<PanelState, string> = {
  collapsed: '80px',
  half: '280px',
  expanded: '70vh',
};

const PATTERNS: { value: PatternType; label: string; icon: string }[] = [
  { value: 'STRAIGHT', label: '직선', icon: '▦' },
  { value: 'BRICK', label: '벽돌', icon: '🧱' },
  { value: 'HERRINGBONE', label: '헤링본', icon: '⌇' },
  { value: 'DIAGONAL', label: '대각선', icon: '◇' },
  { value: 'RANDOM', label: '랜덤', icon: '⚄' },
];

export function BottomContextPanel({
  calculationResult,
  isCalculating,
  tileWidth,
  tileHeight,
  gapSize,
  pattern,
  selectedTile,
  onTileWidthChange,
  onTileHeightChange,
  onGapChange,
  onPatternChange,
}: BottomContextPanelProps) {
  const [panelState, setPanelState] = useState<PanelState>('half');
  const [isDragging, setIsDragging] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const dragStartY = useRef(0);
  const startHeight = useRef(0);

  const { trigger } = useHaptics();

  // 드래그 핸들러
  const handleDragStart = useCallback(
    (e: React.TouchEvent | React.MouseEvent) => {
      setIsDragging(true);
      dragStartY.current = 'touches' in e ? e.touches[0].clientY : e.clientY;
      startHeight.current = panelRef.current?.offsetHeight || 0;
      trigger('dragStart');
    },
    [trigger]
  );

  const handleDragMove = useCallback(
    (e: TouchEvent | MouseEvent) => {
      if (!isDragging) return;

      const currentY = 'touches' in e ? e.touches[0].clientY : e.clientY;
      const deltaY = dragStartY.current - currentY;
      const newHeight = startHeight.current + deltaY;

      // 높이에 따른 상태 결정
      if (newHeight < 120) {
        setPanelState('collapsed');
      } else if (newHeight < 350) {
        setPanelState('half');
      } else {
        setPanelState('expanded');
      }
    },
    [isDragging]
  );

  const handleDragEnd = useCallback(() => {
    if (isDragging) {
      setIsDragging(false);
      trigger('dragEnd');
    }
  }, [isDragging, trigger]);

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleDragMove);
      window.addEventListener('mouseup', handleDragEnd);
      window.addEventListener('touchmove', handleDragMove);
      window.addEventListener('touchend', handleDragEnd);
    }

    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  // 패널 토글
  const handlePanelToggle = useCallback(() => {
    trigger('toggle');
    setPanelState((prev) => {
      if (prev === 'collapsed') return 'half';
      if (prev === 'half') return 'expanded';
      return 'half';
    });
  }, [trigger]);

  return (
    <div
      ref={panelRef}
      style={{
        ...styles.container,
        height: PANEL_HEIGHTS[panelState],
      }}
    >
      {/* Drag Handle */}
      <div
        style={styles.dragHandle}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
        onClick={handlePanelToggle}
      >
        <div style={styles.dragIndicator} />
      </div>

      {/* Summary (Always visible) */}
      <div style={styles.summary}>
        {calculationResult && (
          <>
            <SummaryItem
              value={calculationResult.totalTiles.toLocaleString()}
              label="총 타일"
              accent
            />
            <SummaryItem
              value={`${calculationResult.wastePercentage}%`}
              label="로스율"
            />
            <SummaryItem
              value={calculationResult.cutTiles.toLocaleString()}
              label="절단"
            />
          </>
        )}
        {isCalculating && (
          <div style={styles.calculating}>
            <span style={styles.calculatingDot}>●</span>
            계산 중...
          </div>
        )}
      </div>

      {/* Expanded Content */}
      {panelState !== 'collapsed' && (
        <div style={styles.content}>
          {/* Pattern Selection */}
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>패턴</h3>
            <div style={styles.patternGrid}>
              {PATTERNS.map((p) => (
                <button
                  key={p.value}
                  style={{
                    ...styles.patternButton,
                    ...(pattern === p.value ? styles.patternButtonActive : {}),
                  }}
                  onClick={() => {
                    trigger('selection');
                    onPatternChange?.(p.value);
                  }}
                >
                  <span style={styles.patternIcon}>{p.icon}</span>
                  <span style={styles.patternLabel}>{p.label}</span>
                </button>
              ))}
            </div>
          </section>

          {/* Tile Settings */}
          <section style={styles.section}>
            <h3 style={styles.sectionTitle}>타일 크기</h3>
            <div style={styles.inputRow}>
              <SliderInput
                label="가로"
                value={tileWidth}
                min={50}
                max={1200}
                unit="mm"
                onChange={onTileWidthChange}
              />
              <SliderInput
                label="세로"
                value={tileHeight}
                min={50}
                max={1200}
                unit="mm"
                onChange={onTileHeightChange}
              />
              <SliderInput
                label="줄눈"
                value={gapSize}
                min={0}
                max={20}
                step={0.5}
                unit="mm"
                onChange={onGapChange}
              />
            </div>
          </section>

          {/* Selected Tile Info */}
          {selectedTile && panelState === 'expanded' && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>선택된 타일</h3>
              <div style={styles.tileInfo}>
                <InfoRow label="ID" value={selectedTile.id.slice(0, 8)} />
                <InfoRow label="위치" value={`(${selectedTile.x}, ${selectedTile.y})`} />
                <InfoRow label="크기" value={`${selectedTile.width} × ${selectedTile.height}`} />
                <InfoRow label="상태" value={selectedTile.state} />
              </div>
            </section>
          )}

          {/* Detailed Results */}
          {calculationResult && panelState === 'expanded' && (
            <section style={styles.section}>
              <h3 style={styles.sectionTitle}>상세 결과</h3>
              <div style={styles.detailGrid}>
                <DetailItem label="전체 타일" value={calculationResult.fullTiles} />
                <DetailItem label="절단 타일" value={calculationResult.cutTiles} />
                <DetailItem label="총 타일" value={calculationResult.totalTiles} />
                <DetailItem label="로스율" value={calculationResult.wastePercentage} />
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}

// ============================================================
// SUB COMPONENTS
// ============================================================

interface SummaryItemProps {
  value: string;
  label: string;
  accent?: boolean;
}

function SummaryItem({ value, label, accent }: SummaryItemProps) {
  return (
    <div style={styles.summaryItem}>
      <span style={{ ...styles.summaryValue, ...(accent ? styles.summaryValueAccent : {}) }}>
        {value}
      </span>
      <span style={styles.summaryLabel}>{label}</span>
    </div>
  );
}

interface SliderInputProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit: string;
  onChange?: (value: number) => void;
}

function SliderInput({ label, value, min, max, step = 1, unit, onChange }: SliderInputProps) {
  const { trigger } = useHaptics();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    trigger('sliderSnap');
    onChange?.(Number(e.target.value));
  };

  return (
    <div style={styles.sliderContainer}>
      <div style={styles.sliderHeader}>
        <span style={styles.sliderLabel}>{label}</span>
        <span style={styles.sliderValue}>
          {value} {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleChange}
        style={styles.slider}
      />
    </div>
  );
}

interface InfoRowProps {
  label: string;
  value: string | number;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <div style={styles.infoRow}>
      <span style={styles.infoLabel}>{label}</span>
      <span style={styles.infoValue}>{value}</span>
    </div>
  );
}

interface DetailItemProps {
  label: string;
  value: number;
}

function DetailItem({ label, value }: DetailItemProps) {
  return (
    <div style={styles.detailItem}>
      <span style={styles.detailValue}>{value.toLocaleString()}</span>
      <span style={styles.detailLabel}>{label}</span>
    </div>
  );
}

// ============================================================
// STYLES
// ============================================================

const styles: Record<string, React.CSSProperties> = {
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    background: colors.background.secondary,
    borderTopLeftRadius: borderRadius.modal,
    borderTopRightRadius: borderRadius.modal,
    boxShadow: shadows.bottomSheet,
    zIndex: zIndex.bottomPanel,
    transition: 'height 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },

  // Drag Handle
  dragHandle: {
    display: 'flex',
    justifyContent: 'center',
    padding: `${spacing.md} 0`,
    cursor: 'grab',
  },

  dragIndicator: {
    width: '36px',
    height: '4px',
    background: colors.background.elevated,
    borderRadius: borderRadius.full,
  },

  // Summary
  summary: {
    display: 'flex',
    justifyContent: 'space-around',
    padding: `0 ${spacing.xl} ${spacing.lg}`,
  },

  summaryItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.xs,
  },

  summaryValue: {
    fontSize: typography.fontSize.headingL,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.primary,
  },

  summaryValueAccent: {
    color: colors.accent.lime,
  },

  summaryLabel: {
    fontSize: typography.fontSize.caption,
    color: colors.text.secondary,
  },

  calculating: {
    display: 'flex',
    alignItems: 'center',
    gap: spacing.sm,
    fontSize: typography.fontSize.bodyS,
    color: colors.accent.lime,
  },

  calculatingDot: {
    animation: 'pulse 1s infinite',
    fontSize: '8px',
  },

  // Content
  content: {
    flex: 1,
    padding: `0 ${spacing.xl}`,
    overflowY: 'auto',
  },

  section: {
    marginBottom: spacing.xl,
  },

  sectionTitle: {
    margin: `0 0 ${spacing.md} 0`,
    fontSize: typography.fontSize.bodyS,
    fontWeight: typography.fontWeight.medium,
    color: colors.text.secondary,
    textTransform: 'uppercase',
    letterSpacing: typography.letterSpacing.wide,
  },

  // Pattern Grid
  patternGrid: {
    display: 'flex',
    gap: spacing.sm,
    overflowX: 'auto',
    paddingBottom: spacing.sm,
  },

  patternButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    gap: spacing.xs,
    padding: `${spacing.md} ${spacing.lg}`,
    background: colors.background.tertiary,
    border: 'none',
    borderRadius: borderRadius.lg,
    cursor: 'pointer',
    transition: 'all 0.2s ease',
    minWidth: '72px',
  },

  patternButtonActive: {
    background: colors.accent.limeMuted,
    boxShadow: `inset 0 0 0 2px ${colors.accent.lime}`,
  },

  patternIcon: {
    fontSize: '24px',
  },

  patternLabel: {
    fontSize: typography.fontSize.caption,
    color: colors.text.secondary,
  },

  // Input Row
  inputRow: {
    display: 'flex',
    gap: spacing.md,
  },

  sliderContainer: {
    flex: 1,
  },

  sliderHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },

  sliderLabel: {
    fontSize: typography.fontSize.caption,
    color: colors.text.secondary,
  },

  sliderValue: {
    fontSize: typography.fontSize.caption,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.primary,
  },

  slider: {
    width: '100%',
    height: '4px',
    background: colors.background.elevated,
    borderRadius: borderRadius.full,
    appearance: 'none',
    cursor: 'pointer',
  },

  // Tile Info
  tileInfo: {
    background: colors.background.tertiary,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },

  infoRow: {
    display: 'flex',
    justifyContent: 'space-between',
    padding: `${spacing.xs} 0`,
    borderBottom: `1px solid ${colors.border.default}`,
  },

  infoLabel: {
    fontSize: typography.fontSize.bodyS,
    color: colors.text.secondary,
  },

  infoValue: {
    fontSize: typography.fontSize.bodyS,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.primary,
  },

  // Detail Grid
  detailGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(2, 1fr)',
    gap: spacing.md,
  },

  detailItem: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    padding: spacing.md,
    background: colors.background.tertiary,
    borderRadius: borderRadius.md,
  },

  detailValue: {
    fontSize: typography.fontSize.headingM,
    fontWeight: typography.fontWeight.bold,
    fontFamily: typography.fontFamily.mono,
    color: colors.text.primary,
  },

  detailLabel: {
    fontSize: typography.fontSize.caption,
    color: colors.text.secondary,
  },
};

export default BottomContextPanel;
