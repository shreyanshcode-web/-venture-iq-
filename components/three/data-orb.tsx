"use client"

import { Suspense, useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, Torus, MeshDistortMaterial } from "@react-three/drei"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Data streams — spiralling lines representing data flow
   ────────────────────────────────────────────────────── */
function DataStream({ radius, height, turns, color, speed }: {
    radius: number; height: number; turns: number; color: string; speed: number
}) {
    const ref = useRef<THREE.Line>(null)
    const points = useMemo(() => {
        const pts: THREE.Vector3[] = []
        const total = 200
        for (let i = 0; i <= total; i++) {
            const t = i / total
            const angle = t * Math.PI * 2 * turns
            pts.push(new THREE.Vector3(
                Math.cos(angle) * radius * (1 - t * 0.3),
                (t - 0.5) * height,
                Math.sin(angle) * radius * (1 - t * 0.3),
            ))
        }
        return pts
    }, [radius, height, turns])

    const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points])

    useFrame(({ clock }) => {
        if (!ref.current) return
        ref.current.rotation.y = clock.getElapsedTime() * speed
    })

    return (
        <line ref={ref}>
            <bufferGeometry attach="geometry" {...geometry} />
            <lineBasicMaterial color={color} transparent opacity={0.3} />
        </line>
    )
}

/* ──────────────────────────────────────────────────────
   Central processing core — pulsing sphere
   ────────────────────────────────────────────────────── */
function Core() {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        const t = clock.getElapsedTime()
        const scale = 0.4 + Math.sin(t * 2) * 0.05
        ref.current.scale.setScalar(scale)
    })

    return (
        <Float speed={2} rotationIntensity={0.2} floatIntensity={0.3}>
            <mesh ref={ref}>
                <sphereGeometry args={[1, 32, 32]} />
                <MeshDistortMaterial
                    color="#6366f1"
                    distort={0.2}
                    speed={3}
                    roughness={0.1}
                    metalness={0.9}
                    emissive="#6366f1"
                    emissiveIntensity={0.3}
                />
            </mesh>
        </Float>
    )
}

/* ──────────────────────────────────────────────────────
   Spinning torus rings
   ────────────────────────────────────────────────────── */
function SpinRing({ radius, tube, speed, tiltX, tiltZ, color }: {
    radius: number; tube: number; speed: number; tiltX: number; tiltZ: number; color: string
}) {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        ref.current.rotation.x = tiltX + clock.getElapsedTime() * speed
        ref.current.rotation.z = tiltZ + clock.getElapsedTime() * speed * 0.5
    })

    return (
        <Torus ref={ref} args={[radius, tube, 16, 100]}>
            <meshStandardMaterial color={color} transparent opacity={0.15} wireframe />
        </Torus>
    )
}

function OrbScene() {
    return (
        <>
            <ambientLight intensity={0.3} />
            <pointLight position={[5, 5, 5]} intensity={0.6} color="#6366f1" />
            <pointLight position={[-3, -3, 5]} intensity={0.4} color="#22d3ee" />

            <Core />

            <SpinRing radius={1.2} tube={0.015} speed={0.3} tiltX={0.5} tiltZ={0} color="#6366f1" />
            <SpinRing radius={1.5} tube={0.01} speed={-0.2} tiltX={1.2} tiltZ={0.3} color="#22d3ee" />
            <SpinRing radius={1.8} tube={0.008} speed={0.15} tiltX={0.8} tiltZ={1.0} color="#f59e0b" />

            <DataStream radius={2} height={4} turns={4} color="#6366f1" speed={0.1} />
            <DataStream radius={2.3} height={3.5} turns={3} color="#22d3ee" speed={-0.08} />
            <DataStream radius={1.7} height={3} turns={5} color="#a855f7" speed={0.12} />
        </>
    )
}

export function DataOrb({ className = "" }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 0, 4.5], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} style={{ background: "transparent" }}>
                    <OrbScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
