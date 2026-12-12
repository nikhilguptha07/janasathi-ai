import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useMotionPreference } from '../../context/contextStore'

interface SphereSceneProps {
  cursorTarget: { x: number; y: number }
  scrollTilt: number
  reducedMotion: boolean
}

const VERTEX_SHADER = `
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;

  void main() {
    vUv = uv;
    vNormal = normalize(normalMatrix * normal);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    vViewPosition = -mvPosition.xyz;
    gl_Position = projectionMatrix * mvPosition;
  }
`

const FRAGMENT_SHADER = `
  uniform float uTime;
  varying vec3 vNormal;
  varying vec3 vViewPosition;
  varying vec2 vUv;

  void main() {
    vec3 normal = normalize(vNormal);
    vec3 viewDir = normalize(vViewPosition);
    float fresnel = pow(1.0 - max(dot(normal, viewDir), 0.0), 2.35);

    // Strictly derived from #0B1528 (Royal Midnight Navy), #047857 (Rich Emerald), #F8FAFC (Porcelain White)
    vec3 deepNavy = vec3(0.043, 0.082, 0.157);
    vec3 slateNavy = vec3(0.086, 0.149, 0.255);
    vec3 emerald = vec3(0.016, 0.471, 0.341);
    vec3 porcelain = vec3(0.973, 0.980, 0.988);

    float latitudeWave = 0.5 + 0.5 * sin(vUv.y * 12.0 - uTime * 1.15);
    float merdianWave = 0.5 + 0.5 * cos(vUv.x * 10.0 + uTime * 0.7);
    float pulse = latitudeWave * merdianWave;

    vec3 baseColor = mix(deepNavy, slateNavy, vUv.y * 0.65);
    baseColor = mix(baseColor, emerald, pulse * 0.48);
    vec3 glow = mix(emerald, porcelain, smoothstep(0.55, 1.0, fresnel));
    vec3 finalColor = mix(baseColor, glow, clamp(fresnel * 1.08, 0.0, 1.0));

    gl_FragColor = vec4(finalColor, 0.97);
  }
`

function IntelligenceCoreMesh({ cursorTarget, scrollTilt, reducedMotion }: SphereSceneProps) {
  const groupRef = useRef<THREE.Group>(null)
  const coreMeshRef = useRef<THREE.Mesh>(null)
  const emeraldRingRef = useRef<THREE.Mesh>(null)
  const porcelainRingRef = useRef<THREE.Mesh>(null)
  const pointsRef = useRef<THREE.Points>(null)

  const shaderMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 } },
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
      }),
    [],
  )

  const particlePositions = useMemo(() => {
    const count = 200
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / count)
      const theta = Math.PI * (1 + Math.sqrt(5)) * i
      const r = 1.48 + (i % 4) * 0.09
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      arr[i * 3 + 2] = r * Math.cos(phi)
    }
    return arr
  }, [])

  useEffect(() => {
    return () => shaderMaterial.dispose()
  }, [shaderMaterial])

  useFrame(({ clock }) => {
    if (reducedMotion) return
    const t = clock.getElapsedTime()
    shaderMaterial.uniforms.uTime.value = t

    if (groupRef.current) {
      groupRef.current.rotation.y += (cursorTarget.x * 0.42 + t * 0.16 - groupRef.current.rotation.y) * 0.05
      groupRef.current.rotation.x += (-cursorTarget.y * 0.25 + scrollTilt - groupRef.current.rotation.x) * 0.05
    }
    if (emeraldRingRef.current) emeraldRingRef.current.rotation.z = t * 0.22
    if (porcelainRingRef.current) porcelainRingRef.current.rotation.y = -t * 0.16
    if (pointsRef.current) pointsRef.current.rotation.y = -t * 0.1
  })

  return (
    <group ref={groupRef}>
      <mesh ref={coreMeshRef} material={shaderMaterial}>
        <icosahedronGeometry args={[1.28, 32]} />
      </mesh>

      {/* Architectural emerald orbital ring */}
      <mesh ref={emeraldRingRef} rotation={[Math.PI / 2.6, 0.25, 0]}>
        <torusGeometry args={[1.76, 0.014, 16, 100]} />
        <meshBasicMaterial color="#047857" transparent opacity={0.9} />
      </mesh>

      {/* Restrained porcelain orbital ring */}
      <mesh ref={porcelainRingRef} rotation={[-Math.PI / 3.1, -0.35, 0]}>
        <torusGeometry args={[2.02, 0.009, 12, 96]} />
        <meshBasicMaterial color="#F8FAFC" transparent opacity={0.35} />
      </mesh>

      {/* Illuminated civic knowledge nodes */}
      <points ref={pointsRef}>
        <bufferGeometry>
          <bufferAttribute attach="attributes-position" args={[particlePositions, 3]} />
        </bufferGeometry>
        <pointsMaterial
          color="#047857"
          size={0.048}
          sizeAttenuation
          transparent
          opacity={0.9}
        />
      </points>
    </group>
  )
}

export function IntelligenceSphere({ scrollTilt }: { scrollTilt: number }) {
  const { prefersReducedMotion } = useMotionPreference()
  const containerRef = useRef<HTMLDivElement | null>(null)
  const [cursorTarget, setCursorTarget] = useState({ x: 0, y: 0 })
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
    const el = containerRef.current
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

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !containerRef.current) return
    const rect = containerRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * 2
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * 2
    setCursorTarget({ x, y })
  }

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setCursorTarget({ x: 0, y: 0 })}
      className="relative h-[340px] w-full overflow-hidden rounded-2xl bg-[#0B1528] sm:h-[420px] lg:h-[460px]"
      aria-label="Interactive 3D AI intelligence core"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at center, rgba(4, 120, 87, 0.2) 0%, rgba(11, 21, 40, 0) 68%)',
        }}
      />

      {webglReady ? (
        <Canvas
          camera={{ position: [0, 0, 5.1], fov: 42 }}
          dpr={[1, 1.5]}
          frameloop={inView && !prefersReducedMotion ? 'always' : 'demand'}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <ambientLight intensity={0.45} color="#F8FAFC" />
          <pointLight position={[3, 3, 3]} intensity={1.1} color="#047857" />
          <IntelligenceCoreMesh
            cursorTarget={cursorTarget}
            scrollTilt={scrollTilt}
            reducedMotion={prefersReducedMotion}
          />
        </Canvas>
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <div className="relative flex h-56 w-56 items-center justify-center rounded-full border border-[#047857]/60 bg-[#0B1528]">
            <div className="h-36 w-36 rounded-full border border-[#F8FAFC]/30 bg-[#047857]/25" />
          </div>
        </div>
      )}

      {/* Subtle architectural coordinate label */}
      <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex items-center justify-between text-xs text-[#F8FAFC]/70">
        <span className="inline-flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-[#047857]" aria-hidden="true" />
          <span>Verified Knowledge Sphere</span>
        </span>
        <span className="font-mono text-xs text-[#F8FAFC]/60">Interactive 3D</span>
      </div>
    </div>
  )
}
