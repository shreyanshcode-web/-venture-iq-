"use client"

import { Suspense, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Sphere, MeshDistortMaterial } from "@react-three/drei"
import * as THREE from "three"

function AnimatedSphere() {
    const meshRef = useRef<THREE.Mesh>(null)

    useFrame((state) => {
        if (!meshRef.current) return
        const t = state.clock.getElapsedTime()
        meshRef.current.rotation.y = t * 0.05
        meshRef.current.rotation.z = t * 0.02
    })

    return (
        <Sphere args={[1, 64, 64]} scale={2.5} ref={meshRef}>
            <MeshDistortMaterial
                color="#334155" // slate-700
                attach="material"
                distort={0.3}
                speed={1.5}
                roughness={0.4}
                metalness={0.8}
                wireframe
                transparent
                opacity={0.1}
            />
        </Sphere>
    )
}

export function HeroSphere({ className }: { className?: string }) {
    return (
        <div className={`absolute inset-0 pointer-events-none -z-10 ${className}`}>
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 0, 5] }} gl={{ alpha: true, antialias: true }}>
                    <ambientLight intensity={0.8} />
                    <directionalLight position={[10, 10, 5]} intensity={1} color="#94a3b8" />
                    <AnimatedSphere />
                </Canvas>
            </Suspense>
        </div>
    )
}
