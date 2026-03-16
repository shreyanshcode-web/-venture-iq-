"use client"

import { Suspense, useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

function MovingGrid() {
    const gridRef = useRef<THREE.LineSegments>(null)

    const { positions, colors } = useMemo(() => {
        const size = 20
        const divisions = 20
        const step = size / divisions
        const vertices = []
        const colors = []

        const color1 = new THREE.Color("#334155") // slate-700
        const color2 = new THREE.Color("#1e293b") // slate-800

        for (let i = 0, j = 0, k = -size / 2; i <= divisions; i++, k += step) {
            vertices.push(-size / 2, 0, k, size / 2, 0, k)
            vertices.push(k, 0, -size / 2, k, 0, size / 2)

            const color = i % 2 === 0 ? color1 : color2
            colors.push(color.r, color.g, color.b)
            colors.push(color.r, color.g, color.b)
            colors.push(color.r, color.g, color.b)
            colors.push(color.r, color.g, color.b)
        }

        return {
            positions: new Float32Array(vertices),
            colors: new Float32Array(colors),
        }
    }, [])

    useFrame((state) => {
        if (!gridRef.current) return
        gridRef.current.position.z = (state.clock.getElapsedTime() * 0.5) % 1
    })

    return (
        <lineSegments ref={gridRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    args={[positions, 3]}
                />
                <bufferAttribute
                    attach="attributes-color"
                    args={[colors, 3]}
                />
            </bufferGeometry>
            <lineBasicMaterial vertexColors transparent opacity={0.15} />
        </lineSegments>
    )
}

export function FooterGrid({ className }: { className?: string }) {
    return (
        <div className={`absolute inset-0 pointer-events-none fade-mask ${className}`}>
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 2, 5], fov: 75 }} gl={{ alpha: true }}>
                    <fog attach="fog" args={["#020617", 2, 10]} />
                    <MovingGrid />
                </Canvas>
            </Suspense>
        </div>
    )
}
