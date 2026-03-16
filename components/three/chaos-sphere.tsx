"use client"

import { Suspense, useRef, useMemo } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import { Float, Sphere } from "@react-three/drei"
import * as THREE from "three"

function ChaoticParticles({ count = 60 }: { count?: number }) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])

    // Random initial orbits
    const particles = useMemo(() => {
        return new Array(count).fill(0).map(() => ({
            radius: 1.5 + Math.random() * 1.5,
            speed: 0.5 + Math.random() * 1.5,
            orbitAxis: new THREE.Vector3(
                Math.random() - 0.5,
                Math.random() - 0.5,
                Math.random() - 0.5
            ).normalize(),
            offset: Math.random() * Math.PI * 2,
            scale: 0.05 + Math.random() * 0.1,
            color: Math.random() > 0.5 ? "#ef4444" : "#f59e0b" // Red or Amber
        }))
    }, [count])

    // Create a color attribute buffer
    const colors = useMemo(() => {
        const colorArray = new Float32Array(count * 3)
        const c1 = new THREE.Color("#ef4444")
        const c2 = new THREE.Color("#f59e0b")

        for (let i = 0; i < count; i++) {
            const c = particles[i].color === "#ef4444" ? c1 : c2
            colorArray[i * 3] = c.r
            colorArray[i * 3 + 1] = c.g
            colorArray[i * 3 + 2] = c.b
        }
        return colorArray
    }, [count, particles])

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime()

        particles.forEach((p, i) => {
            // Orbit logic using axis-angle rotation
            const angle = t * p.speed + p.offset
            const position = new THREE.Vector3(p.radius, 0, 0)
            position.applyAxisAngle(p.orbitAxis, angle)

            dummy.position.copy(position)
            dummy.scale.setScalar(p.scale)
            dummy.updateMatrix()
            meshRef.current!.setMatrixAt(i, dummy.matrix)
        })
        meshRef.current.instanceMatrix.needsUpdate = true
    })

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, count]}>
            <sphereGeometry args={[1, 8, 8]}>
                <instancedBufferAttribute
                    attach="attributes-color"
                    args={[colors, 3]}
                />
            </sphereGeometry>
            <meshBasicMaterial vertexColors toneMapped={false} />
        </instancedMesh>
    )
}

function CoreEmitter() {
    return (
        <Float speed={5} rotationIntensity={1} floatIntensity={0.5}>
            <Sphere args={[0.8, 16, 16]}>
                <meshStandardMaterial
                    color="#ef4444"
                    emissive="#ef4444"
                    emissiveIntensity={2}
                    wireframe
                    transparent
                    opacity={0.3}
                />
            </Sphere>
            <Sphere args={[0.4, 16, 16]}>
                <meshStandardMaterial
                    color="#f59e0b"
                    emissive="#f59e0b"
                    emissiveIntensity={3}
                />
            </Sphere>
        </Float>
    )
}

function ChaosScene() {
    return (
        <>
            <ambientLight intensity={0.2} />
            <pointLight position={[0, 0, 0]} intensity={1} color="#f59e0b" distance={5} />
            <CoreEmitter />
            <ChaoticParticles />
        </>
    )
}

export function ChaosSphere({ className = "" }: { className?: string }) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 5], fov: 45 }}
                    dpr={[1, 2]}
                    gl={{ antialias: true, alpha: true }}
                    style={{ background: "transparent" }}
                >
                    <ChaosScene />
                </Canvas>
            </Suspense>
        </div>
    )
}
