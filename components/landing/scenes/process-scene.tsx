"use client"

import { useRef } from "react"
import { useFrame } from "@react-three/fiber"
import * as THREE from "three"

/**
 * Three thin floating panels arranged in depth, representing steps 1-2-3.
 * Subtle Z-axis shift on scroll and slow drift.
 */
export function ProcessSceneInner({ progress }: { progress: number }) {
  const groupRef = useRef<THREE.Group>(null)
  const panel1 = useRef<THREE.Mesh>(null)
  const panel2 = useRef<THREE.Mesh>(null)
  const panel3 = useRef<THREE.Mesh>(null)

  useFrame(({ clock }) => {
    if (!groupRef.current) return
    const t = clock.getElapsedTime()

    // Very slow rotation
    groupRef.current.rotation.y = Math.sin(t * 0.05) * 0.08
    groupRef.current.rotation.x = Math.sin(t * 0.03) * 0.03

    // Scroll-driven Z separation for each panel
    const scrollOffset = (progress - 0.5) * 1.2

    if (panel1.current) {
      panel1.current.position.z = -0.6 + scrollOffset * 0.3
      panel1.current.position.y = Math.sin(t * 0.1) * 0.04
    }
    if (panel2.current) {
      panel2.current.position.z = 0 + scrollOffset * 0.15
      panel2.current.position.y = Math.sin(t * 0.1 + 1) * 0.04
    }
    if (panel3.current) {
      panel3.current.position.z = 0.6 - scrollOffset * 0.3
      panel3.current.position.y = Math.sin(t * 0.1 + 2) * 0.04
    }
  })

  return (
    <group ref={groupRef} position={[-2, 0, 0]}>
      {/* Panel 1 - back */}
      <mesh ref={panel1} position={[-0.6, 0.3, -0.6]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial
          color="#334155"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>
      {/* Panel 1 border */}
      <lineLoop position={[-0.6, 0.3, -0.59]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={4}
            array={new Float32Array([
              -0.8, -0.45, 0,
              0.8, -0.45, 0,
              0.8, 0.45, 0,
              -0.8, 0.45, 0,
            ])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#334155" transparent opacity={0.1} />
      </lineLoop>

      {/* Panel 2 - middle */}
      <mesh ref={panel2} position={[0, 0, 0]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial
          color="#334155"
          transparent
          opacity={0.08}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineLoop position={[0, 0, 0.01]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={4}
            array={new Float32Array([
              -0.8, -0.45, 0,
              0.8, -0.45, 0,
              0.8, 0.45, 0,
              -0.8, 0.45, 0,
            ])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#334155" transparent opacity={0.14} />
      </lineLoop>

      {/* Panel 3 - front */}
      <mesh ref={panel3} position={[0.6, -0.3, 0.6]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial
          color="#334155"
          transparent
          opacity={0.1}
          side={THREE.DoubleSide}
        />
      </mesh>
      <lineLoop position={[0.6, -0.3, 0.61]}>
        <bufferGeometry>
          <bufferAttribute
            attach="attributes-position"
            count={4}
            array={new Float32Array([
              -0.8, -0.45, 0,
              0.8, -0.45, 0,
              0.8, 0.45, 0,
              -0.8, 0.45, 0,
            ])}
            itemSize={3}
          />
        </bufferGeometry>
        <lineBasicMaterial color="#334155" transparent opacity={0.18} />
      </lineLoop>
    </group>
  )
}
