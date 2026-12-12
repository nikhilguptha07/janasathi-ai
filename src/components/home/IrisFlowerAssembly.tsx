import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useMotionPreference } from '../../context/contextStore'

interface PetalDef {
  angle: number
  isOuter: boolean
  startOffset: [number, number, number]
  startRotation: [number, number, number]
}

const IRIS_PETALS: readonly PetalDef[] = [
  // Three upright inner standards (alternating 120 deg)
  { angle: Math.PI / 6, isOuter: false, startOffset: [-2.2, 1.8, -0.8], startRotation: [0.5, -0.4, 0.8] },
  { angle: (5 * Math.PI) / 6, isOuter: false, startOffset: [2.3, 1.6, -0.7], startRotation: [-0.4, 0.5, -0.7] },
  { angle: (3 * Math.PI) / 2, isOuter: false, startOffset: [0.1, 2.2, 1.4], startRotation: [0.7, 0.2, 0.4] },
  // Three sweeping outer falls
  { angle: Math.PI / 2, isOuter: true, startOffset: [0.0, -2.1, -1.3], startRotation: [-0.6, 0.3, -0.8] },
  { angle: (7 * Math.PI) / 6, isOuter: true, startOffset: [-2.4, -1.6, 1.2], startRotation: [0.4, -0.6, 0.6] },
  { angle: (11 * Math.PI) / 6, isOuter: true, startOffset: [2.4, -1.5, 1.1], startRotation: [-0.5, 0.4, -0.5] },
]

function createIrisPetalGeometry(isOuter: boolean): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  const scale = isOuter ? 1.0 : 0.78
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.42 * scale, 0.36 * scale, 0.78 * scale, 0.96 * scale, 0.52 * scale, 1.64 * scale)
  shape.bezierCurveTo(0.28 * scale, 2.1 * scale, 0.08 * scale, 2.28 * scale, 0, 2.34 * scale)
  shape.bezierCurveTo(-0.08 * scale, 2.28 * scale, -0.28 * scale, 2.1 * scale, -0.52 * scale, 1.64 * scale)
  shape.bezierCurveTo(-0.78 * scale, 0.96 * scale, -0.42 * scale, 0.36 * scale, 0, 0)

  return new THREE.ExtrudeGeometry(shape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.025,
    bevelSize: 0.025,
    bevelSegments: 4,
    curveSegments: 24,
  })
}

function IrisFlowerGroup({
  progress,
  reducedMotion,
}: {
  progress: number
  reducedMotion: boolean
}) {
  const rootRef = useRef<THREE.Group>(null)
  const petalRefs = useRef<(THREE.Group | null)[]>([])

  const outerGeom = useMemo(() => createIrisPetalGeometry(true), [])
  const innerGeom = useMemo(() => createIrisPetalGeometry(false), [])

  useEffect(() => {
    return () => {
      outerGeom.dispose()
      innerGeom.dispose()
    }
  }, [outerGeom, innerGeom])

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime()
    const assembled = reducedMotion ? 1 : THREE.MathUtils.clamp(progress, 0, 1)

    if (rootRef.current && !reducedMotion) {
      rootRef.current.rotation.y = Math.sin(t * 0.28) * 0.2 + assembled * 0.25
    }

    IRIS_PETALS.forEach((petal, idx) => {
      const node = petalRefs.current[idx]
      if (!node) return

      const radiusTarget = petal.isOuter ? 0.3 : 0.16
      const tx = Math.cos(petal.angle) * radiusTarget
      const tz = Math.sin(petal.angle) * radiusTarget
      const ty = petal.isOuter ? -0.35 : -0.08

      node.position.x = THREE.MathUtils.lerp(petal.startOffset[0], tx, assembled)
      node.position.y = THREE.MathUtils.lerp(petal.startOffset[1], ty, assembled)
      node.position.z = THREE.MathUtils.lerp(petal.startOffset[2], tz, assembled)

      const targetTiltX = petal.isOuter ? 0.72 : 0.24
      node.rotation.order = 'YXZ'
      node.rotation.y = -petal.angle + Math.PI / 2
      node.rotation.x = THREE.MathUtils.lerp(petal.startRotation[0], targetTiltX, assembled)
      node.rotation.z = THREE.MathUtils.lerp(petal.startRotation[2], 0, assembled)
    })
  })

  return (
    <group ref={rootRef} position={[0, -0.45, 0]} scale={1.06}>
      {IRIS_PETALS.map((petal, idx) => (
        <group
          key={idx}
          ref={(el) => {
            petalRefs.current[idx] = el
          }}
        >
          <mesh geometry={petal.isOuter ? outerGeom : innerGeom} castShadow receiveShadow>
            <meshStandardMaterial
              color={petal.isOuter ? '#047857' : '#F8FAFC'}
              roughness={0.32}
              metalness={0.18}
              emissive="#047857"
              emissiveIntensity={petal.isOuter ? 0.22 : 0.08}
            />
          </mesh>
          {/* Crisp porcelain/emerald center vein */}
          <mesh position={[0, petal.isOuter ? 0.95 : 0.78, 0.08]}>
            <boxGeometry args={[0.045, petal.isOuter ? 1.15 : 0.9, 0.03]} />
            <meshStandardMaterial
              color={petal.isOuter ? '#F8FAFC' : '#047857'}
              roughness={0.35}
              metalness={0.15}
            />
          </mesh>
        </group>
      ))}

      {/* Central core emblem */}
      <mesh position={[0, 0.3, 0]}>
        <sphereGeometry args={[0.16, 24, 24]} />
        <meshStandardMaterial
          color="#F8FAFC"
          emissive="#047857"
          emissiveIntensity={0.45}
          roughness={0.22}
          metalness={0.3}
        />
      </mesh>
    </group>
  )
}

export function IrisFlowerAssembly({ progress }: { progress: number }) {
  const { prefersReducedMotion } = useMotionPreference()
  const wrapperRef = useRef<HTMLDivElement | null>(null)
  const [inView, setInView] = useState(true)
  const [webglReady, setWebglReady] = useState(true)

  useEffect(() => {
    try {
      const testCanvas = document.createElement('canvas')
      const gl = testCanvas.getContext('webgl') || testCanvas.getContext('experimental-webgl')
      if (!gl) setWebglReady(false)
    } catch {
      setWebglReady(false)
    }
  }, [])

  useEffect(() => {
    const el = wrapperRef.current
    if (!el || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]) setInView(entries[0].isIntersecting)
      },
      { rootMargin: '180px' },
    )
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const pct = Math.round(THREE.MathUtils.clamp(prefersReducedMotion ? 1 : progress, 0, 1) * 100)

  return (
    <div
      ref={wrapperRef}
      className="relative h-[360px] w-full overflow-hidden rounded-3xl border border-[#F8FAFC]/15 bg-[#0B1528] shadow-2xl sm:h-[440px]"
      aria-label="Interactive 3D Emerald Iris flower assembly"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 48%, rgba(4, 120, 87, 0.24) 0%, rgba(11, 21, 40, 0) 68%)',
        }}
      />

      {webglReady ? (
        <Canvas
          shadows
          camera={{ position: [0, 1.55, 5.25], fov: 40 }}
          dpr={[1, 1.5]}
          frameloop={inView && !prefersReducedMotion ? 'always' : 'demand'}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.6} color="#F8FAFC" />
          <directionalLight position={[4, 6, 4]} intensity={1.7} color="#F8FAFC" castShadow />
          <pointLight position={[-3.5, 2, -2]} intensity={0.9} color="#047857" />
          <IrisFlowerGroup progress={progress} reducedMotion={prefersReducedMotion} />
        </Canvas>
      ) : (
        <div className="flex h-full items-center justify-center">
          <div className="h-40 w-40 rounded-full border-2 border-[#047857] bg-[#F8FAFC]/10" />
        </div>
      )}

      <div className="pointer-events-none absolute bottom-4 left-5 right-5 flex items-center justify-between text-xs text-[#F8FAFC]/75">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>Scroll-driven Iris Convergence</span>
        </span>
        <span className="font-mono text-xs tabular-nums text-[#F8FAFC]">{pct}%</span>
      </div>
    </div>
  )
}
