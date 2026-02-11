"use client"

import { useRef, useMemo } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

/**
 * Minimal 3D bar chart representing financial modeling.
 * Thin bars in neutral slate, slight height variation, subtle scroll reaction.
 */
export function PricingSceneInner({ progress }: { progress: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])

  const bars = useMemo(() => {
    const data: { x: number; z: number; baseHeight: number }[] = []
    let seed = 77
    function sr() {
      seed = (seed * 16807) % 2147483647
      return (seed - 1) / 2147483646
    }
    const cols = 7
    const rows = 4
    for (let c = 0; c < cols; c++) {
      for (let r = 0; r < rows; r++) {
        data.push({
          x: (c - (cols - 1) / 2) * 0.35,
          z: (r - (rows - 1) / 2) * 0.35,
          baseHeight: 0.3 + sr() * 1.2,
        })
      }
    }
    return data
  }, [])

  useFrame(({ clock }) => {
    if (!groupRef.current || !meshRef.current) return
    const t = clock.getElapsedTime()

    groupRef.current.rotation.y = -0.4 + Math.sin(t * 0.04) * 0.06
    groupRef.current.rotation.x = -0.3

    for (let i = 0; i < bars.length; i++) {
      const bar = bars[i]
      // Bars react subtly to scroll
      const scrollFactor = 0.7 + progress * 0.6
      const h = bar.baseHeight * scrollFactor + Math.sin(t * 0.12 + i * 0.5) * 0.03
      dummy.position.set(bar.x, h / 2, bar.z)
      dummy.scale.set(0.12, h, 0.12)
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <group ref={groupRef} position={[2.4, -0.3, 0]}>
      <instancedMesh ref={meshRef} args={[undefined, undefined, bars.length]}>
        <boxGeometry args={[1, 1, 1]} />
        <meshBasicMaterial color="#334155" transparent opacity={0.12} />
      </instancedMesh>
    </group>
  )
}
