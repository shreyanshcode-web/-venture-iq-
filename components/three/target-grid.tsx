"use client"

import { Suspense, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Cylinder } from "@react-three/drei"
import * as THREE from "three"

function Ring({
    radius,
    width = 0.05,
    color,
    speed = 0,
    tilt = 0,
    dashed = false,
}: {
    radius: number
    width?: number
    color: string
    speed?: number
    tilt?: number
    dashed?: boolean
}) {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        ref.current.rotation.z = clock.getElapsedTime() * speed
    })

    return (
        <group rotation={[tilt, 0, 0]}>
            <mesh ref={ref} rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[radius, radius + width, 64]} />
                <meshBasicMaterial
                    color={color}
                    transparent
                    opacity={0.5}
                    side={THREE.DoubleSide}
                />
            </mesh>
        </group>
    )
}

function ScannerBeam() {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        ref.current.rotation.y = -clock.getElapsedTime() * 1.5
    })

    return (
        <mesh ref={ref} rotation={[0, 0, Math.PI / 2]}>
            <coneGeometry args={[2.5, 0.05, 4, 1, true]} />
            <meshBasicMaterial
                color="#10b981"
                transparent
                opacity={0.2}
                depthWrite={false}
                side={THREE.DoubleSide}
            />
        </mesh>
    )
}

function TargetScene() {
    return (
        <>
            <group rotation={[Math.PI / 6, Math.PI / 6, 0]}>
                {/* Concentric Rings */}
                <Ring radius={1.0} color="#10b981" speed={0.2} width={0.02} />
                <Ring radius={1.4} color="#10b981" speed={-0.15} width={0.03} />
                <Ring radius={1.8} color="#059669" speed={0.1} width={0.01} />

                {/* Crosshairs */}
                <mesh>
                    <boxGeometry args={[4, 0.02, 0.02]} />
                    <meshBasicMaterial color="#10b981" transparent opacity={0.3} />
                </mesh>
                <mesh>
                    <boxGeometry args={[0.02, 4, 0.02]} />
                    <meshBasicMaterial color="#10b981" transparent opacity={0.3} />
                </mesh>

                {/* Central Target */}
                <Ring radius={0.2} color="#ef4444" width={0.1} />

                <ScannerBeam />
            </group>
        </>
    )
}

export function TargetGrid({ className = "" }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 5], fov: 45 }}
                    dpr={[1, 2]}
                    gl={{ antialias: true, alpha: true }}
                    style={{ background: "transparent" }}
                >
                    <TargetScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
