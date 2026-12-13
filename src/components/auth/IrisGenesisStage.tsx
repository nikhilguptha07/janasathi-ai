import { useImperativeHandle, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import * as THREE from 'three'
import gsap from 'gsap'
import {
  IRIS_SVG_PATHS,
  IRIS_WORLD_SCALE,
  createIrisSculptureGeometries,
} from './irisLogoGeometry'

export interface IrisGenesisPanelTargets {
  sectionRef: RefObject<HTMLElement | null>
  shellRef: RefObject<HTMLDivElement | null>
  brandRef: RefObject<HTMLDivElement | null>
  ghostLayerRef: RefObject<HTMLDivElement | null>
  leftCaptionRef: RefObject<HTMLDivElement | null>
}

export interface IrisGenesisStageHandle {
  skipToSettled: () => void
}

interface IrisGenesisStageProps {
  ref?: React.Ref<IrisGenesisStageHandle>
  skipImmediately: boolean
  isMobile: boolean
  prefersReducedMotion: boolean
  panelTargets: IrisGenesisPanelTargets
  onSettledChange: (settled: boolean) => void
}

const RIBBON_VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const RIBBON_FRAGMENT_SHADER = `
  uniform float uDraw;
  uniform float uOpacity;
  uniform float uPhase;
  uniform vec3 uColorEmerald;
  uniform vec3 uColorPorcelain;
  varying vec2 vUv;

  void main() {
    // Laminar volumetric fan sweeping smoothly from logo core (x=0) into panel silhouette (x=1)
    float head = smoothstep(uDraw + 0.08, uDraw - 0.18, vUv.x);
    float tailMask = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.36, vUv.x);
    float leadPulse = exp(-pow((vUv.x - uDraw) * 6.5, 2.0)) * step(vUv.x, uDraw + 0.06);
    float distFromCenter = abs(vUv.y - 0.5) * 2.0;
    float volumetricBand = exp(-distFromCenter * distFromCenter * 3.4) * smoothstep(1.0, 0.12, distFromCenter);
    float shimmer = 0.84 + 0.16 * sin(vUv.x * 10.0 - uPhase * 5.2);

    vec3 col = mix(uColorEmerald, uColorPorcelain, leadPulse * 0.42 + pow(1.0 - distFromCenter, 3.0) * 0.24);
    float alpha = (head * shimmer + leadPulse * 0.45) * tailMask * volumetricBand * uOpacity;
    if (alpha <= 0.004) discard;
    gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.72));
  }
`

const PARTICLE_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (220.0 / max(-mvPos.z, 1.0));
    gl_Position = projectionMatrix * mvPos;
  }
`

const PARTICLE_FRAGMENT_SHADER = `
  uniform float uGlobalAlpha;
  uniform vec3 uColorEmerald;
  uniform vec3 uColorPorcelain;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float radial = smoothstep(0.5, 0.06, dist);
    vec3 col = mix(uColorEmerald, uColorPorcelain, radial * 0.55);
    float alpha = radial * vAlpha * uGlobalAlpha;
    if (alpha <= 0.005) discard;
    gl_FragColor = vec4(col, alpha);
  }
`

function buildOpticalFanRibbon(
  curve: THREE.CatmullRomCurve3,
  startHalfWidth: number,
  endHalfWidth: number,
  verticalSpread: boolean,
  segments = 44,
): THREE.BufferGeometry {
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let i = 0; i <= segments; i++) {
    const t = i / segments
    const pt = curve.getPointAt(t)
    const halfW = THREE.MathUtils.lerp(startHalfWidth, endHalfWidth, Math.pow(t, 0.85))
    if (verticalSpread) {
      positions.push(pt.x, pt.y - halfW, pt.z, pt.x, pt.y + halfW, pt.z)
    } else {
      positions.push(pt.x - halfW, pt.y, pt.z, pt.x + halfW, pt.y, pt.z)
    }
    uvs.push(t, 0, t, 1)
    if (i < segments) {
      const base = i * 2
      indices.push(base, base + 1, base + 2, base + 2, base + 1, base + 3)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function buildStudioEnvironment(): THREE.DataTexture {
  // Lightweight in-memory 16x8 equirectangular studio reflection map using strict #0B1528, #047857, #F8FAFC
  const w = 16
  const h = 8
  const data = new Uint8Array(w * h * 4)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4
      const v = y / (h - 1)
      const u = x / (w - 1)
      let r = 11
      let g = 21
      let b = 40
      if (v > 0.72) {
        // Overhead porcelain softbox strip
        r = 248
        g = 250
        b = 252
      } else if (u < 0.34 && v > 0.25) {
        // Left emerald rim studio highlight
        r = 15
        g = 157
        b = 117
      } else if (u > 0.72 && v > 0.35) {
        // Right subtle porcelain edge fill
        r = 210
        g = 224
        b = 236
      }
      data[idx] = r
      data[idx + 1] = g
      data[idx + 2] = b
      data[idx + 3] = 255
    }
  }
  const tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat)
  tex.mapping = THREE.EquirectangularReflectionMapping
  tex.colorSpace = THREE.SRGBColorSpace
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearFilter
  tex.needsUpdate = true
  return tex
}

function getStepNodes(targets: IrisGenesisPanelTargets) {
  const shell = targets.shellRef.current
  const q = (step: string) =>
    shell ? (shell.querySelector(`[data-genesis-step="${step}"]`) as HTMLElement | null) : null
  return {
    shell,
    brand: targets.brandRef.current,
    heading: q('heading'),
    fields: q('fields'),
    password: q('password'),
    cta: q('cta'),
    footer: q('footer'),
    ghost: targets.ghostLayerRef.current,
    leftCaption: targets.leftCaptionRef.current,
  }
}

function revealPanelImmediately(targets: IrisGenesisPanelTargets) {
  const n = getStepNodes(targets)
  const allNodes = [n.shell, n.brand, n.heading, n.fields, n.password, n.cta, n.footer, n.leftCaption].filter(
    Boolean,
  )

  for (const el of allNodes) {
    if (!el) continue
    gsap.killTweensOf(el)
    gsap.set(el, { clearProps: 'transform,clipPath', opacity: 1 })
  }
  if (n.shell) {
    n.shell.style.pointerEvents = 'auto'
  }
  if (n.ghost) {
    gsap.killTweensOf(n.ghost)
    gsap.set(n.ghost, { opacity: 0 })
  }
}

/**
 * Full-bleed WebGL + GSAP controller for the 3-second JANASATHI AI Iris Genesis sequence.
 * Extrudes the exact six paths from `IrisLogo.tsx`, projects curve-bound emerald optical energy
 * across the Midnight Navy canvas, and settles GPU rendering cleanly once interactive.
 */
export function IrisGenesisStage({
  ref,
  skipImmediately,
  isMobile,
  prefersReducedMotion,
  panelTargets,
  onSettledChange,
}: IrisGenesisStageProps) {
  const hostRef = useRef<HTMLDivElement | null>(null)
  const timelineRef = useRef<gsap.core.Timeline | null>(null)
  const settledCallbackRef = useRef(onSettledChange)
  const [webglUnavailable, setWebglUnavailable] = useState(false)

  useLayoutEffect(() => {
    settledCallbackRef.current = onSettledChange
  }, [onSettledChange])

  useImperativeHandle(ref, () => ({
    skipToSettled: () => {
      if (timelineRef.current) {
        timelineRef.current.progress(1)
      }
      revealPanelImmediately(panelTargets)
      settledCallbackRef.current(true)
    },
  }))

  useLayoutEffect(() => {
    const container = hostRef.current
    if (!container) return

    const immediateMode = skipImmediately || prefersReducedMotion
    const targets = panelTargets
    const stepNodes = getStepNodes(targets)

    if (immediateMode) {
      revealPanelImmediately(targets)
      settledCallbackRef.current(true)
    } else {
      settledCallbackRef.current(false)
      if (stepNodes.shell) {
        stepNodes.shell.style.pointerEvents = 'none'
      }
      gsap.set(
        [
          stepNodes.shell,
          stepNodes.brand,
          stepNodes.heading,
          stepNodes.fields,
          stepNodes.password,
          stepNodes.cta,
          stepNodes.footer,
          stepNodes.leftCaption,
        ].filter(Boolean),
        { opacity: 0 },
      )
      if (stepNodes.shell) {
        gsap.set(stepNodes.shell, {
          clipPath: isMobile ? 'inset(0% 0% 100% 0% round 24px)' : 'inset(0% 100% 0% 0% round 24px)',
          scale: 0.96,
          x: isMobile ? 0 : -24,
          y: isMobile ? -18 : 0,
        })
      }
      if (stepNodes.ghost) {
        gsap.set(stepNodes.ghost, {
          opacity: 0,
          scaleX: isMobile ? 1 : 0.25,
          scaleY: isMobile ? 0.25 : 1,
        })
      }
    }

    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      })
    } catch {
      setWebglUnavailable(true)
      revealPanelImmediately(targets)
      settledCallbackRef.current(true)
      return
    }

    const dprCap = isMobile ? 1.25 : 1.75
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap))
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.15
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.domElement.style.width = '100%'
    renderer.domElement.style.height = '100%'
    renderer.domElement.style.display = 'block'
    container.innerHTML = ''
    container.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const envTexture = buildStudioEnvironment()
    scene.environment = envTexture

    const width = Math.max(container.clientWidth, 320)
    const height = Math.max(container.clientHeight, 240)
    renderer.setSize(width, height, false)

    const fov = isMobile ? 42 : 38
    const camZ = 7.4
    const camera = new THREE.PerspectiveCamera(fov, width / height, 0.1, 40)
    camera.position.set(0, 0, camZ)

    const computeHalfExtents = (w: number, h: number) => {
      const halfH = Math.tan(THREE.MathUtils.degToRad(fov) * 0.5) * camZ
      return { halfH, halfW: halfH * (w / h) }
    }
    let extents = computeHalfExtents(width, height)

    // Sculpted lighting strictly within Porcelain White (#F8FAFC) + Rich Emerald (#047857)
    const hemiLight = new THREE.HemisphereLight('#F8FAFC', '#0B1528', immediateMode ? 0.56 : 0.34)
    scene.add(hemiLight)

    const ambientLight = new THREE.AmbientLight('#F8FAFC', immediateMode ? 0.24 : 0.14)
    scene.add(ambientLight)

    const porcelainKeyLight = new THREE.DirectionalLight('#F8FAFC', immediateMode ? 3.2 : 1.0)
    porcelainKeyLight.position.set(3.6, 4.8, 4.4)
    scene.add(porcelainKeyLight)

    const emeraldRimLight = new THREE.DirectionalLight('#0F9D75', immediateMode ? 3.6 : 0.9)
    emeraldRimLight.position.set(-4.4, 0.8, 2.2)
    scene.add(emeraldRimLight)

    const corePointLight = new THREE.PointLight('#047857', immediateMode ? 1.5 : 0.6, 8)
    corePointLight.position.set(0, 0, 0.9)
    scene.add(corePointLight)

    // Shared sculptural materials tuned for curved midrib gradients without blowing out white faces
    const porcelainPrimaryMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#F4F7FB'),
      roughness: 0.16,
      metalness: 0.08,
      envMapIntensity: 1.85,
      emissive: new THREE.Color('#0B1528'),
      emissiveIntensity: 0.0,
    })

    const porcelainWingMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#DCE4EE'),
      roughness: 0.22,
      metalness: 0.08,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.68,
      emissive: new THREE.Color('#0B1528'),
      emissiveIntensity: 0.0,
    })

    const emeraldFallMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#058C66'),
      roughness: 0.12,
      metalness: 0.14,
      transparent: true,
      opacity: 0.94,
      envMapIntensity: 1.95,
      emissive: new THREE.Color('#047857'),
      emissiveIntensity: 0.2,
    })

    const stemMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color('#DCE4EE'),
      roughness: 0.26,
      metalness: 0.2,
      transparent: true,
      opacity: 0.92,
      envMapIntensity: 1.45,
    })

    const pieceMaterials = {
      'porcelain-primary': porcelainPrimaryMat,
      'porcelain-wing': porcelainWingMat,
      'emerald-fall': emeraldFallMat,
      'porcelain-stem': stemMat,
    }

    // Emblem Group (Sculpted 6 pieces matching IrisLogo.tsx paths + core rings + stem crest)
    const emblemRoot = new THREE.Group()
    scene.add(emblemRoot)

    const pieceSpecs = createIrisSculptureGeometries()
    const pieceMeshes: { mesh: THREE.Mesh; spec: (typeof pieceSpecs)[number] }[] = []

    for (const spec of pieceSpecs) {
      const mesh = new THREE.Mesh(spec.geometry, pieceMaterials[spec.materialKind])
      mesh.position.set(...spec.restPos)
      emblemRoot.add(mesh)
      pieceMeshes.push({ mesh, spec })
    }

    // Core halo ring + central glowing bead matching `(32, 34.5)` in IrisLogo.tsx
    const collarGeo = new THREE.TorusGeometry(3.35 * IRIS_WORLD_SCALE, 1.05 * IRIS_WORLD_SCALE, 16, 40)
    const collarMat = new THREE.MeshStandardMaterial({
      color: '#047857',
      roughness: 0.18,
      metalness: 0.2,
      emissive: '#047857',
      emissiveIntensity: 0.55,
    })
    const collarMesh = new THREE.Mesh(collarGeo, collarMat)
    collarMesh.position.set(0, 0, 0.12)
    emblemRoot.add(collarMesh)

    const coreDotGeo = new THREE.SphereGeometry(2.05 * IRIS_WORLD_SCALE, 24, 24)
    const coreDotMat = new THREE.MeshStandardMaterial({
      color: '#F8FAFC',
      emissive: '#F8FAFC',
      emissiveIntensity: 0.9,
      roughness: 0.15,
    })
    const coreDotMesh = new THREE.Mesh(coreDotGeo, coreDotMat)
    coreDotMesh.position.set(0, 0, 0.15)
    emblemRoot.add(coreDotMesh)

    // Soft optical radial halo behind core (strictly emerald glow in Midnight Navy depth)
    const haloGeo = new THREE.PlaneGeometry(1.4, 1.4)
    const haloUniforms = {
      uIntensity: { value: immediateMode ? 0.38 : 0.18 },
      uColor: { value: new THREE.Color('#047857') },
    }
    const haloMat = new THREE.ShaderMaterial({
      uniforms: haloUniforms,
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: `
        uniform float uIntensity;
        uniform vec3 uColor;
        varying vec2 vUv;
        void main() {
          float d = length(vUv - vec2(0.5)) * 2.0;
          float falloff = exp(-d * d * 4.2) * smoothstep(1.0, 0.15, d);
          gl_FragColor = vec4(uColor, falloff * uIntensity);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const haloMesh = new THREE.Mesh(haloGeo, haloMat)
    haloMesh.position.set(0, 0, -0.1)
    emblemRoot.add(haloMesh)

    // Stage 1: Restraint Identity Pulse Rings at core center
    const pulseRingGeo = new THREE.RingGeometry(0.18, 0.215, 64)
    const pulseMat1 = new THREE.MeshBasicMaterial({
      color: '#047857',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const pulseMat2 = new THREE.MeshBasicMaterial({
      color: '#F8FAFC',
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
    const pulseRing1 = new THREE.Mesh(pulseRingGeo, pulseMat1)
    const pulseRing2 = new THREE.Mesh(pulseRingGeo, pulseMat2)
    pulseRing1.position.set(0, 0, -0.05)
    pulseRing2.position.set(0, 0, -0.05)
    emblemRoot.add(pulseRing1, pulseRing2)

    // Rest target positions for emblem & volumetric optical projection endpoints
    const getEmblemTarget = () => {
      if (isMobile) {
        return {
          x: 0,
          y: 0.08,
          scale: 0.78,
          rotY: 0.18,
          rotX: -0.07,
        }
      }
      return {
        x: -extents.halfW * 0.44,
        y: 0.18,
        scale: 0.94,
        rotY: 0.28,
        rotX: -0.06,
      }
    }

    // Layered non-crossing optical projection fan sheets originating strictly at emblem core
    const ribbonUniforms = {
      uDraw: { value: immediateMode ? 1.0 : 0.0 },
      uOpacity: { value: 0.0 },
      uPhase: { value: 0.0 },
      uColorEmerald: { value: new THREE.Color('#047857') },
      uColorPorcelain: { value: new THREE.Color('#F8FAFC') },
    }
    const ribbonMaterial = new THREE.ShaderMaterial({
      uniforms: ribbonUniforms,
      vertexShader: RIBBON_VERTEX_SHADER,
      fragmentShader: RIBBON_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    })

    const curves: THREE.CatmullRomCurve3[] = []
    const ribbonMeshes: THREE.Mesh[] = []

    const rebuildOpticalRibbons = () => {
      for (const m of ribbonMeshes) {
        scene.remove(m)
        m.geometry.dispose()
      }
      ribbonMeshes.length = 0
      curves.length = 0

      const tgt = getEmblemTarget()
      const sx = tgt.x
      const sy = tgt.y
      const sz = 0.12

      if (isMobile) {
        const yEnd = -extents.halfH * 0.98
        const fanConfigs: readonly [number, number, number][] = [
          [-0.68, 0.04, 0.42],
          [0, 0.08, 0.95],
          [0.68, 0.04, 0.42],
        ]
        for (const [dx, wStart, wEnd] of fanConfigs) {
          const c = new THREE.CatmullRomCurve3([
            new THREE.Vector3(sx, sy - 0.06, sz),
            new THREE.Vector3(sx + dx * 0.35, sy - 0.55, sz + 0.12),
            new THREE.Vector3(sx + dx * 0.78, sy - 1.1, sz + 0.04),
            new THREE.Vector3(sx + dx, yEnd, -0.02),
          ])
          curves.push(c)
          const sheet = buildOpticalFanRibbon(c, wStart, wEnd, false, 40)
          const mesh = new THREE.Mesh(sheet, ribbonMaterial)
          scene.add(mesh)
          ribbonMeshes.push(mesh)
        }
      } else {
        const rightSpan = extents.halfW * 0.56
        const fanConfigs: readonly [number, number, number][] = [
          [0.86, 0.05, 0.48],
          [0.0, 0.09, 1.36],
          [-0.86, 0.05, 0.48],
        ]
        for (const [dy, wStart, wEnd] of fanConfigs) {
          const c = new THREE.CatmullRomCurve3([
            new THREE.Vector3(sx + 0.05, sy, sz),
            new THREE.Vector3(sx + extents.halfW * 0.22, sy + dy * 0.34, sz + 0.22),
            new THREE.Vector3(extents.halfW * 0.02, sy + dy * 0.78, 0.08),
            new THREE.Vector3(rightSpan, sy + dy * 0.98, -0.02),
          ])
          curves.push(c)
          const sheet = buildOpticalFanRibbon(c, wStart, wEnd, true, 48)
          const mesh = new THREE.Mesh(sheet, ribbonMaterial)
          scene.add(mesh)
          ribbonMeshes.push(mesh)
        }
      }
    }

    rebuildOpticalRibbons()

    // Guided laminar luminous micro-particles constrained strictly inside the 3 non-crossing optical channels
    const PARTICLE_COUNT = isMobile ? 24 : 54
    const particlePositions = new Float32Array(PARTICLE_COUNT * 3)
    const particleSizes = new Float32Array(PARTICLE_COUNT)
    const particleAlphas = new Float32Array(PARTICLE_COUNT)
    const particleOffsets = new Float32Array(PARTICLE_COUNT)
    const particleCurveIndices = new Uint8Array(PARTICLE_COUNT)

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particleCurveIndices[i] = i % 3
      particleOffsets[i] = (i / PARTICLE_COUNT) * 0.88
      particleSizes[i] = i % 5 === 0 ? 0.2 : 0.11
      particleAlphas[i] = 0
    }

    const particleGeo = new THREE.BufferGeometry()
    const posAttr = new THREE.BufferAttribute(particlePositions, 3)
    const sizeAttr = new THREE.BufferAttribute(particleSizes, 1)
    const alphaAttr = new THREE.BufferAttribute(particleAlphas, 1)
    particleGeo.setAttribute('position', posAttr)
    particleGeo.setAttribute('aSize', sizeAttr)
    particleGeo.setAttribute('aAlpha', alphaAttr)

    const particleUniforms = {
      uGlobalAlpha: { value: 0.0 },
      uColorEmerald: { value: new THREE.Color('#10B981') },
      uColorPorcelain: { value: new THREE.Color('#F8FAFC') },
    }
    const particleMaterial = new THREE.ShaderMaterial({
      uniforms: particleUniforms,
      vertexShader: PARTICLE_VERTEX_SHADER,
      fragmentShader: PARTICLE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const particlePoints = new THREE.Points(particleGeo, particleMaterial)
    scene.add(particlePoints)

    // Animation state proxies synced deterministically via GSAP (0..3.0s)
    const tgt = getEmblemTarget()
    const animState = {
      zScale: immediateMode ? 1.0 : 0.08,
      explode: 0.0,
      reposition: immediateMode ? 1.0 : 0.0,
      energyFlow: immediateMode ? 1.0 : 0.0,
      pulse1: 0.0,
      pulse2: 0.0,
      stageRotY: 0.0,
      coreGlow: immediateMode ? 0.95 : 0.4,
    }

    const pointerTarget = { x: 0, y: 0 }
    const pointerCurrent = { x: 0, y: 0 }
    let needsRender = true
    let isSettled = immediateMode
    let ambientRemaining = immediateMode ? 0 : 1.8

    const tempVec = new THREE.Vector3()
    const applySceneState = (elapsedSeconds: number) => {
      const currTarget = getEmblemTarget()

      // Emblem position & spatial orientation
      const ex = THREE.MathUtils.lerp(0, currTarget.x, animState.reposition)
      const ey = THREE.MathUtils.lerp(0, currTarget.y, animState.reposition)
      const sc = THREE.MathUtils.lerp(isMobile ? 0.88 : 1.0, currTarget.scale, animState.reposition)

      // Smooth pointer parallax after settling (whisper-subtle, restrained)
      const parallaxStrength = animState.reposition * (isMobile ? 0.03 : 0.12)
      const breathOffset = isSettled && !prefersReducedMotion ? Math.sin(elapsedSeconds * 1.1) * 0.025 : 0

      emblemRoot.position.set(ex, ey + breathOffset, 0)
      emblemRoot.scale.set(sc, sc, THREE.MathUtils.lerp(0.08, sc, animState.zScale))
      emblemRoot.rotation.set(
        THREE.MathUtils.lerp(0, currTarget.rotX, animState.reposition) + pointerCurrent.y * -parallaxStrength,
        THREE.MathUtils.lerp(0, currTarget.rotY, animState.reposition) +
          animState.stageRotY +
          pointerCurrent.x * parallaxStrength,
        0,
      )

      // Update separated 6 logo petals
      const e = animState.explode
      for (const item of pieceMeshes) {
        const { mesh, spec } = item
        mesh.position.set(
          spec.restPos[0] + spec.explodeOffset[0] * e,
          spec.restPos[1] + spec.explodeOffset[1] * e,
          spec.restPos[2] + spec.explodeOffset[2] * e,
        )
        mesh.rotation.set(
          spec.explodeRot[0] * e,
          spec.explodeRot[1] * e,
          spec.explodeRot[2] * e,
        )
      }

      // Core beacon & pulse rings
      coreDotMat.emissiveIntensity = animState.coreGlow
      corePointLight.position.set(ex, ey, 0.9)
      corePointLight.intensity = animState.coreGlow * 1.4

      pulseRing1.scale.setScalar(0.5 + animState.pulse1 * 4.5)
      pulseMat1.opacity = Math.sin(animState.pulse1 * Math.PI) * 0.72

      pulseRing2.scale.setScalar(0.5 + animState.pulse2 * 3.8)
      pulseMat2.opacity = Math.sin(animState.pulse2 * Math.PI) * 0.45

      // Update laminar channel-locked luminous particles
      if (curves.length === 3) {
        for (let i = 0; i < PARTICLE_COUNT; i++) {
          const curve = curves[particleCurveIndices[i]]
          const rawT = animState.energyFlow * 1.32 - particleOffsets[i] * 0.55
          const clampedT = THREE.MathUtils.clamp(rawT, 0, 1)
          const cycleT = isSettled ? (clampedT + elapsedSeconds * 0.08 + particleOffsets[i]) % 1 : clampedT
          curve.getPointAt(cycleT, tempVec)
          particlePositions[i * 3] = tempVec.x
          particlePositions[i * 3 + 1] = tempVec.y
          particlePositions[i * 3 + 2] = tempVec.z + 0.02
          const endFade = Math.sin(cycleT * Math.PI)
          particleAlphas[i] = animState.energyFlow > 0.02 ? endFade : 0
        }
        posAttr.needsUpdate = true
        alphaAttr.needsUpdate = true
      }

      ribbonUniforms.uPhase.value = elapsedSeconds * 0.45
    }

    // Master 3.00-second GSAP Genesis Sequence (starts paused until initial WebGL frame finishes compiling)
    let tl: gsap.core.Timeline | null = null
    if (!immediateMode) {
      tl = gsap.timeline({
        paused: true,
        onUpdate: () => {
          needsRender = true
          if (targets.sectionRef.current && tl) {
            targets.sectionRef.current.setAttribute('data-genesis-time', tl.time().toFixed(2))
          }
        },
        onComplete: () => {
          isSettled = true
          ambientRemaining = 1.6
          const latest = getStepNodes(targets)
          if (latest.shell) {
            gsap.set(latest.shell, { clearProps: 'transform,clipPath' })
            latest.shell.style.pointerEvents = 'auto'
          }
          if (latest.ghost) {
            gsap.set(latest.ghost, { opacity: 0 })
          }
          settledCallbackRef.current(true)
          needsRender = true
        },
      })
      timelineRef.current = tl

      // Stage 1: Identity Awakening (0.00s -> 0.50s)
      tl.to(animState, { pulse1: 1, duration: 0.48, ease: 'power2.out' }, 0.02)
      tl.to(animState, { pulse2: 1, duration: 0.44, ease: 'power2.out' }, 0.1)
      tl.to(animState, { coreGlow: 1.35, duration: 0.42, ease: 'power2.out' }, 0.05)
      tl.to(haloUniforms.uIntensity, { value: 0.62, duration: 0.42, ease: 'power2.out' }, 0.05)

      // Stage 2: Dimensional Transformation (0.50s -> 1.24s)
      tl.to(animState, { zScale: 1.0, duration: 0.28, ease: 'power2.out' }, 0.52)
      tl.to(porcelainKeyLight, { intensity: 3.2, duration: 0.4, ease: 'power2.out' }, 0.52)
      tl.to(emeraldRimLight, { intensity: 3.6, duration: 0.4, ease: 'power2.out' }, 0.52)
      tl.to(hemiLight, { intensity: 0.56, duration: 0.4, ease: 'power2.out' }, 0.52)
      tl.to(ambientLight, { intensity: 0.24, duration: 0.4, ease: 'power2.out' }, 0.52)
      tl.to(animState, { explode: 1.0, stageRotY: -0.34, duration: 0.42, ease: 'power2.out' }, 0.52)
      tl.to(animState, { explode: 0.0, stageRotY: 0.0, duration: 0.28, ease: 'power3.inOut' }, 0.96)

      // Stage 3: Spatial Recomposition (1.24s -> 1.72s)
      tl.to(animState, { reposition: 1.0, duration: 0.48, ease: 'power3.inOut' }, 1.24)
      tl.to(animState, { coreGlow: 2.2, duration: 0.38, ease: 'power2.out' }, 1.32)
      tl.to(haloUniforms.uIntensity, { value: 0.72, duration: 0.38, ease: 'power2.out' }, 1.32)

      // Stage 4: Optical Volumetric Projection (1.72s -> 2.30s)
      tl.to(ribbonUniforms.uOpacity, { value: 0.84, duration: 0.18, ease: 'power2.out' }, 1.72)
      tl.to(ribbonUniforms.uDraw, { value: 1.0, duration: 0.52, ease: 'power2.inOut' }, 1.72)
      tl.to(animState, { energyFlow: 1.0, duration: 0.56, ease: 'power2.out' }, 1.72)
      tl.to(particleUniforms.uGlobalAlpha, { value: 0.72, duration: 0.22, ease: 'power2.out' }, 1.74)

      if (stepNodes.ghost) {
        tl.to(
          stepNodes.ghost,
          { opacity: 0.95, scaleX: 1, scaleY: 1, duration: 0.36, ease: 'power2.out' },
          1.92,
        )
        tl.to(stepNodes.ghost, { opacity: 0, duration: 0.32, ease: 'power2.out' }, 2.35)
      }

      // Stage 5: Authentication Materialization (2.30s -> 3.00s)
      if (stepNodes.shell) {
        tl.to(
          stepNodes.shell,
          {
            opacity: 1,
            duration: 0.1,
            ease: 'power1.out',
            onStart: () => {
              if (stepNodes.shell) stepNodes.shell.style.pointerEvents = 'auto'
            },
          },
          2.28,
        )
        tl.to(
          stepNodes.shell,
          {
            clipPath: 'inset(0% 0% 0% 0% round 24px)',
            scale: 1,
            x: 0,
            y: 0,
            duration: 0.34,
            ease: 'power3.out',
          },
          2.3,
        )
      }
      if (stepNodes.brand) {
        tl.to(stepNodes.brand, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.4)
      }
      if (stepNodes.heading) {
        tl.to(stepNodes.heading, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.48)
      }
      if (stepNodes.fields) {
        tl.to(stepNodes.fields, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.56)
      }
      if (stepNodes.password) {
        tl.to(stepNodes.password, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.64)
      }
      if (stepNodes.cta) {
        tl.to(stepNodes.cta, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.72)
      }
      if (stepNodes.footer) {
        tl.to(stepNodes.footer, { opacity: 1, y: 0, duration: 0.18, ease: 'power2.out' }, 2.8)
      }
      if (stepNodes.leftCaption) {
        tl.to(stepNodes.leftCaption, { opacity: 1, y: 0, duration: 0.36, ease: 'power2.out' }, 2.45)
      }

      // Fade optical projection beams and particle stream cleanly out once panel is built
      tl.to(ribbonUniforms.uOpacity, { value: 0.0, duration: 0.44, ease: 'power2.out' }, 2.52)
      tl.to(particleUniforms.uGlobalAlpha, { value: 0.0, duration: 0.44, ease: 'power2.out' }, 2.52)
      tl.to(animState, { coreGlow: 0.95, duration: 0.45, ease: 'power2.out' }, 2.52)
      tl.to(haloUniforms.uIntensity, { value: 0.36, duration: 0.45, ease: 'power2.out' }, 2.52)
    } else {
      // Immediate calm initial frame
      emblemRoot.position.set(tgt.x, tgt.y, 0)
      emblemRoot.scale.setScalar(tgt.scale)
      emblemRoot.rotation.set(tgt.rotX, tgt.rotY, 0)
    }

    // Lightweight RAF with automatic post-genesis settle to preserve RTX 2050 & mobile battery
    let rafId = 0
    let lastClock = performance.now()
    const renderLoop = (now: number) => {
      rafId = window.requestAnimationFrame(renderLoop)
      if (document.hidden) return

      const dt = Math.min((now - lastClock) * 0.001, 0.05)
      lastClock = now

      const prevX = pointerCurrent.x
      const prevY = pointerCurrent.y
      pointerCurrent.x += (pointerTarget.x - pointerCurrent.x) * Math.min(dt * 8, 1)
      pointerCurrent.y += (pointerTarget.y - pointerCurrent.y) * Math.min(dt * 8, 1)
      const pointerMoving =
        Math.abs(pointerCurrent.x - prevX) > 0.0008 || Math.abs(pointerCurrent.y - prevY) > 0.0008

      if (isSettled) {
        if (ambientRemaining > 0) {
          ambientRemaining = Math.max(0, ambientRemaining - dt)
          needsRender = true
        }
        if (!needsRender && !pointerMoving) {
          return
        }
      }

      needsRender = false
      applySceneState(now * 0.001)
      renderer.render(scene, camera)
    }

    applySceneState(performance.now() * 0.001)
    renderer.render(scene, camera)
    let active = true
    let startRafId = 0
    if (tl) {
      startRafId = window.requestAnimationFrame((firstTick) => {
        if (!active) return
        container.setAttribute('data-genesis-ticking', 'true')
        tl?.play(0)
        renderLoop(firstTick)
      })
    } else {
      container.setAttribute('data-genesis-ticking', 'true')
      rafId = window.requestAnimationFrame(renderLoop)
    }

    const onPointerMove = (e: PointerEvent) => {
      if (prefersReducedMotion || isMobile) return
      const nx = (e.clientX / Math.max(window.innerWidth, 1)) * 2 - 1
      const ny = (e.clientY / Math.max(window.innerHeight, 1)) * 2 - 1
      pointerTarget.x = THREE.MathUtils.clamp(nx, -1, 1)
      pointerTarget.y = THREE.MathUtils.clamp(ny, -1, 1)
      needsRender = true
    }

    const handleResize = () => {
      if (!container) return
      const nw = Math.max(container.clientWidth, 320)
      const nh = Math.max(container.clientHeight, 240)
      camera.aspect = nw / nh
      camera.updateProjectionMatrix()
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap))
      renderer.setSize(nw, nh, false)
      extents = computeHalfExtents(nw, nh)
      rebuildOpticalRibbons()
      needsRender = true
    }

    const onContextLost = (e: Event) => {
      e.preventDefault()
      setWebglUnavailable(true)
      revealPanelImmediately(targets)
      settledCallbackRef.current(true)
    }

    window.addEventListener('pointermove', onPointerMove, { passive: true })
    window.addEventListener('resize', handleResize, { passive: true })
    renderer.domElement.addEventListener('webglcontextlost', onContextLost)

    return () => {
      active = false
      window.cancelAnimationFrame(startRafId)
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('resize', handleResize)
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost)
      tl?.kill()
      timelineRef.current = null

      for (const item of pieceMeshes) {
        item.spec.geometry.dispose()
      }
      for (const m of ribbonMeshes) {
        m.geometry.dispose()
      }
      collarGeo.dispose()
      collarMat.dispose()
      coreDotGeo.dispose()
      coreDotMat.dispose()
      haloGeo.dispose()
      haloMat.dispose()
      pulseRingGeo.dispose()
      pulseMat1.dispose()
      pulseMat2.dispose()
      particleGeo.dispose()
      particleMaterial.dispose()
      ribbonMaterial.dispose()
      porcelainPrimaryMat.dispose()
      porcelainWingMat.dispose()
      emeraldFallMat.dispose()
      stemMat.dispose()
      envTexture.dispose()
      renderer.dispose()
    }
    // Intentionally mount WebGL + GSAP genesis controller once per auth page entry
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, prefersReducedMotion, skipImmediately])

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden bg-[#0B1528]"
    >
      {/* Restrained Atmospheric Depth Lighting strictly inside Midnight Navy + Rich Emerald */}
      <div
        className="absolute inset-0"
        style={{
          background: isMobile
            ? 'radial-gradient(ellipse 75% 48% at 50% 24%, rgba(4, 120, 87, 0.22) 0%, rgba(11, 21, 40, 0) 72%)'
            : 'radial-gradient(ellipse 52% 64% at 24% 48%, rgba(4, 120, 87, 0.24) 0%, rgba(11, 21, 40, 0) 70%), radial-gradient(ellipse 46% 62% at 75% 50%, rgba(248, 250, 252, 0.04) 0%, rgba(11, 21, 40, 0) 72%)',
        }}
      />

      {!webglUnavailable ? (
        <div ref={hostRef} className="relative h-full w-full" />
      ) : (
        /* Graceful fallback derived strictly from original IrisLogo SVG geometry */
        <div className="flex h-full w-full items-center justify-center lg:w-[48%]">
          <svg
            viewBox="0 0 64 64"
            className="h-44 w-44 drop-shadow-[0_18px_36px_rgba(4,120,87,0.28)]"
            fill="none"
          >
            <path d={IRIS_SVG_PATHS.standard} fill="#F8FAFC" />
            <path d={IRIS_SVG_PATHS.leftWing} fill="#F8FAFC" fillOpacity={0.78} />
            <path d={IRIS_SVG_PATHS.rightWing} fill="#F8FAFC" fillOpacity={0.78} />
            <path d={IRIS_SVG_PATHS.leftFall} fill="#047857" />
            <path d={IRIS_SVG_PATHS.rightFall} fill="#047857" />
            <path
              d={IRIS_SVG_PATHS.stem}
              stroke="#F8FAFC"
              strokeOpacity={0.65}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="32" cy="34.5" r="4.4" fill="#047857" />
            <circle cx="32" cy="34.5" r="2" fill="#F8FAFC" />
          </svg>
        </div>
      )}
    </div>
  )
}
