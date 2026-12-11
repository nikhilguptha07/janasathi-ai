import { Component, useMemo, useRef, useState, type ReactNode } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useMotionPreference } from '../../context/contextStore'

interface WebGLErrorBoundaryState {
  hasError: boolean
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  WebGLErrorBoundaryState
> {
  state: WebGLErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): WebGLErrorBoundaryState {
    return { hasError: true }
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback
    }
    return this.props.children
  }
}

function SphereCoreScene({ reducedMotion }: { reducedMotion: boolean }) {
  const rootGroupRef = useRef<THREE.Group>(null)
  const ring1Ref = useRef<THREE.Mesh>(null)
  const ring2Ref = useRef<THREE.Mesh>(null)
  const ring3Ref = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.Points>(null)

  const particlePositions = useMemo(() => {
    const count = 240
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const radius = 0.65 + (i % 7) * 0.085
      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = radius * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = radius * Math.cos(phi)
    }
    return positions
  }, [])

  useFrame((state, delta) => {
    if (reducedMotion) return
    const group = rootGroupRef.current
    if (!group) return

    const clampedDelta = Math.min(delta, 0.05)

    // Smooth autonomous rotation + subtle cursor tilt
    group.rotation.y += clampedDelta * 0.24
    const targetX = state.pointer.y * 0.28
    const targetZ = -state.pointer.x * 0.22
    group.rotation.x = THREE.MathUtils.lerp(group.rotation.x, targetX, 0.06)
    group.rotation.z = THREE.MathUtils.lerp(group.rotation.z, targetZ, 0.06)

    if (ring1Ref.current) {
      ring1Ref.current.rotation.z += clampedDelta * 0.35
    }
    if (ring2Ref.current) {
      ring2Ref.current.rotation.x -= clampedDelta * 0.28
    }
    if (ring3Ref.current) {
      ring3Ref.current.rotation.y += clampedDelta * 0.22
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= clampedDelta * 0.16
      particlesRef.current.rotation.x += clampedDelta * 0.08
    }
  })

  return (
    <group ref={rootGroupRef}>
      {/* Sculptural inner core */}
      <mesh>
        <icosahedronGeometry args={[1.05, 2]} />
        <meshStandardMaterial
          color="#351016"
          emissive="#A52E36"
          emissiveIntensity={0.42}
          roughness={0.35}
          metalness={0.45}
        />
      </mesh>

      {/* Outer crisp geodesic wireframe lattice */}
      <mesh>
        <icosahedronGeometry args={[1.22, 2]} />
        <meshBasicMaterial
          color="#FF806A"
          wireframe
          transparent
          opacity={0.42}
        />
      </mesh>

      {/* Restrained orbital rings */}
      <mesh ref={ring1Ref} rotation={[Math.PI / 3, 0.2, 0]}>
        <torusGeometry args={[1.62, 0.012, 12, 96]} />
        <meshBasicMaterial color="#FFB29D" transparent opacity={0.68} />
      </mesh>

      <mesh ref={ring2Ref} rotation={[-Math.PI / 4, 0.7, 0.3]}>
        <torusGeometry args={[1.84, 0.01, 12, 96]} />
        <meshBasicMaterial color="#E25454" transparent opacity={0.5} />
      </mesh>

      <mesh ref={ring3Ref} rotation={[0.45, -0.5, Math.PI / 2]}>
        <torusGeometry args={[1.44, 0.009, 12, 84]} />
        <meshBasicMaterial color="#FFE5DE" transparent opacity={0.35} />
      </mesh>

      {/* Flowing internal particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            args={[particlePositions, 3]}
          />
        </bufferGeometry>
        <pointsMaterial
          color="#FFE5DE"
          size={0.036}
          sizeAttenuation
          transparent
          opacity={0.85}
        />
      </points>
    </group>
  )
}

function StaticSphereFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative flex h-64 w-64 items-center justify-center rounded-full border border-[#FFB29D]/35 bg-[#351016]">
        <div className="absolute inset-5 rounded-full border border-[#FF806A]/45" />
        <div className="absolute inset-12 rounded-full border border-[#E25454]/50" />
        <div className="h-24 w-24 rounded-full border border-[#FFE5DE]/40 bg-[#A52E36]/45" />
      </div>
    </div>
  )
}

export function IntelligenceSphere() {
  const { prefersReducedMotion } = useMotionPreference()
  const [webglReady, setWebglReady] = useState<boolean>(() => {
    if (typeof document === 'undefined') return false
    try {
      const canvas = document.createElement('canvas')
      return Boolean(
        canvas.getContext('webgl2') || canvas.getContext('webgl'),
      )
    } catch {
      return false
    }
  })

  if (!webglReady) {
    return <StaticSphereFallback />
  }

  return (
    <WebGLErrorBoundary fallback={<StaticSphereFallback />}>
      <div className="h-full w-full">
        <Canvas
          dpr={[1, 1.75]}
          camera={{ position: [0, 0, 4.7], fov: 42 }}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          onCreated={({ gl }) => {
            if (!gl) setWebglReady(false)
          }}
        >
          <ambientLight intensity={0.7} color="#FFE5DE" />
          <pointLight position={[4, 4, 4]} intensity={2.1} color="#FF806A" />
          <pointLight position={[-4, -3, 2]} intensity={1.4} color="#A52E36" />
          <SphereCoreScene reducedMotion={prefersReducedMotion} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
