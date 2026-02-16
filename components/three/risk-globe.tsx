"use client"

import { Suspense, useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, MeshDistortMaterial, Sphere, Trail } from "@react-three/drei"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Orbiting risk indicator — a glowing sphere on an
   elliptical orbit around the central globe.
   ────────────────────────────────────────────────────── */
function RiskOrbit({
    radius,
    speed,
    color,
    size = 0.06,
    offsetAngle = 0,
    tilt = 0,
}: {
    radius: number
    speed: number
    color: string
    size?: number
    offsetAngle?: number
    tilt?: number
}) {
    const ref = useRef<THREE.Mesh>(null)

    useFrame(({ clock }) => {
        if (!ref.current) return
        const t = clock.getElapsedTime() * speed + offsetAngle
        ref.current.position.set(
            Math.cos(t) * radius,
            Math.sin(t) * radius * Math.sin(tilt),
            Math.sin(t) * radius * Math.cos(tilt),
        )
    })

    return (
        <Trail width={1.5} length={8} color={new THREE.Color(color)} attenuation={(t) => t * t}>
            <mesh ref={ref}>
                <sphereGeometry args={[size, 16, 16]} />
                <meshStandardMaterial color={color} emissive={color} emissiveIntensity={2} toneMapped={false} />
            </mesh>
        </Trail>
    )
}

/* ──────────────────────────────────────────────────────
   Wireframe ring — glowing circular orbit line
   ────────────────────────────────────────────────────── */
function OrbitRing({ radius, tilt, color }: { radius: number; tilt: number; color: string }) {
    const points = useMemo(() => {
        const pts: THREE.Vector3[] = []
        for (let i = 0; i <= 128; i++) {
            const angle = (i / 128) * Math.PI * 2
            pts.push(
                new THREE.Vector3(
                    Math.cos(angle) * radius,
                    Math.sin(angle) * radius * Math.sin(tilt),
                    Math.sin(angle) * radius * Math.cos(tilt),
                ),
            )
        }
        return pts
    }, [radius, tilt])

    const geometry = useMemo(() => new THREE.BufferGeometry().setFromPoints(points), [points])

    return (
        <line>
            <bufferGeometry attach="geometry" {...geometry} />
            <lineBasicMaterial color={color} transparent opacity={0.15} />
        </line>
    )
}

/* ──────────────────────────────────────────────────────
   Central distorted sphere — the "Risk Globe"
   ────────────────────────────────────────────────────── */
function Globe({ riskLevel = 50 }: { riskLevel?: number }) {
    const meshRef = useRef<THREE.Mesh>(null)
    const distort = THREE.MathUtils.mapLinear(riskLevel, 0, 100, 0.15, 0.55)
    const hue = THREE.MathUtils.mapLinear(riskLevel, 0, 100, 0.35, 0.0) // green → red

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        meshRef.current.rotation.y = clock.getElapsedTime() * 0.08
        meshRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.05) * 0.1
    })

    return (
        <Float speed={1.5} rotationIntensity={0.3} floatIntensity={0.5}>
            <Sphere ref={meshRef} args={[1, 64, 64]}>
                <MeshDistortMaterial
                    color={new THREE.Color().setHSL(hue, 0.6, 0.5)}
                    distort={distort}
                    speed={2.5}
                    roughness={0.2}
                    metalness={0.8}
                    transparent
                    opacity={0.85}
                />
            </Sphere>
        </Float>
    )
}

/* ──────────────────────────────────────────────────────
   Full scene
   ────────────────────────────────────────────────────── */
function GlobeScene({ riskLevel = 50 }: { riskLevel?: number }) {
    return (
        <>
            <ambientLight intensity={0.3} />
            <pointLight position={[5, 5, 5]} intensity={0.8} color="#6366f1" />
            <pointLight position={[-5, -3, 3]} intensity={0.4} color="#22d3ee" />

            <Globe riskLevel={riskLevel} />

            {/* Orbit rings */}
            <OrbitRing radius={1.8} tilt={0.3} color="#6366f1" />
            <OrbitRing radius={2.2} tilt={1.0} color="#22d3ee" />
            <OrbitRing radius={2.6} tilt={0.7} color="#f59e0b" />

            {/* Risk indicator orbiters */}
            <RiskOrbit radius={1.8} speed={0.5} color="#6366f1" size={0.07} offsetAngle={0} tilt={0.3} />
            <RiskOrbit radius={2.2} speed={0.35} color="#22d3ee" size={0.06} offsetAngle={2} tilt={1.0} />
            <RiskOrbit radius={2.6} speed={0.25} color="#f59e0b" size={0.05} offsetAngle={4} tilt={0.7} />
            <RiskOrbit radius={1.8} speed={0.45} color="#ef4444" size={0.05} offsetAngle={3.5} tilt={0.3} />
            <RiskOrbit radius={2.2} speed={0.3} color="#10b981" size={0.06} offsetAngle={5} tilt={1.0} />
        </>
    )
}

export function RiskGlobe({ riskLevel = 50, className = "" }: { riskLevel?: number; className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas camera={{ position: [0, 0, 5], fov: 45 }} dpr={[1, 2]} gl={{ antialias: true, alpha: true }} style={{ background: "transparent" }}>
                    <GlobeScene riskLevel={riskLevel} />
                </Canvas>
            </Suspense>
        </div>
    )
}
