import * as THREE from 'three'

/**
 * Coordinates traced directly from `src/components/brand/IrisLogo.tsx` (viewBox 0..64, core at 32, 34.5).
 * Keeping a single geometric definition guarantees the 3D WebGL sculpture and SVG fallback match
 * the exact proportions, Bezier contours, and symmetry of the JANASATHI AI emblem.
 */
const SVG_CORE_X = 32
const SVG_CORE_Y = 34.5
export const IRIS_WORLD_SCALE = 0.056

function pt(sx: number, sy: number, scale = IRIS_WORLD_SCALE): [number, number] {
  return [(sx - SVG_CORE_X) * scale, -(sy - SVG_CORE_Y) * scale]
}

export const IRIS_SVG_PATHS = {
  standard: 'M32 6C25.5 16 24 25.5 32 34C40 25.5 38.5 16 32 6Z',
  leftWing: 'M13 18.5C13.5 27.5 19.5 34 29 36C26 27 21 21 13 18.5Z',
  rightWing: 'M51 18.5C50.5 27.5 44.5 34 35 36C38 27 43 21 51 18.5Z',
  leftFall: 'M32 35.5C21.5 36.5 13 43.5 11.5 53C20.5 53 27.5 47 32 38.5Z',
  rightFall: 'M32 35.5C42.5 36.5 51 43.5 52.5 53C43.5 53 36.5 47 32 38.5Z',
  stem: 'M32 38V58',
} as const

function buildCubicShape(
  start: [number, number],
  segments: readonly [number, number, number, number, number, number][],
  lineEnd?: [number, number],
): THREE.Shape {
  const shape = new THREE.Shape()
  shape.moveTo(start[0], start[1])
  for (const [c1x, c1y, c2x, c2y, ex, ey] of segments) {
    shape.bezierCurveTo(c1x, c1y, c2x, c2y, ex, ey)
  }
  if (lineEnd) {
    shape.lineTo(lineEnd[0], lineEnd[1])
  }
  shape.closePath()
  return shape
}

function createExtrudedPetal(
  shape: THREE.Shape,
  depth: number,
  bevelThickness: number,
  bevelSize: number,
): THREE.ExtrudeGeometry {
  const geom = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: true,
    bevelThickness,
    bevelSize,
    bevelOffset: 0,
    bevelSegments: 3,
    curveSegments: 22,
  })
  // Center along Z around 0 so depth extrusion is symmetric in front/back
  geom.translate(0, 0, -depth * 0.5)
  geom.computeVertexNormals()
  return geom
}

export interface IrisPieceSpec {
  id: 'standard' | 'leftWing' | 'rightWing' | 'leftFall' | 'rightFall' | 'stem'
  geometry: THREE.ExtrudeGeometry
  restPos: [number, number, number]
  explodeOffset: [number, number, number]
  explodeRot: [number, number, number]
  materialKind: 'porcelain-primary' | 'porcelain-wing' | 'emerald-fall' | 'porcelain-stem'
}

export function createIrisSculptureGeometries(): IrisPieceSpec[] {
  // 1. Central upright standard petal
  const standardShape = buildCubicShape(pt(32, 6), [
    [...pt(25.5, 16), ...pt(24, 25.5), ...pt(32, 34)],
    [...pt(40, 25.5), ...pt(38.5, 16), ...pt(32, 6)],
  ])

  // 2. Left lateral wing petal
  const leftWingShape = buildCubicShape(pt(13, 18.5), [
    [...pt(13.5, 27.5), ...pt(19.5, 34), ...pt(29, 36)],
    [...pt(26, 27), ...pt(21, 21), ...pt(13, 18.5)],
  ])

  // 3. Right lateral wing petal
  const rightWingShape = buildCubicShape(pt(51, 18.5), [
    [...pt(50.5, 27.5), ...pt(44.5, 34), ...pt(35, 36)],
    [...pt(38, 27), ...pt(43, 21), ...pt(51, 18.5)],
  ])

  // 4. Lower Left Emerald Fall (left half of paired lower falls)
  const leftFallShape = buildCubicShape(
    pt(32, 35.5),
    [
      [...pt(21.5, 36.5), ...pt(13, 43.5), ...pt(11.5, 53)],
      [...pt(20.5, 53), ...pt(27.5, 47), ...pt(32, 38.5)],
    ],
    pt(32, 35.5),
  )

  // 5. Lower Right Emerald Fall (right half of paired lower falls)
  const rightFallShape = buildCubicShape(
    pt(32, 35.5),
    [
      [...pt(42.5, 36.5), ...pt(51, 43.5), ...pt(52.5, 53)],
      [...pt(43.5, 53), ...pt(36.5, 47), ...pt(32, 38.5)],
    ],
    pt(32, 35.5),
  )

  // 6. Central architectural stem spine matching `M32 38V58` rounded stroke
  const stemShape = new THREE.Shape()
  const halfW = 0.78 * IRIS_WORLD_SCALE
  const topY = -(38 - SVG_CORE_Y) * IRIS_WORLD_SCALE
  const botY = -(55.5 - SVG_CORE_Y) * IRIS_WORLD_SCALE
  stemShape.moveTo(-halfW, topY)
  stemShape.lineTo(-halfW, botY)
  stemShape.absarc(0, botY, halfW, Math.PI, Math.PI * 2, false)
  stemShape.lineTo(halfW, topY)
  stemShape.absarc(0, topY, halfW, 0, Math.PI, false)

  return [
    {
      id: 'standard',
      geometry: createExtrudedPetal(standardShape, 0.16, 0.045, 0.03),
      restPos: [0, 0, 0.04],
      explodeOffset: [0, 0.54, 0.42],
      explodeRot: [-0.34, 0.28, 0.0],
      materialKind: 'porcelain-primary',
    },
    {
      id: 'leftWing',
      geometry: createExtrudedPetal(leftWingShape, 0.13, 0.038, 0.026),
      restPos: [0, 0, -0.04],
      explodeOffset: [-0.58, 0.22, 0.22],
      explodeRot: [0.22, -0.64, 0.28],
      materialKind: 'porcelain-wing',
    },
    {
      id: 'rightWing',
      geometry: createExtrudedPetal(rightWingShape, 0.13, 0.038, 0.026),
      restPos: [0, 0, -0.04],
      explodeOffset: [0.58, 0.22, -0.22],
      explodeRot: [0.22, 0.64, -0.28],
      materialKind: 'porcelain-wing',
    },
    {
      id: 'leftFall',
      geometry: createExtrudedPetal(leftFallShape, 0.17, 0.048, 0.032),
      restPos: [0, 0, 0.08],
      explodeOffset: [-0.52, -0.4, 0.34],
      explodeRot: [0.4, -0.48, -0.2],
      materialKind: 'emerald-fall',
    },
    {
      id: 'rightFall',
      geometry: createExtrudedPetal(rightFallShape, 0.17, 0.048, 0.032),
      restPos: [0, 0, 0.08],
      explodeOffset: [0.52, -0.4, -0.26],
      explodeRot: [0.4, 0.48, 0.2],
      materialKind: 'emerald-fall',
    },
    {
      id: 'stem',
      geometry: createExtrudedPetal(stemShape, 0.09, 0.026, 0.018),
      restPos: [0, 0, -0.02],
      explodeOffset: [0, -0.56, -0.32],
      explodeRot: [-0.24, 0.52, 0],
      materialKind: 'porcelain-stem',
    },
  ]
}
