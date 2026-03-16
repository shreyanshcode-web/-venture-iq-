"use client"

import { Suspense, useRef } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, MeshDistortMaterial } from "@react-three/drei"
import * as THREE from "three"

function GeometricShape() {
    const meshRef = useRef<THREE.Mesh>(null)

    useFrame((state) => {
        if (!meshRef.current) return
        const t = state.clock.getElapsedTime()
        meshRef.current.rotation.x = t * 0.1
        meshRef.current.rotation.y = t * 0.15
    })

    return (
        <Float speed={2} rotationIntensity={0.5} floatIntensity={0.5}>
            <mesh ref={meshRef} scale={1.8}>
                <icosahedronGeometry args={[1, 0]} />
                <MeshDistortMaterial
                    color="#94a3b8"
                    attach="material"
                    distort={0.4}
                    speed={1.5}
                    roughness={0.2}
                    transparent
                    opacity={0.15}
                    wireframe
                />
            </mesh>
        </Float>
    )
}

export function ContactMesh({ className }: { className?: string }) {
    return (
        <div className={`absolute inset-0 pointer-events-none ${className}`}>
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 0, 5] }} gl={{ alpha: true, antialias: true }}>
                    <ambientLight intensity={0.5} />
                    <directionalLight position={[10, 10, 5]} intensity={1} />
                    <GeometricShape />
                </Canvas>
            </Suspense>
        </div>
    )
}
