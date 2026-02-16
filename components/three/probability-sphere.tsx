"use client"

import { Suspense, useRef, useMemo, useEffect } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float } from "@react-three/drei"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Color palette — grayscale + slate blue
   ────────────────────────────────────────────────────── */
const COLORS = {
    node: "#64748b",        // slate-500
    nodeHighlight: "#94a3b8", // slate-400
    line: "#475569",        // slate-600
    core: "#94a3b8",        // slate-400
    accent: "#64748b",      // subtle slate blue
    ambient: "#cbd5e1",     // slate-300
}

/* ──────────────────────────────────────────────────────
   Nodes — instanced spheres distributed on sphere surface
   ────────────────────────────────────────────────────── */
function SphereNodes({ count = 80, radius = 2.4 }: { count?: number; radius?: number }) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])

    const nodes = useMemo(() => {
        const temp = []
        // Fibonacci sphere for even distribution
        const goldenAngle = Math.PI * (3 - Math.sqrt(5))
        for (let i = 0; i < count; i++) {
            const y = 1 - (i / (count - 1)) * 2
            const r = Math.sqrt(1 - y * y)
            const theta = goldenAngle * i
            temp.push({
                x: Math.cos(theta) * r * radius,
                y: y * radius,
                z: Math.sin(theta) * r * radius,
                scale: 0.02 + Math.random() * 0.025,
                offset: Math.random() * Math.PI * 2,
            })
        }
        return temp
    }, [count, radius])

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime()
        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i]
            const breathe = 1 + Math.sin(t * 0.4 + n.offset) * 0.06
            dummy.position.set(
                n.x * breathe + Math.sin(t * 0.15 + n.offset) * 0.03,
                n.y * breathe + Math.cos(t * 0.12 + n.offset * 1.3) * 0.03,
                n.z * breathe + Math.sin(t * 0.1 + n.offset * 0.7) * 0.02,
            )
            dummy.scale.setScalar(n.scale)
            dummy.updateMatrix()
            meshRef.current.setMatrixAt(i, dummy.matrix)
        }
        meshRef.current.instanceMatrix.needsUpdate = true
    })

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
            <sphereGeometry args={[1, 8, 8]} />
            <meshBasicMaterial color={COLORS.node} transparent opacity={0.75} />
        </instancedMesh>
    )
}

/* ──────────────────────────────────────────────────────
   Edges — thin line connections between nearby nodes
   ────────────────────────────────────────────────────── */
function ConnectionLines({ count = 80, radius = 2.4 }: { count?: number; radius?: number }) {
    const lineRef = useRef<THREE.LineSegments>(null)

    const { positions, nodePositions, offsets } = useMemo(() => {
        const goldenAngle = Math.PI * (3 - Math.sqrt(5))
        const nodePos: [number, number, number][] = []
        for (let i = 0; i < count; i++) {
            const y = 1 - (i / (count - 1)) * 2
            const r = Math.sqrt(1 - y * y)
            const theta = goldenAngle * i
            nodePos.push([
                Math.cos(theta) * r * radius,
                y * radius,
                Math.sin(theta) * r * radius,
            ])
        }

        const pts: number[] = []
        for (let i = 0; i < count; i++) {
            for (let j = i + 1; j < count; j++) {
                const dx = nodePos[i][0] - nodePos[j][0]
                const dy = nodePos[i][1] - nodePos[j][1]
                const dz = nodePos[i][2] - nodePos[j][2]
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                if (dist < 1.6) {
                    pts.push(...nodePos[i], ...nodePos[j])
                }
            }
        }

        return {
            positions: new Float32Array(pts),
            nodePositions: nodePos,
            offsets: nodePos.map(() => Math.random() * Math.PI * 2),
        }
    }, [count, radius])

    useFrame(({ clock }) => {
        if (!lineRef.current) return
        lineRef.current.rotation.y = clock.getElapsedTime() * 0.01
    })

    return (
        <lineSegments ref={lineRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <lineBasicMaterial color={COLORS.line} transparent opacity={0.12} />
        </lineSegments>
    )
}

/* ──────────────────────────────────────────────────────
   Core — subtle pulsing sphere at center
   ────────────────────────────────────────────────────── */
function CoreSphere() {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        const t = clock.getElapsedTime()
        const scale = 0.55 + Math.sin(t * 1.2) * 0.04
        ref.current.scale.setScalar(scale)
        ref.current.rotation.y = t * 0.05
    })

    return (
        <Float speed={1} rotationIntensity={0.1} floatIntensity={0.15}>
            <mesh ref={ref}>
                <icosahedronGeometry args={[1, 2]} />
                <meshStandardMaterial
                    color={COLORS.core}
                    wireframe
                    transparent
                    opacity={0.25}
                    roughness={0.5}
                    metalness={0.7}
                />
            </mesh>
        </Float>
    )
}

/* ──────────────────────────────────────────────────────
   Orbit rings — thin wireframe circles
   ────────────────────────────────────────────────────── */
function OrbitRing({ radius, tiltX = 0, tiltZ = 0 }: { radius: number; tiltX?: number; tiltZ?: number }) {
    const points = useMemo(() => {
        const pts: THREE.Vector3[] = []
        for (let i = 0; i <= 128; i++) {
            const a = (i / 128) * Math.PI * 2
            pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius))
        }
        return pts
    }, [radius])

    const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points])

    return (
        <line rotation={[tiltX, 0, tiltZ]}>
            <bufferGeometry attach="geometry" {...geometry} />
            <lineBasicMaterial color={COLORS.line} transparent opacity={0.08} />
        </line>
    )
}

/* ──────────────────────────────────────────────────────
   Full scene with mouse-based rotation
   ────────────────────────────────────────────────────── */
function ProbabilityScene() {
    const groupRef = useRef<THREE.Group>(null)
    const mouse = useRef({ x: 0, y: 0 })
    const baseRotation = useRef({ x: 0, y: 0 })

    useEffect(() => {
        function onMouseMove(e: MouseEvent) {
            mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2
            mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2
        }
        window.addEventListener("mousemove", onMouseMove, { passive: true })
        return () => window.removeEventListener("mousemove", onMouseMove)
    }, [])

    useFrame(() => {
        if (!groupRef.current) return
        baseRotation.current.y += 0.0006
        baseRotation.current.x += 0.0002

        const targetX = baseRotation.current.x + mouse.current.y * 0.1
        const targetY = baseRotation.current.y + mouse.current.x * 0.1

        groupRef.current.rotation.x += (targetX - groupRef.current.rotation.x) * 0.025
        groupRef.current.rotation.y += (targetY - groupRef.current.rotation.y) * 0.025
    })

    return (
        <group ref={groupRef}>
            <ambientLight intensity={0.35} color={COLORS.ambient} />
            <directionalLight position={[5, 5, 5]} intensity={0.2} color="#e2e8f0" />
            <directionalLight position={[-3, -2, 4]} intensity={0.1} color="#94a3b8" />

            <CoreSphere />
            <SphereNodes />
            <ConnectionLines />

            <OrbitRing radius={2.8} tiltX={0.4} />
            <OrbitRing radius={3.2} tiltX={1.1} tiltZ={0.3} />
        </group>
    )
}

/* ──────────────────────────────────────────────────────
   Export — self-contained Canvas wrapper
   ────────────────────────────────────────────────────── */
export function ProbabilitySphere({ className = "" }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 7], fov: 42 }}
                    dpr={[1, 1.5]}
                    gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                    style={{ background: "transparent" }}
                >
                    <ProbabilityScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
