"use client"

import { useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, Points, PointMaterial } from "@react-three/drei"
import * as THREE from "three"

function Particles({ count = 2000 }) {
    const points = useRef<THREE.Points>(null!)

    const positions = useMemo(() => {
        const positions = new Float32Array(count * 3)
        for (let i = 0; i < count; i++) {
            const r = Math.random() * 10
            const theta = 2 * Math.PI * Math.random()
            const phi = Math.acos(2 * Math.random() - 1)
            const x = r * Math.sin(phi) * Math.cos(theta)
            const y = r * Math.sin(phi) * Math.sin(theta)
            const z = r * Math.cos(phi)
            positions[i * 3] = x
            positions[i * 3 + 1] = y
            positions[i * 3 + 2] = z
        }
        return positions
    }, [count])

    useFrame((state) => {
        const { clock, pointer } = state
        if (points.current) {
            points.current.rotation.x = clock.getElapsedTime() * 0.05
            points.current.rotation.y = clock.getElapsedTime() * 0.03
            // Subtle interactive tilt
            points.current.rotation.x += (pointer.y * 0.05 - points.current.rotation.x) * 0.1
            points.current.rotation.y += (pointer.x * 0.05 - points.current.rotation.y) * 0.1
        }
    })

    return (
        <Points ref={points} positions={positions} stride={3} frustumCulled={false}>
            <PointMaterial
                transparent
                color="#94a3b8" // slate-400
                size={0.03}
                sizeAttenuation={true}
                depthWrite={false}
                opacity={0.4}
            />
        </Points>
    )
}

function WireframeSphere() {
    const mesh = useRef<THREE.Mesh>(null!)

    useFrame((state) => {
        if (mesh.current) {
            mesh.current.rotation.x += 0.001
            mesh.current.rotation.y += 0.002
        }
    })

    return (
        <mesh ref={mesh} scale={[7, 7, 7]}>
            <icosahedronGeometry args={[1, 2]} />
            <meshBasicMaterial color="#cbd5e1" wireframe transparent opacity={0.05} />
        </mesh>
    )
}

export function SettingsBackground() {
    return (
        <div className="absolute inset-0 -z-10 h-full w-full overflow-hidden opacity-50 bg-slate-950/20 pointer-events-none">
            <Canvas camera={{ position: [0, 0, 10], fov: 25 }}>
                <fog attach="fog" args={['#0f172a', 10, 25]} />
                <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
                    <WireframeSphere />
                </Float>
                <Particles />
            </Canvas>
        </div>
    )
}
