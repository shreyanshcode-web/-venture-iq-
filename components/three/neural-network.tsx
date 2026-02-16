"use client"

import { Suspense, useRef, useMemo, useEffect, useState, useCallback } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

/* ──────────────────────────────────────────────────────
   Color palette — grayscale + slate blue
   ────────────────────────────────────────────────────── */
const COLORS = {
    nodeIdle: "#64748b",
    nodePulse: "#94a3b8",
    connection: "#475569",
    glow: "#94a3b8",
}

/* ──────────────────────────────────────────────────────
   Neural network node positions — 4 layers
   ────────────────────────────────────────────────────── */
function generateLayers(): { nodes: THREE.Vector3[]; edges: [number, number][] } {
    const layers = [4, 6, 6, 3]
    const layerSpacing = 2.2
    const nodes: THREE.Vector3[] = []
    const edges: [number, number][] = []

    let idx = 0
    const layerIndices: number[][] = []

    for (let l = 0; l < layers.length; l++) {
        const count = layers[l]
        const x = (l - (layers.length - 1) / 2) * layerSpacing
        const indices: number[] = []
        for (let n = 0; n < count; n++) {
            const y = (n - (count - 1) / 2) * 1.0
            nodes.push(new THREE.Vector3(x, y, 0))
            indices.push(idx++)
        }
        layerIndices.push(indices)
    }

    // Connect adjacent layers
    for (let l = 0; l < layerIndices.length - 1; l++) {
        for (const from of layerIndices[l]) {
            for (const to of layerIndices[l + 1]) {
                edges.push([from, to])
            }
        }
    }

    return { nodes, edges }
}

/* ──────────────────────────────────────────────────────
   Neural nodes — instanced spheres with pulse animation
   ────────────────────────────────────────────────────── */
function NeuralNodes({
    nodes,
    isPulsing,
}: {
    nodes: THREE.Vector3[]
    isPulsing: boolean
}) {
    const meshRef = useRef<THREE.InstancedMesh>(null)
    const dummy = useMemo(() => new THREE.Object3D(), [])
    const colorArr = useMemo(() => {
        const c = new Float32Array(nodes.length * 3)
        const base = new THREE.Color(COLORS.nodeIdle)
        for (let i = 0; i < nodes.length; i++) {
            c[i * 3] = base.r
            c[i * 3 + 1] = base.g
            c[i * 3 + 2] = base.b
        }
        return c
    }, [nodes.length])

    useFrame(({ clock }) => {
        if (!meshRef.current) return
        const t = clock.getElapsedTime()
        const baseColor = new THREE.Color(COLORS.nodeIdle)
        const pulseColor = new THREE.Color(COLORS.nodePulse)

        for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i]
            const breathe = Math.sin(t * 0.5 + i * 0.4) * 0.03
            dummy.position.set(
                n.x + Math.sin(t * 0.2 + i * 0.5) * 0.02,
                n.y + breathe,
                n.z,
            )

            let scale = 0.08
            if (isPulsing) {
                const wave = Math.sin(t * 4 + i * 0.6)
                scale = 0.08 + Math.max(0, wave) * 0.06
                const mix = Math.max(0, wave)
                const mixed = baseColor.clone().lerp(pulseColor, mix)
                colorArr[i * 3] = mixed.r
                colorArr[i * 3 + 1] = mixed.g
                colorArr[i * 3 + 2] = mixed.b
            } else {
                colorArr[i * 3] = baseColor.r
                colorArr[i * 3 + 1] = baseColor.g
                colorArr[i * 3 + 2] = baseColor.b
            }

            dummy.scale.setScalar(scale)
            dummy.updateMatrix()
            meshRef.current.setMatrixAt(i, dummy.matrix)
        }
        meshRef.current.instanceMatrix.needsUpdate = true

        const geo = meshRef.current.geometry
        const attr = geo.getAttribute("color")
        if (attr) {
            ; (attr as THREE.BufferAttribute).set(colorArr)
            attr.needsUpdate = true
        }
    })

    return (
        <instancedMesh ref={meshRef} args={[undefined, undefined, nodes.length]}>
            <sphereGeometry args={[1, 12, 12]}>
                <instancedBufferAttribute
                    attach="attributes-color"
                    args={[colorArr, 3]}
                />
            </sphereGeometry>
            <meshStandardMaterial
                vertexColors
                transparent
                opacity={0.85}
                roughness={0.4}
                metalness={0.6}
            />
        </instancedMesh>
    )
}

/* ──────────────────────────────────────────────────────
   Neural connections — lines between layers
   ────────────────────────────────────────────────────── */
function NeuralConnections({
    nodes,
    edges,
    isPulsing,
}: {
    nodes: THREE.Vector3[]
    edges: [number, number][]
    isPulsing: boolean
}) {
    const lineRef = useRef<THREE.LineSegments>(null)

    const positions = useMemo(() => {
        const pts: number[] = []
        for (const [a, b] of edges) {
            pts.push(nodes[a].x, nodes[a].y, nodes[a].z)
            pts.push(nodes[b].x, nodes[b].y, nodes[b].z)
        }
        return new Float32Array(pts)
    }, [nodes, edges])

    useFrame(({ clock }) => {
        if (!lineRef.current) return
        const mat = lineRef.current.material as THREE.LineBasicMaterial
        if (isPulsing) {
            mat.opacity = 0.12 + Math.sin(clock.getElapsedTime() * 3) * 0.06
        } else {
            mat.opacity = 0.1
        }
    })

    return (
        <lineSegments ref={lineRef}>
            <bufferGeometry>
                <bufferAttribute
                    attach="attributes-position"
                    count={positions.length / 3}
                    array={positions}
                    itemSize={3}
                />
            </bufferGeometry>
            <lineBasicMaterial color={COLORS.connection} transparent opacity={0.1} />
        </lineSegments>
    )
}

/* ──────────────────────────────────────────────────────
   Scene
   ────────────────────────────────────────────────────── */
function NeuralScene({ isPulsing }: { isPulsing: boolean }) {
    const groupRef = useRef<THREE.Group>(null)
    const { nodes, edges } = useMemo(() => generateLayers(), [])

    useFrame(({ clock }) => {
        if (!groupRef.current) return
        groupRef.current.rotation.y = Math.sin(clock.getElapsedTime() * 0.1) * 0.15
        groupRef.current.rotation.x = Math.sin(clock.getElapsedTime() * 0.08) * 0.05
    })

    return (
        <group ref={groupRef}>
            <ambientLight intensity={0.4} color="#cbd5e1" />
            <directionalLight position={[4, 4, 6]} intensity={0.25} color="#e2e8f0" />
            <pointLight position={[0, 0, 3]} intensity={0.15} color={COLORS.glow} />

            <NeuralNodes nodes={nodes} isPulsing={isPulsing} />
            <NeuralConnections nodes={nodes} edges={edges} isPulsing={isPulsing} />
        </group>
    )
}

/* ──────────────────────────────────────────────────────
   Export — accepts isPulsing prop from parent
   ────────────────────────────────────────────────────── */
export function NeuralNetwork({
    isPulsing = false,
    className = "",
}: {
    isPulsing?: boolean
    className?: string
}) {
    return (
        <div className={`h-full w-full ${className}`} aria-hidden="true">
            <Suspense fallback={null}>
                <Canvas
                    camera={{ position: [0, 0, 8], fov: 40 }}
                    dpr={[1, 1.5]}
                    gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
                    style={{ background: "transparent" }}
                >
                    <NeuralScene isPulsing={isPulsing} />
                </Canvas>
            </Suspense>
        </div>
    )
}
