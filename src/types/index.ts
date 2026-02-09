import { z } from 'zod';
import * as THREE from 'three';

// ============================================
// Ch 1.3.1: 입력 데이터 모델 + Zod 스키마
// ============================================

export const TileCalculationInputSchema = z.object({
  areaWidth: z.number()
    .int('면적은 정수여야 합니다')
    .min(100, '최소 100mm 이상')
    .max(99_999_999, '최대 99,999,999mm 이하'),

  areaHeight: z.number()
    .int()
    .min(100)
    .max(99_999_999),

  tileWidth: z.number()
    .int()
    .min(10, '타일 크기는 최소 10mm')
    .max(9999),

  tileHeight: z.number()
    .int()
    .min(10)
    .max(9999),

  gapSize: z.number()
    .min(0, '줄눈은 0 이상')
    .max(50)
    .multipleOf(0.1, '소수점 1자리까지'),

  startLine: z.object({
    x: z.enum(['LEFT', 'CENTER', 'RIGHT']),
    y: z.enum(['TOP', 'CENTER', 'BOTTOM'])
  })
});

export type TileCalculationInput = z.infer<typeof TileCalculationInputSchema>;

// ============================================
// 타일 인스턴스 타입
// ============================================

export const TileTypeSchema = z.enum(['FULL', 'LARGE', 'SMALL']);
export type TileType = z.infer<typeof TileTypeSchema>;

export const TileStateSchema = z.enum(['STATIC', 'EDITING', 'MODIFIED']);
export type TileState = z.infer<typeof TileStateSchema>;

export interface Tile {
  id: string;
  x: number;
  y: number;
  z: number;
  width: number;
  height: number;
  thickness: number;
  row: number;
  col: number;
  rotation: number;
  type: TileType;
  state: TileState;
}

export interface TilePlacement {
  x: number;
  y: number;
  rotation: number;
}

// ============================================
// Ch 4.5: 3D 씬 데이터 구조
// ============================================

export interface Vector3 {
  x: number;
  y: number;
  z: number;
}

export interface Euler {
  x: number;
  y: number;
  z: number;
}

export interface Scene3DConfig {
  room: {
    width: number;
    depth: number;
    height: number;
  };
  camera: {
    fov: number;
    initialPosition: Vector3;
    initialTarget: Vector3;
  };
  lighting: {
    ambient: {
      color: number;
      intensity: number;
    };
    directional: {
      color: number;
      intensity: number;
      position: Vector3;
      castShadow: boolean;
    };
  };
  surfaces: {
    floor: SurfaceTileData;
    wall1: SurfaceTileData;
    wall2: SurfaceTileData;
    wall3: SurfaceTileData;
    wall4: SurfaceTileData;
  };
}

export interface SurfaceTileData {
  tiles: TileInstance[];
  pattern: PatternType;
  material: MaterialConfig;
  visible: boolean;
}

export interface TileInstance {
  id: string;
  position: Vector3;
  rotation: Euler;
  scale: Vector3;
  dimensions: {
    width: number;
    height: number;
    thickness: number;
  };
  type: TileType;
}

export interface MaterialConfig {
  color: number;
  roughness: number;
  metalness: number;
  textureUrl?: string;
  bumpMapUrl?: string;
}

// ============================================
// 패턴 타입
// ============================================

export const PatternTypeSchema = z.enum([
  'STRAIGHT',
  'HERRINGBONE',
  'BRICK',
  'DIAGONAL',
  'RANDOM'
]);
export type PatternType = z.infer<typeof PatternTypeSchema>;

// ============================================
// Ch 6: 프로젝트 데이터 스키마
// ============================================

export const TileProjectSchema = z.object({
  projectId: z.string().uuid(),
  projectName: z.string().min(1).max(100),
  createdAt: z.number(),
  updatedAt: z.number(),
  thumbnail: z.string().optional(),

  settings: z.object({
    areaWidth: z.number(),
    areaHeight: z.number(),
    tileWidth: z.number(),
    tileHeight: z.number(),
    gapSize: z.number(),
    pattern: PatternTypeSchema,
    startLine: z.object({
      x: z.enum(['LEFT', 'CENTER', 'RIGHT']),
      y: z.enum(['TOP', 'CENTER', 'BOTTOM'])
    })
  }),

  tiles: z.array(z.object({
    id: z.string(),
    x: z.number(),
    y: z.number(),
    z: z.number(),
    width: z.number(),
    height: z.number(),
    rotation: z.number(),
    type: TileTypeSchema,
    state: TileStateSchema
  })),

  scene3DConfig: z.any().optional()
});

export type TileProject = z.infer<typeof TileProjectSchema>;

// ============================================
// 계산 결과 타입
// ============================================

export interface TileCalculationResult {
  tiles: Tile[];
  totalTiles: number;
  fullTiles: number;
  cutTiles: number;
  wastePercentage: number;
  calculationTimeMs: number;
}

// ============================================
// HybridTileRenderer 상태 타입
// ============================================

export interface TileRenderState {
  state: TileState;
  instanceIndex: number;
  originalData: Tile;
  editMesh?: THREE.Mesh;
}

// ============================================
// QuadTree 타입
// ============================================

export interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface QuadTreeTile {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  row: number;
  col: number;
}
