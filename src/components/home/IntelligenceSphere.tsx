import { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useMotionPreference } from '../../context/contextStore'

interface PointerOffset {
  x: number
  y: number
}

const VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;

  void main() {
    vLocalPos = position;
    float pulse = sin(position.y * 4.5 + uTime * 1.4) * 0.025 + cos(position.x * 3.8 - uTime * 1.1) * 0.018;
    vec3 displaced = position + normal * pulse;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    vNormal = normalize(normalMatrix * normal);
    vViewPos = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const FRAGMENT_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  uniform float uTime;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPos);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.35);

    float bands = 0.5 + 0.5 * sin(vLocalPos.y * 12.0 - uTime * 1.6);
    vec3 deepBurgundy = vec3(0.208, 0.063, 0.086);
    vec3 royalCrimson = vec3(0.647, 0.180, 0.212);
    vec3 softPeach = vec3(1.0, 0.698, 0.616);
    vec3 accentCoral = vec3(1.0, 0.502, 0.416);

    vec3 base = mix(deepBurgundy, royalCrimson, bands * 0.45);
    vec3 color = mix(base, softPeach, fresnel * 0.55);
    color += accentCoral * pow(fresnel, 3.1) * 0.72;

    gl_FragColor = vec4(color, 1.0);
  }
`

function IntelligenceCoreMesh({ pointer }: { pointer: React.MutableRefObject<PointerOffset> }) {
  const rootRef = useRef<THREE.Group>(null)
  const shaderMatRef = useRef<THREE.ShaderMaterial>(null)
  const ringARef = useRef<THREE.Mesh>(null)
  const ringBRef = useRef<THREE.Mesh>(null)
  const ringCRef = useRef<THREE.Mesh>(null)
  const particlesRef = useRef<THREE.Points>(null)

  const shaderArgs = useMemo(
    () => ({
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      uniforms: { uTime: { value: 0 } },
    }),
    [],
  )

  const { particlePositions, geodesicGeometry } = useMemo(() => {
    const count = 260
    const positions = new Float32Array(count * 3)
    for (let i = 0; i < count; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const r = 1.48 + ((i * 7) % 11) * 0.045
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      positions[i * 3 + 2] = r * Math.cos(phi)
    }
    return {
      particlePositions: positions,
      geodesicGeometry: new THREE.IcosahedronGeometry(1.18, 2),
    }
  }, [])

  useEffect(() => {
    return () => {
      geodesicGeometry.dispose()
    }
  }, [geodesicGeometry])

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05)
    if (shaderMatRef.current) {
      shaderMatRef.current.uniforms.uTime.value = state.clock.elapsedTime
    }

    if (rootRef.current) {
      const targetRotY = pointer.current.x * 0.55 + state.clock.elapsedTime * 0.14
      const targetRotX = pointer.current.y * 0.35
      rootRef.current.rotation.y = THREE.MathUtils.lerp(rootRef.current.rotation.y, targetRotY, 0.06)
      rootRef.current.rotation.x = THREE.MathUtils.lerp(rootRef.current.rotation.x, targetRotX, 0.06)
    }
    if (ringARef.current) {
      ringARef.current.rotation.z += dt * 0.28
    }
    if (ringBRef.current) {
      ringBRef.current.rotation.x -= dt * 0.22
    }
    if (ringCRef.current) {
      ringCRef.current.rotation.y += dt * 0.18
    }
    if (particlesRef.current) {
      particlesRef.current.rotation.y -= dt * 0.11
      particlesRef.current.rotation.x += dt * 0.05
    }
  })

  return (
    <group ref={rootRef}>
      {/* Procedural Fresnel & wave-pulse AI core */}
      <mesh>
        <sphereGeometry args={[1.05, 48, 48]} />
        <shaderMaterial ref={shaderMatRef} args={[shaderArgs]} />
      </mesh>

      {/* Outer crisp geodesic structural lattice */}
      <mesh geometry={geodesicGeometry}>
        <meshBasicMaterial color="#FFB29D" wireframe transparent opacity={0.18} />
      </mesh>

      {/* Three precision orbital gimbal tracks with orbital nodes */}
      <group ref={ringARef} rotation={[Math.PI / 3.1, 0.25, 0]}>
        <mesh>
          <torusGeometry args={[1.66, 0.011, 12, 110]} />
          <meshBasicMaterial color="#FFB29D" transparent opacity={0.48} />
        </mesh>
        <mesh position={[1.66, 0, 0]}>
          <sphereGeometry args={[0.045, 16, 16]} />
          <meshBasicMaterial color="#FF806A" />
        </mesh>
      </group>

      <group ref={ringBRef} rotation={[-Math.PI / 2.8, Math.PI / 4, 0.15]}>
        <mesh>
          <torusGeometry args={[1.92, 0.01, 12, 110]} />
          <meshBasicMaterial color="#FF806A" transparent opacity={0.45} />
        </mesh>
        <mesh position={[-1.92, 0, 0]}>
          <sphereGeometry args={[0.04, 16, 16]} />
          <meshBasicMaterial color="#FFE5DE" />
        </mesh>
      </group>

      <group ref={ringCRef} rotation={[0.4, -Math.PI / 3, Math.PI / 6]}>
        <mesh>
          <torusGeometry args={[2.16, 0.008, 10, 120]} />
          <meshBasicMaterial color="#A52E36" transparent opacity={0.62} />
        </mesh>
      </group>

      {/* Ambient civic intelligence halo particles */}
      <points ref={particlesRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial color="#FFE5DE" size={0.036} sizeAttenuation transparent opacity={0.78} />
      </points>
    </group>
  )
}

function StaticSphereFallback() {
  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div className="relative flex h-56 w-56 items-center justify-center rounded-full border border-[#A52E36] bg-[#351016] sm:h-64 sm:w-64">
        <div className="absolute inset-4 rounded-full border border-[#FFB29D]/45" />
        <div className="absolute inset-10 rounded-full border border-[#FF806A]/65" />
        <div className="h-24 w-24 rounded-full bg-[#A52E36]/45 ring-1 ring-[#FF806A]" />
      </div>
    </div>
  )
}

export function IntelligenceSphere() {
  const { prefersReducedMotion } = useMotionPreference()
  const pointer = useRef<PointerOffset>({ x: 0, y: 0 })

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    pointer.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1
    pointer.current.y = -(((e.clientY - rect.top) / rect.height) * 2 - 1)
  }

  const handlePointerLeave = () => {
    pointer.current.x = 0
    pointer.current.y = 0
  }

  if (prefersReducedMotion) {
    return <StaticSphereFallback />
  }

  return (
    <div
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="h-full w-full cursor-grab active:cursor-grabbing"
      aria-label="Interactive 3D AI Intelligence Sphere"
    >
      <Canvas camera={{ position: [0, 0, 5.4], fov: 44 }} dpr={[1, 1.5]}>
        <ambientLight intensity={0.65} color="#FFE5DE" />
        <pointLight position={[4, 4, 5]} intensity={1.7} color="#FF806A" />
        <pointLight position={[-4, -3, 3]} intensity={1.2} color="#A52E36" />
        <IntelligenceCoreMesh pointer={pointer} />
      </Canvas>
    </div>
  )
}
