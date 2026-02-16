"use client"

import { Suspense, useRef, useMemo, useEffect, useState } from "react"
import { Canvas, useFrame, useThree } from "@react-three/fiber"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Color palette
   ────────────────────────────────────────────────────── */
const BAR_COLORS = [
    "#334155", // slate-700
    "#475569", // slate-600
    "#64748b", // slate-500
    "#94a3b8", // slate-400
    "#475569",
    "#64748b",
    "#334155",
    "#94a3b8",
]

const GRID_COLOR = "#334155"

/* ──────────────────────────────────────────────────────
   Data bar — single animated bar
   ────────────────────────────────────────────────────── */
function DataBar({
    position,
    targetHeight,
    color,
    width = 0.35,
    delay = 0,
    isVisible,
}: {
    position: [number, number, number]
    targetHeight: number
    color: string
    width?: number
    delay?: number
    isVisible: boolean
}) {
    const meshRef = useRef<THREE.Mesh>(null)
    const currentHeight = useRef(0.01)
    const startTime = useRef<number | null>(null)

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime()

        if (isVisible && startTime.current === null) {
            startTime.current = t + delay
        }

        let target = isVisible ? targetHeight : 0.01
        if (isVisible && startTime.current !== null && t < startTime.current) {
            target = 0.01
        }

        // Smooth easing
        currentHeight.current += (target - currentHeight.current) * 0.04

        meshRef.current.scale.y = currentHeight.current
        meshRef.current.position.y = currentHeight.current / 2
    })

    return (
        <mesh ref={meshRef} position={position}>
            <boxGeometry args={[width, 1, width]} />
            <meshStandardMaterial
                color={color}
                transparent
                opacity={0.8}
                roughness={0.4}
                metalness={0.5}
            />
        </mesh>
    )
}

/* ──────────────────────────────────────────────────────
   Grid floor — thin lines for context
   ────────────────────────────────────────────────────── */
function GridFloor() {
    const points = useMemo(() => {
        const pts: number[] = []
        const size = 6
        const divisions = 12
        const step = size / divisions
        const half = size / 2

        for (let i = 0; i <= divisions; i++) {
            const pos = -half + i * step
            pts.push(pos, 0, -half, pos, 0, half)
            pts.push(-half, 0, pos, half, 0, pos)
        }
        return new Float32Array(pts)
    }, [])

    return (
        <lineSegments>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={points.length / 3}
                    array={points}
                    itemSize={3}
                />
            </bufferGeometry>
            <lineBasicMaterial color={GRID_COLOR} transparent opacity={0.1} />
        </lineSegments>
    )
}

/* ──────────────────────────────────────────────────────
   Value labels — small spheres on top of bars
   ────────────────────────────────────────────────────── */
function BarCap({
    x,
    z,
    targetHeight,
    isVisible,
    delay,
}: {
    x: number
    z: number
    targetHeight: number
    isVisible: boolean
    delay: number
}) {
    const ref = useRef<THREE.Mesh>(null)
    const currentY = useRef(0)

    useFrame(({ clock }) => {
        if (!ref.current) return
        const target = isVisible ? targetHeight : 0
        currentY.current += (target - currentY.current) * 0.04
        ref.current.position.y = currentY.current + 0.06
        ref.current.visible = currentY.current > 0.05
    })

    return (
        <mesh ref={ref} position={[x, 0, z]}>
            <sphereGeometry args={[0.04, 8, 8]} />
            <meshBasicMaterial color="#94a3b8" transparent opacity={0.7} />
        </mesh>
    )
}

/* ──────────────────────────────────────────────────────
   Scroll-triggered visibility hook
   ────────────────────────────────────────────────────── */
function useScrollVisible(ref: React.RefObject<HTMLDivElement | null>) {
    const [isVisible, setIsVisible] = useState(false)

    useEffect(() => {
        if (!ref.current) return
        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true)
                }
            },
            { threshold: 0.3 }
        )
        observer.observe(ref.current)
        return () => observer.disconnect()
    }, [ref])

    return isVisible
}

/* ──────────────────────────────────────────────────────
   Chart scene
   ────────────────────────────────────────────────────── */
function ChartScene({ isVisible }: { isVisible: boolean }) {
    const groupRef = useRef<THREE.Group>(null)

    const bars = useMemo(() => {
        const data = [
            { label: "Market", height: 2.8 },
            { label: "Team", height: 3.4 },
            { label: "Product", height: 2.1 },
            { label: "Revenue", height: 3.8 },
            { label: "Funding", height: 2.5 },
            { label: "Growth", height: 3.1 },
            { label: "Risk", height: 1.6 },
            { label: "Score", height: 4.0 },
        ]
        return data.map((d, i) => ({
            ...d,
            x: (i - (data.length - 1) / 2) * 0.65,
            z: 0,
            color: BAR_COLORS[i % BAR_COLORS.length],
            delay: i * 0.08,
        }))
    }, [])

    useFrame(({ clock }) => {
        if (!groupRef.current) return
        groupRef.current.rotation.y = -0.5 + Math.sin(clock.getElapsedTime() * 0.08) * 0.1
    })

    return (
        <group ref={groupRef} rotation={[0.35, -0.5, 0]}>
            <ambientLight intensity={0.45} color="#cbd5e1" />
            <directionalLight position={[5, 8, 6]} intensity={0.3} color="#e2e8f0" />
            <directionalLight position={[-3, 4, -2]} intensity={0.1} color="#94a3b8" />

            <GridFloor />

            {bars.map((bar, i) => (
                <group key={i}>
                    <DataBar
                        position={[bar.x, 0, bar.z]}
                        targetHeight={bar.height}
                        color={bar.color}
                        delay={bar.delay}
                        isVisible={isVisible}
                    />
                    <BarCap
                        x={bar.x}
                        z={bar.z}
                        targetHeight={bar.height}
                        isVisible={isVisible}
                        delay={bar.delay}
                    />
                </group>
            ))}
        </group>
    )
}

/* ──────────────────────────────────────────────────────
   Export
   ────────────────────────────────────────────────────── */
export function BarChart3D({ className = "" }: { className?: string }) {
    const containerRef = useRef<HTMLDivElement>(null)
    const isVisible = useScrollVisible(containerRef)

    return (
        <div ref={containerRef} className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 3, 7], fov: 38 }}
                    dpr={[1, 1.5]}
                    gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                    style={{ background: "transparent" }}
                >
                    <ChartScene isVisible={isVisible} />
                </Canvas>
            </Suspense>
        </div>
    )
}
