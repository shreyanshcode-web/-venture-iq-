"use client"

import { Suspense, useRef, useMemo, useEffect } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import { Float } from "@react-three/drei"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Color palette & Data Types
   ────────────────────────────────────────────────────── */
const COLORS = {
    line: "#475569",        // slate-600
    core: "#94a3b8",        // slate-400
    ambient: "#cbd5e1",     // slate-300
    node: "#64748b",        // slate-500
}

const DATA_TYPES = [
    { type: 'growth', color: '#64748b' }, // slate-500
    { type: 'risk', color: '#64748b' },   // slate-500
    { type: 'neutral', color: '#64748b' },// slate-500
    { type: 'opportunity', color: '#64748b' } // slate-500
]

/* ──────────────────────────────────────────────────────
   Single Globe Group (Nodes + Lines + Core)
   ────────────────────────────────────────────────────── */
function Globe({ position, scale = 1, mouse }: { position: [number, number, number]; scale?: number, mouse: React.MutableRefObject<{ x: number, y: number }> }) {
    const groupRef = useRef<THREE.Group>(null)
    const count = 40 // Reduced count for performance with multiple globes
    const radius = 2.0

    // nodes
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])

    // Generate nodes
    const nodes = useMemo(() => {
        const temp = []
        const goldenAngle = Math.PI * (3 - Math.sqrt(5))
        for (let i = 0; i < count; i++) {
            const y = 1 - (i / (count - 1)) * 2
            const r = Math.sqrt(1 - y * y)
            const theta = goldenAngle * i

            const dataType = DATA_TYPES[Math.floor(Math.random() * DATA_TYPES.length)]

            temp.push({
                x: Math.cos(theta) * r * radius,
                y: y * radius,
                z: Math.sin(theta) * r * radius,
                scale: 0.03 + Math.random() * 0.04,
                offset: Math.random() * Math.PI * 2,
                color: new THREE.Color(dataType.color),
                type: dataType.type,
                originalPos: new THREE.Vector3(Math.cos(theta) * r * radius, y * radius, Math.sin(theta) * r * radius)
            })
        }
        return temp
    }, [])

    useFrame(({ clock }) => {
        if (!meshRef.current || !groupRef.current) return
        const t = clock.getElapsedTime()

        // Self-rotation with random speed factor based on scale
        groupRef.current.rotation.y += 0.002 * (1 / scale)
        groupRef.current.rotation.x = Math.sin(t * 0.1) * 0.1

        // Mouse vector in world space (approximate)
        const mouseVec = new THREE.Vector3(mouse.current.x * 15, mouse.current.y * 10, 5)

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i]

            // Interaction: Nodes move towards/away from mouse
            const nodeWorldPos = n.originalPos.clone().applyMatrix4(groupRef.current.matrixWorld)
            const distToMouse = nodeWorldPos.distanceTo(mouseVec)
            const interaction = Math.max(0, 1 - distToMouse / 5) // Influence radius

            // Pulse
            const speed = n.type === 'risk' ? 2 : 0.4
            const range = n.type === 'growth' ? 0.1 : 0.06
            const breathe = 1 + Math.sin(t * speed + n.offset) * range

            // Magnetic effect
            const magneticX = n.originalPos.x + (mouseVec.x - nodeWorldPos.x) * interaction * 0.5
            const magneticY = n.originalPos.y + (mouseVec.y - nodeWorldPos.y) * interaction * 0.5
            const magneticZ = n.originalPos.z + (mouseVec.z - nodeWorldPos.z) * interaction * 0.5

            const targetX = n.originalPos.x * breathe
            const targetY = n.originalPos.y * breathe
            const targetZ = n.originalPos.z * breathe

            dummy.position.set(
                THREE.MathUtils.lerp(targetX, magneticX, interaction * 0.6),
                THREE.MathUtils.lerp(targetY, magneticY, interaction * 0.6),
                THREE.MathUtils.lerp(targetZ, magneticZ, interaction * 0.6),
            )

            dummy.scale.setScalar(n.scale * (n.type === 'risk' ? 1.2 : 1) * (1 + interaction * 0.5))
            dummy.updateMatrix()
            meshRef.current.setMatrixAt(i, dummy.matrix)
            meshRef.current.setColorAt(i, n.color)
        }
        meshRef.current.instanceMatrix.needsUpdate = true
        if (meshRef.current.instanceColor) meshRef.current.instanceColor.needsUpdate = true
    })

    const lineData = useMemo(() => {
        const nodePos: [number, number, number][] = nodes.map(n => [n.originalPos.x, n.originalPos.y, n.originalPos.z])
        const pts: number[] = []
        for (let i = 0; i < count; i++) {
            for (let j = i + 1; j < count; j++) {
                const dx = nodePos[i][0] - nodePos[j][0]
                const dy = nodePos[i][1] - nodePos[j][1]
                const dz = nodePos[i][2] - nodePos[j][2]
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                if (dist < 1.8) {
                    pts.push(...nodePos[i], ...nodePos[j])
                }
            }
        }
        return new Float32Array(pts)
    }, [nodes])

    return (
        <group ref={groupRef} position={position} scale={scale}>
            {/* Core */}
            <mesh scale={0.6}>
                <icosahedronGeometry args={[1, 1]} />
                <meshStandardMaterial
                    color={COLORS.core}
                    wireframe
                    transparent
                    opacity={0.1}
                    roughness={0.5}
                />
            </mesh>
            <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
                <sphereGeometry args={[1, 8, 8]} />
                <meshBasicMaterial transparent opacity={0.6} toneMapped={false} />
            </instancedMesh>
            <lineSegments>
                <bufferGeometry>
                    <bufferAttribute
                        attach="attributes-position"
                        args={[lineData, 3]}
                    />
                </bufferGeometry>
                <lineBasicMaterial color={COLORS.line} transparent opacity={0.08} />
            </lineSegments>
        </group>
    )
}

function MultiGlobeScene() {
    const mouse = useRef({ x: 0, y: 0 })
    const groupRef = useRef<THREE.Group>(null)

    useEffect(() => {
        const onMouseMove = (e: MouseEvent) => {
            mouse.current.x = (e.clientX / window.innerWidth) * 2 - 1
            mouse.current.y = -(e.clientY / window.innerHeight) * 2 + 1
        }
        window.addEventListener("mousemove", onMouseMove)
        return () => window.removeEventListener("mousemove", onMouseMove)
    }, [])

    useFrame((state, delta) => {
        if (!groupRef.current) return

        // Scene tilt
        const tiltStrength = 0.05
        groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, mouse.current.y * tiltStrength, delta)
        groupRef.current.rotation.y = THREE.MathUtils.lerp(groupRef.current.rotation.y, mouse.current.x * tiltStrength, delta)
    })

    // Random globe configurations
    // [x, y, z, scale]
    const globes = [
        [-4, -2, -2, 0.8],
        [4, 2, -3, 0.9],
        [-6, 3, -5, 0.6],
        [6, -3, -4, 0.7],
        [0, 0, 0, 1.1], // Center main globe
    ]

    return (
        <group ref={groupRef}>
            <ambientLight intensity={0.5} color={COLORS.ambient} />
            <directionalLight position={[10, 10, 5]} intensity={0.4} color="#e2e8f0" />
            <pointLight position={[-5, -5, -5]} intensity={0.2} color="#3b82f6" />

            {globes.map((cfg, i) => (
                <Float key={i} speed={1.5} rotationIntensity={0.2} floatIntensity={0.5} position={[cfg[0], cfg[1], cfg[2]]}>
                    <Globe
                        position={[0, 0, 0]}
                        scale={cfg[3]}
                        mouse={mouse}
                    />
                </Float>
            ))}
        </group>
    )
}

export function FusingGlobes({ className }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`}>
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 12], fov: 45 }}
                    dpr={[1, 1.5]}
                    gl={{ antialias: true, alpha: true }}
                    style={{ background: "transparent" }}
                >
                    <MultiGlobeScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
