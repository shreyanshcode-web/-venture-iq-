"use client"

import { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

/**
 * Thin 3D grid floor with slight perspective and very slow movement.
 * Represents structured data / connectivity.
 */
export function ContactSceneInner({ progress }: { progress: number }) {
  const groupRef = useRef<THREE.Group>(null)

  const gridPositions = useMemo(() => {
    const positions: number[] = []
    const size = 6
    const divisions = 12
    const step = size / divisions
    const half = size / 2

    // Horizontal lines
    for (let i = 0; i <= divisions; i++) {
      const z = -half + i * step
      positions.push(-half, 0, z, half, 0, z)
    }
    // Vertical lines
    for (let i = 0; i <= divisions; i++) {
      const x = -half + i * step
      positions.push(x, 0, -half, x, 0, half)
    }
    return new Float32Array(positions)
  }, [])

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()
    groupRef.current.rotation.x = -0.65 + Math.sin(t * 0.02) * 0.02
    groupRef.current.rotation.z = t * 0.008
    // Subtle scroll-driven Y shift
    groupRef.current.position.y = -1 + (progress - 0.5) * 0.3
  })

  return (
    <group ref={groupRef} position={[0, -0.5, 0]}>
      <lineSegments>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={gridPositions.length / 3}
            array={gridPositions}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#334155" transparent opacity={0.08} />
      </lineSegments>
    </group>
  )
}
