"use client"

import { Suspense, useRef, useMemo, useCallback } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Instanced particle field — ambient depth-giving
   background for auth pages.
   ────────────────────────────────────────────────────── */
function Particles({ count = 300 }: { count?: number }) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])

    const particles = useMemo(() => {
        const temp = []
        for (let i = 0; i < count; i++) {
            temp.push({
                x: (Math.random() - 0.5) * 12,
                y: (Math.random() - 0.5) * 12,
                z: (Math.random() - 0.5) * 12,
                scale: Math.random() * 0.4 + 0.1,
                speedX: (Math.random() - 0.5) * 0.005,
                speedY: (Math.random() - 0.5) * 0.005,
                offset: Math.random() * Math.PI * 2,
            })
        }
        return temp
    }, [count])

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime()
        particles.forEach((p, i) => {
            dummy.position.set(
                p.x + Math.sin(t * 0.3 + p.offset) * 0.3,
                p.y + Math.cos(t * 0.2 + p.offset * 1.5) * 0.3,
                p.z + Math.sin(t * 0.15 + p.offset * 0.7) * 0.2,
            )
            dummy.scale.setScalar(p.scale * (0.8 + Math.sin(t + p.offset) * 0.2))
            dummy.updateMatrix()
            meshRef.current!.setMatrixAt(i, dummy.matrix)
        })
        meshRef.current.instanceMatrix.needsUpdate = true
    })

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
            <sphereGeometry args={[0.02, 8, 8]} />
            <meshBasicMaterial color="#6366f1" transparent opacity={0.5} />
        </instancedMesh>
    )
}

/* ──────────────────────────────────────────────────────
   Glowing interconnection lines between nearby particles
   ────────────────────────────────────────────────────── */
function ConnectionLines() {
    const lineRef = useRef<THREE.LineSegments>(null)

    const data = useMemo(() => {
        const points: number[] = []
        const n = 40
        const positions: [number, number, number][] = []

        for (let i = 0; i < n; i++) {
            positions.push([
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
                (Math.random() - 0.5) * 8,
            ])
        }

        for (let i = 0; i < n; i++) {
            for (let j = i + 1; j < n; j++) {
                const dx = positions[i][0] - positions[j][0]
                const dy = positions[i][1] - positions[j][1]
                const dz = positions[i][2] - positions[j][2]
                const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
                if (dist < 2.5) {
                    points.push(...positions[i], ...positions[j])
                }
            }
        }

        return new Float32Array(points)
    }, [])

    useFrame(({ clock }) => {
        if (!lineRef.current) return
        lineRef.current.rotation.y = clock.getElapsedTime() * 0.02
        lineRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.01) * 0.1
    })

    return (
        <lineSegments ref={lineRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={data.length / 3}
                    array={data}
                    itemSize={3}
                />
            </bufferGeometry>
            <lineBasicMaterial color="#818cf8" transparent opacity={0.08} />
        </lineSegments>
    )
}

function ParticleScene({ count }: { count?: number }) {
    return (
        <>
            <ambientLight intensity={0.2} />
            <Particles count={count} />
            <ConnectionLines />
        </>
    )
}

export function FloatingParticles({
    count = 300,
    className = "",
}: {
    count?: number
    className?: string
}) {
    return (
        <div className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 6], fov: 50 }}
                    dpr={[1, 1.5]}
                    gl={{ antialias: true, alpha: true }}
                    style={{ background: "transparent" }}
                >
                    <ParticleScene count={count} />
                </Canvas>
            </Suspense>
        </div>
    )
}
