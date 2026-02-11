"use client"

import { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

/**
 * Small floating nodes connected by lines representing a communication/support network.
 * Very calm, low opacity, slight drift.
 */
export function SupportSceneInner({ progress }: { progress: number }) {
  const groupRef = useRef<THREE.Group>(null)

  const { nodes, edges } = useMemo(() => {
    const n: [number, number, number][] = []
    const e: [number, number][] = []
    let seed = 200
    function sr() {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    // Smaller, tighter cluster
    const count = 12
    for (let i = 0; i < count; i++) {
      const theta = sr() * Math.PI * 2
      const phi = Math.acos(2 * sr() - 1)
      const r = 0.6 + sr() * 0.6
      n.push([
        r * Math.sin(phi) * Math.cos(theta),
        r * Math.sin(phi) * Math.sin(theta),
        r * Math.cos(phi),
      ])
    }
    for (let i = 0; i < count; i++) {
      for (let j = i + 1; j < count; j++) {
        const dx = n[i][0] - n[j][0]
        const dy = n[i][1] - n[j][1]
        const dz = n[i][2] - n[j][2]
        const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
        if (dist < 1.0 && sr() > 0.35) {
          e.push([i, j])
        }
      }
    }
    return { nodes: n, edges: e }
  }, [])

  const linePositions = useMemo(() => {
    const positions: number[] = []
    for (const [a, b] of edges) {
      positions.push(...nodes[a], ...nodes[b])
    }
    return new Float32Array(positions)
  }, [nodes, edges])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.rotation.y = t * 0.03
    groupRef.current.rotation.x = Math.sin(t * 0.02) * 0.05
    groupRef.current.position.y = Math.sin(t * 0.06) * 0.08
    groupRef.current.position.z = (progress - 0.5) * -0.4
  })

  return (
    <group ref={groupRef} position={[-2.2, 0, 0]}>
      {nodes.map((pos, i) => (
        <mesh key={i} position={pos}>
          <sphereGeometry args={[0.02, 6, 6]} />
          <meshBasicMaterial color="#0F172A" transparent opacity={0.3} />
        </mesh>
      ))}
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={edges.length * 2}
            array={linePositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#0F172A" transparent opacity={0.1} />
      </lineSegments>
    </group>
  )
}
