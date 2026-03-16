"use client"

import { Suspense, useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, Box } from "@react-three/drei"
import * as THREE from "three"

function HelixStrand({
    count = 20,
    radius = 1.5,
    height = 5,
    speed = 1,
    color,
    offset = 0,
}: {
    count?: number
    radius?: number
    height?: number
    speed?: number
    color: string
    offset?: number
}) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])

    // Generate static positions for the helix
    const particles = useMemo(() => {
        const temp = []
        for (let i = 0; i < count; i++) {
            const t = i / (count - 1)
            const angle = t * Math.PI * 4 + offset // 2 full turns
            const y = (t - 0.5) * height
            const x = Math.cos(angle) * radius
            const z = Math.sin(angle) * radius
            temp.push({ x, y, z, angle, yOriginal: y })
        }
        return temp
    }, [count, radius, height, offset])

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime() * speed

        particles.forEach((p, i) => {
            // Rotate the entire helix structure
            const currentAngle = p.angle + t

            // Add some wave motion
            const wave = Math.sin(t * 2 + p.yOriginal) * 0.2

            dummy.position.set(
                Math.cos(currentAngle) * (radius + wave),
                p.yOriginal,
                Math.sin(currentAngle) * (radius + wave)
            )

            // Orient cubes to look at center
            dummy.lookAt(0, p.yOriginal, 0)
            dummy.scale.setScalar(0.15 + Math.sin(t * 3 + i) * 0.05)

            dummy.updateMatrix()
            meshRef.current!.setMatrixAt(i, dummy.matrix)
        })
        meshRef.current.instanceMatrix.needsUpdate = true
    })

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
            <boxGeometry args={[1, 1, 1]} />
            <meshStandardMaterial
                color={color}
                emissive={color}
                emissiveIntensity={0.5}
                roughness={0.2}
            />
        </instancedMesh>
    )
}

function HelixScene() {
    return (
        <>
            <ambientLight intensity={0.2} />
            <pointLight position={[5, 5, 5]} intensity={0.8} color="#6366f1" />
            <pointLight position={[-3, -3, 3]} intensity={0.5} color="#a855f7" />

            <Float speed={2} rotationIntensity={0.2} floatIntensity={0.5}>
                <group rotation={[0, 0, Math.PI / 6]}>
                    <HelixStrand color="#6366f1" offset={0} />
                    <HelixStrand color="#a855f7" offset={Math.PI} /> {/* Opposite strand */}
                </group>
            </Float>
        </>
    )
}

export function CodeHelix({ className = "" }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 6], fov: 45 }}
                    dpr={[1, 2]}
                    gl={{ antialias: true, alpha: true }}
                    style={{ background: "transparent" }}
                >
                    <HelixScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
