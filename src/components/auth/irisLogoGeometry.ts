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

/**
 * Welds duplicate vertices and runs 4-way midpoint subdivision so cap faces gain
 * dense interior vertices before curvilinear Z sculpting.
 */
function weldAndSubdivide(source: THREE.BufferGeometry, passes: number): THREE.BufferGeometry {
  const posAttr = source.getAttribute('position')
  const rawIdx = source.getIndex()
  const triCount = rawIdx ? Math.floor(rawIdx.count / 3) : Math.floor(posAttr.count / 3)

  const positions: number[] = []
  const vertexMap = new Map<string, number>()

  const getOrCreateVertex = (x: number, y: number, z: number): number => {
    const key = `${Math.round(x * 10000)}_${Math.round(y * 10000)}_${Math.round(z * 10000)}`
    const existing = vertexMap.get(key)
    if (existing !== undefined) return existing
    const idx = positions.length / 3
    positions.push(x, y, z)
    vertexMap.set(key, idx)
    return idx
  }

  let indices: number[] = []
  for (let i = 0; i < triCount; i++) {
    const a = rawIdx ? rawIdx.getX(i * 3) : i * 3
    const b = rawIdx ? rawIdx.getX(i * 3 + 1) : i * 3 + 1
    const c = rawIdx ? rawIdx.getX(i * 3 + 2) : i * 3 + 2
    const ia = getOrCreateVertex(posAttr.getX(a), posAttr.getY(a), posAttr.getZ(a))
    const ib = getOrCreateVertex(posAttr.getX(b), posAttr.getY(b), posAttr.getZ(b))
    const ic = getOrCreateVertex(posAttr.getX(c), posAttr.getY(c), posAttr.getZ(c))
    if (ia !== ib && ib !== ic && ia !== ic) {
      indices.push(ia, ib, ic)
    }
  }

  for (let pass = 0; pass < passes; pass++) {
    const midpointCache = new Map<string, number>()
    const getMidpoint = (i1: number, i2: number): number => {
      const a = Math.min(i1, i2)
      const b = Math.max(i1, i2)
      const edgeKey = `${a}_${b}`
      const cached = midpointCache.get(edgeKey)
      if (cached !== undefined) return cached
      const mx = (positions[a * 3] + positions[b * 3]) * 0.5
      const my = (positions[a * 3 + 1] + positions[b * 3 + 1]) * 0.5
      const mz = (positions[a * 3 + 2] + positions[b * 3 + 2]) * 0.5
      const midIdx = getOrCreateVertex(mx, my, mz)
      midpointCache.set(edgeKey, midIdx)
      return midIdx
    }

    const nextIndices: number[] = []
    for (let t = 0; t < indices.length; t += 3) {
      const i0 = indices[t]
      const i1 = indices[t + 1]
      const i2 = indices[t + 2]
      const m01 = getMidpoint(i0, i1)
      const m12 = getMidpoint(i1, i2)
      const m20 = getMidpoint(i2, i0)
      nextIndices.push(i0, m01, m20, m01, i1, m12, m20, m12, i2, m01, m12, m20)
    }
    indices = nextIndices
  }

  source.dispose()
  const out = new THREE.BufferGeometry()
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  out.setIndex(indices)
  return out
}

interface PetalSculptProfile {
  root: [number, number]
  tip: [number, number]
  halfWidth: number
  depth: number
  bevelThickness: number
  bevelSize: number
  spineRelief: number
  cupHeight: number
  tipCurl: number
  subdivisions?: number
}

/**
 * Transforms an exact 2D iris glyph shape into a sculpted double-curved 3D relief
 * without tearing bevel seams or distorting the frontal brand silhouette.
 */
function createSculptedPetal(shape: THREE.Shape, profile: PetalSculptProfile): THREE.BufferGeometry {
  const base = new THREE.ExtrudeGeometry(shape, {
    depth: profile.depth,
    bevelEnabled: true,
    bevelThickness: profile.bevelThickness,
    bevelSize: profile.bevelSize,
    bevelOffset: 0,
    bevelSegments: 2,
    curveSegments: 22,
  })
  base.translate(0, 0, -profile.depth * 0.5)

  const geom = weldAndSubdivide(base, profile.subdivisions ?? 2)
  const pos = geom.getAttribute('position')

  const dx = profile.tip[0] - profile.root[0]
  const dy = profile.tip[1] - profile.root[1]
  const len = Math.max(Math.hypot(dx, dy), 0.001)
  const ux = dx / len
  const uy = dy / len
  const px = -uy
  const py = ux
  const halfFullZ = Math.max(profile.depth * 0.5 + profile.bevelThickness, 0.001)

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i)
    const vy = pos.getY(i)
    const vz = pos.getZ(i)

    const rx = vx - profile.root[0]
    const ry = vy - profile.root[1]
    const t = THREE.MathUtils.clamp((rx * ux + ry * uy) / len, 0, 1)
    const absU = Math.min(Math.abs(rx * px + ry * py) / Math.max(profile.halfWidth, 0.01), 1)

    const normZ = THREE.MathUtils.clamp(vz / halfFullZ, -1, 1)
    const archZ =
      Math.sin(t * Math.PI) * profile.cupHeight + Math.pow(t, 1.45) * profile.tipCurl
    const midribEnv = Math.sin(Math.pow(t, 0.68) * Math.PI)
    const midribDome = Math.cos(absU * Math.PI * 0.5) * midribEnv * profile.spineRelief

    const newZ = archZ + normZ * (halfFullZ * 0.6 + midribDome)
    pos.setZ(i, newZ)
  }

  pos.needsUpdate = true
  geom.computeVertexNormals()
  return geom
}

export interface IrisPieceSpec {
  id: 'standard' | 'leftWing' | 'rightWing' | 'leftFall' | 'rightFall' | 'stem'
  geometry: THREE.BufferGeometry
  restPos: [number, number, number]
  explodeOffset: [number, number, number]
  explodeRot: [number, number, number]
  materialKind: 'porcelain-primary' | 'porcelain-wing' | 'emerald-fall' | 'porcelain-stem'
}

export function createIrisSculptureGeometries(): IrisPieceSpec[] {
  // 1. Central upright standard petal (sculpted ivory dome arching slightly forward at heart, sweeping softly back at crest)
  const standardShape = buildCubicShape(pt(32, 6), [
    [...pt(25.5, 16), ...pt(24, 25.5), ...pt(32, 34)],
    [...pt(40, 25.5), ...pt(38.5, 16), ...pt(32, 6)],
  ])

  // 2. Left & right lateral wings (cupped upward + layered behind central standard)
  const leftWingShape = buildCubicShape(pt(13, 18.5), [
    [...pt(13.5, 27.5), ...pt(19.5, 34), ...pt(29, 36)],
    [...pt(26, 27), ...pt(21, 21), ...pt(13, 18.5)],
  ])
  const rightWingShape = buildCubicShape(pt(51, 18.5), [
    [...pt(50.5, 27.5), ...pt(44.5, 34), ...pt(35, 36)],
    [...pt(38, 27), ...pt(43, 21), ...pt(51, 18.5)],
  ])

  // 3. Lower Left & Right Emerald Falls (prominent forward-arched translucent emerald petals)
  const leftFallShape = buildCubicShape(
    pt(32, 35.5),
    [
      [...pt(21.5, 36.5), ...pt(13, 43.5), ...pt(11.5, 53)],
      [...pt(20.5, 53), ...pt(27.5, 47), ...pt(32, 38.5)],
    ],
    pt(32, 35.5),
  )
  const rightFallShape = buildCubicShape(
    pt(32, 35.5),
    [
      [...pt(42.5, 36.5), ...pt(51, 43.5), ...pt(52.5, 53)],
      [...pt(43.5, 53), ...pt(36.5, 47), ...pt(32, 38.5)],
    ],
    pt(32, 35.5),
  )

  // 4. Central architectural stem spine matching `M32 38V58` rounded stroke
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
      geometry: createSculptedPetal(standardShape, {
        root: pt(32, 34),
        tip: pt(32, 6),
        halfWidth: 4.8 * IRIS_WORLD_SCALE,
        depth: 0.08,
        bevelThickness: 0.015,
        bevelSize: 0.008,
        spineRelief: 0.13,
        cupHeight: 0.06,
        tipCurl: -0.05,
      }),
      restPos: [0, 0, 0.03],
      explodeOffset: [0, 0.48, 0.36],
      explodeRot: [-0.28, 0.24, 0.0],
      materialKind: 'porcelain-primary',
    },
    {
      id: 'leftWing',
      geometry: createSculptedPetal(leftWingShape, {
        root: pt(29, 36),
        tip: pt(13, 18.5),
        halfWidth: 5.2 * IRIS_WORLD_SCALE,
        depth: 0.07,
        bevelThickness: 0.013,
        bevelSize: 0.007,
        spineRelief: 0.1,
        cupHeight: 0.04,
        tipCurl: -0.09,
      }),
      restPos: [0, 0, -0.035],
      explodeOffset: [-0.52, 0.2, 0.18],
      explodeRot: [0.2, -0.58, 0.24],
      materialKind: 'porcelain-wing',
    },
    {
      id: 'rightWing',
      geometry: createSculptedPetal(rightWingShape, {
        root: pt(35, 36),
        tip: pt(51, 18.5),
        halfWidth: 5.2 * IRIS_WORLD_SCALE,
        depth: 0.07,
        bevelThickness: 0.013,
        bevelSize: 0.007,
        spineRelief: 0.1,
        cupHeight: 0.04,
        tipCurl: -0.09,
      }),
      restPos: [0, 0, -0.035],
      explodeOffset: [0.52, 0.2, -0.18],
      explodeRot: [0.2, 0.58, -0.24],
      materialKind: 'porcelain-wing',
    },
    {
      id: 'leftFall',
      geometry: createSculptedPetal(leftFallShape, {
        root: pt(32, 36.8),
        tip: pt(11.5, 53),
        halfWidth: 6.2 * IRIS_WORLD_SCALE,
        depth: 0.085,
        bevelThickness: 0.016,
        bevelSize: 0.009,
        spineRelief: 0.145,
        cupHeight: 0.09,
        tipCurl: -0.07,
      }),
      restPos: [0, 0, 0.075],
      explodeOffset: [-0.46, -0.36, 0.3],
      explodeRot: [0.34, -0.44, -0.18],
      materialKind: 'emerald-fall',
    },
    {
      id: 'rightFall',
      geometry: createSculptedPetal(rightFallShape, {
        root: pt(32, 36.8),
        tip: pt(52.5, 53),
        halfWidth: 6.2 * IRIS_WORLD_SCALE,
        depth: 0.085,
        bevelThickness: 0.016,
        bevelSize: 0.009,
        spineRelief: 0.145,
        cupHeight: 0.09,
        tipCurl: -0.07,
      }),
      restPos: [0, 0, 0.075],
      explodeOffset: [0.46, -0.36, -0.24],
      explodeRot: [0.34, 0.44, 0.18],
      materialKind: 'emerald-fall',
    },
    {
      id: 'stem',
      geometry: createSculptedPetal(stemShape, {
        root: [0, topY],
        tip: [0, botY],
        halfWidth: halfW * 1.1,
        depth: 0.055,
        bevelThickness: 0.015,
        bevelSize: 0.012,
        spineRelief: 0.035,
        cupHeight: 0.015,
        tipCurl: -0.01,
        subdivisions: 1,
      }),
      restPos: [0, 0, -0.015],
      explodeOffset: [0, -0.5, -0.26],
      explodeRot: [-0.22, 0.44, 0],
      materialKind: 'porcelain-stem',
    },
  ]
}
