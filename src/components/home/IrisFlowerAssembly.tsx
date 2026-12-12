import { Suspense, useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import * as THREE from 'three'
import { useMotionPreference } from '../../context/contextStore'

gsap.registerPlugin(ScrollTrigger)

interface IrisFlowerAssemblyProps {
  triggerRef: React.RefObject<HTMLElement | null>
}

interface PetalSpec {
  id: string
  color: string
  width: number
  height: number
  assembledPos: [number, number, number]
  assembledRot: [number, number, number]
  scatteredPos: [number, number, number]
  scatteredRot: [number, number, number]
}

function createIrisPetalGeometry(width: number, height: number): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(-width * 0.58, height * 0.28, -width * 0.65, height * 0.72, 0, height)
  shape.bezierCurveTo(width * 0.65, height * 0.72, width * 0.58, height * 0.28, 0, 0)

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.04,
    bevelEnabled: true,
    bevelThickness: 0.015,
    bevelSize: 0.015,
    bevelSegments: 2,
    curveSegments: 18,
  })
  geo.center()
  return geo
}

const PETAL_SPECS: readonly PetalSpec[] = [
  {
    id: 'standard-center',
    color: '#351016',
    width: 0.72,
    height: 1.55,
    assembledPos: [0, 0.78, 0.06],
    assembledRot: [0.12, 0, 0],
    scatteredPos: [0, 2.35, -0.6],
    scatteredRot: [-0.45, 0.35, 0.2],
  },
  {
    id: 'lateral-left',
    color: '#A52E36',
    width: 0.64,
    height: 1.25,
    assembledPos: [-0.62, 0.42, 0.12],
    assembledRot: [0.18, 0.24, 0.62],
    scatteredPos: [-2.15, 1.45, -0.4],
    scatteredRot: [-0.35, -0.55, 1.35],
  },
  {
    id: 'lateral-right',
    color: '#A52E36',
    width: 0.64,
    height: 1.25,
    assembledPos: [0.62, 0.42, 0.12],
    assembledRot: [0.18, -0.24, -0.62],
    scatteredPos: [2.15, 1.45, -0.4],
    scatteredRot: [-0.35, 0.55, -1.35],
  },
  {
    id: 'fall-left',
    color: '#E25454',
    width: 0.72,
    height: 1.38,
    assembledPos: [-0.74, -0.42, -0.05],
    assembledRot: [-0.24, 0.28, 2.15],
    scatteredPos: [-2.35, -1.6, 0.55],
    scatteredRot: [0.6, -0.4, 2.85],
  },
  {
    id: 'fall-right',
    color: '#E25454',
    width: 0.72,
    height: 1.38,
    assembledPos: [0.74, -0.42, -0.05],
    assembledRot: [-0.24, -0.28, -2.15],
    scatteredPos: [2.35, -1.6, 0.55],
    scatteredRot: [0.6, 0.4, -2.85],
  },
  {
    id: 'fall-center',
    color: '#351016',
    width: 0.76,
    height: 1.45,
    assembledPos: [0, -0.68, 0.14],
    assembledRot: [-0.32, 0, Math.PI],
    scatteredPos: [0, -2.35, 0.75],
    scatteredRot: [0.55, 0.2, Math.PI + 0.35],
  },
] as const

function IrisScene({ progressRef }: { progressRef: React.MutableRefObject<number> }) {
  const groupRef = useRef<THREE.Group>(null)
  const petalRefs = useRef<(THREE.Mesh | null)[]>([])
  const crestRef = useRef<THREE.Mesh>(null)
  const stemRef = useRef<THREE.Mesh>(null)

  const geometries = useMemo(
    () => PETAL_SPECS.map((spec) => createIrisPetalGeometry(spec.width, spec.height)),
    [],
  )

  useEffect(() => {
    return () => {
      geometries.forEach((geo) => geo.dispose())
    }
  }, [geometries])

  useFrame((state) => {
    const p = THREE.MathUtils.clamp(progressRef.current, 0, 1)
    const smoothP = p * p * (3 - 2 * p)

    if (groupRef.current) {
      groupRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.45) * 0.14
      groupRef.current.rotation.x = Math.cos(state.clock.elapsedTime * 0.32) * 0.06
    }

    PETAL_SPECS.forEach((spec, idx) => {
      const mesh = petalRefs.current[idx]
      if (!mesh) return
      mesh.position.x = THREE.MathUtils.lerp(spec.scatteredPos[0], spec.assembledPos[0], smoothP)
      mesh.position.y = THREE.MathUtils.lerp(spec.scatteredPos[1], spec.assembledPos[1], smoothP)
      mesh.position.z = THREE.MathUtils.lerp(spec.scatteredPos[2], spec.assembledPos[2], smoothP)
      mesh.rotation.x = THREE.MathUtils.lerp(spec.scatteredRot[0], spec.assembledRot[0], smoothP)
      mesh.rotation.y = THREE.MathUtils.lerp(spec.scatteredRot[1], spec.assembledRot[1], smoothP)
      mesh.rotation.z = THREE.MathUtils.lerp(spec.scatteredRot[2], spec.assembledRot[2], smoothP)
      mesh.scale.setScalar(THREE.MathUtils.lerp(0.84, 1, smoothP))
    })

    if (crestRef.current) {
      const crestScale = THREE.MathUtils.clamp((smoothP - 0.35) / 0.65, 0.05, 1)
      crestRef.current.scale.setScalar(crestScale)
    }

    if (stemRef.current) {
      stemRef.current.scale.y = THREE.MathUtils.lerp(0.15, 1, smoothP)
    }
  })

  return (
    <group ref={groupRef} position={[0, 0.05, 0]}>
      {PETAL_SPECS.map((spec, idx) => (
        <mesh
          key={spec.id}
          ref={(el) => {
            petalRefs.current[idx] = el
          }}
          geometry={geometries[idx]}
          position={spec.scatteredPos}
          rotation={spec.scatteredRot}
        >
          <meshStandardMaterial color={spec.color} roughness={0.34} metalness={0.08} />
        </mesh>
      ))}

      {/* Central Accent Coral Crest */}
      <mesh ref={crestRef} position={[0, -0.02, 0.22]}>
        <sphereGeometry args={[0.17, 24, 24]} />
        <meshStandardMaterial color="#FF806A" roughness={0.22} metalness={0.12} />
      </mesh>

      {/* Delicate Vertical Stem */}
      <mesh ref={stemRef} position={[0, -1.2, -0.08]}>
        <cylinderGeometry args={[0.032, 0.042, 1.35, 16]} />
        <meshStandardMaterial color="#A52E36" roughness={0.4} />
      </mesh>
    </group>
  )
}

function StaticIrisFallback() {
  return (
    <svg
      viewBox="0 0 360 380"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="h-[320px] w-full max-w-[360px] sm:h-[380px]"
      role="img"
      aria-label="JANASATHI AI Iris Emblem"
    >
      <path d="M180 42C152 94 148 142 180 184C212 142 208 94 180 42Z" fill="#351016" />
      <path d="M98 106C98 148 124 180 168 188C154 146 132 118 98 106Z" fill="#A52E36" />
      <path d="M262 106C262 148 236 180 192 188C206 146 228 118 262 106Z" fill="#A52E36" />
      <path d="M174 188C136 196 104 226 96 270C132 272 158 242 174 196Z" fill="#E25454" />
      <path d="M186 188C224 196 256 226 264 270C228 272 202 242 186 196Z" fill="#E25454" />
      <path d="M180 192C160 226 158 268 180 302C202 268 200 226 180 192Z" fill="#351016" />
      <path d="M180 202V334" stroke="#A52E36" strokeWidth="6" strokeLinecap="round" />
      <circle cx="180" cy="184" r="11" fill="#FF806A" />
    </svg>
  )
}

/**
 * Genuine 3D React Three Fiber Iris Flower assembly controlled smoothly by GSAP ScrollTrigger.
 * Individual 3D petals start suspended apart and converge into the JANASATHI brand silhouette on scroll.
 */
export function IrisFlowerAssembly({ triggerRef }: IrisFlowerAssemblyProps) {
  const { prefersReducedMotion } = useMotionPreference()
  const progressRef = useRef(0)

  useEffect(() => {
    const trigger = triggerRef.current
    if (!trigger || prefersReducedMotion) return

    const driver = { p: 0 }
    const ctx = gsap.context(() => {
      gsap.to(driver, {
        p: 1,
        ease: 'none',
        scrollTrigger: {
          trigger,
          start: 'top 80%',
          end: 'center 42%',
          scrub: 0.7,
        },
        onUpdate: () => {
          progressRef.current = driver.p
        },
      })
    }, trigger)

    return () => ctx.revert()
  }, [triggerRef, prefersReducedMotion])

  if (prefersReducedMotion) {
    return (
      <div className="flex w-full max-w-[440px] items-center justify-center py-6">
        <StaticIrisFallback />
      </div>
    )
  }

  return (
    <div
      className="relative flex h-[360px] w-full max-w-[460px] items-center justify-center sm:h-[440px]"
      aria-label="3D Iris petals assembling on scroll"
    >
      <Suspense
        fallback={
          <div className="flex h-full w-full items-center justify-center">
            <StaticIrisFallback />
          </div>
        }
      >
        <Canvas camera={{ position: [0, 0, 5.2], fov: 42 }} dpr={[1, 1.5]}>
          <ambientLight intensity={1.05} color="#FFE5DE" />
          <directionalLight position={[4, 5, 5]} intensity={1.45} color="#FFE5DE" />
          <directionalLight position={[-4, -2, 3]} intensity={0.75} color="#FF806A" />
          <IrisScene progressRef={progressRef} />
        </Canvas>
      </Suspense>
    </div>
  )
}
