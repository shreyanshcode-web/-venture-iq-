"use client"

import { useCallback } from "react"

import { Suspense, useRef, useMemo, useEffect } from "react"
import { Canvas, useFrame } from "@react-three/fiber"
import * as THREE from "three"

// Generate a deterministic network of nodes and edges
function generateNetwork() {
  const nodes: [number, number, number][] = []
  const edges: [number, number][] = []

  // Seed-based pseudo-random for consistency
  let seed = 42
  function seededRandom() {
    seed = (seed * 16807) % 2147483647
    return (seed - 1) / 2147483646
  }

  // Create nodes in a roughly spherical distribution
  const nodeCount = 60
  for (let i = 0; i < nodeCount; i++) {
    const theta = seededRandom() * Math.PI * 2
    const phi = Math.acos(2 * seededRandom() - 1)
    const r = 2.2 + seededRandom() * 1.4

    const x = r * Math.sin(phi) * Math.cos(theta)
    const y = r * Math.sin(phi) * Math.sin(theta)
    const z = r * Math.cos(phi)
    nodes.push([x, y, z])
  }

  // Connect nearby nodes
  for (let i = 0; i < nodeCount; i++) {
    for (let j = i + 1; j < nodeCount; j++) {
      const dx = nodes[i][0] - nodes[j][0]
      const dy = nodes[i][1] - nodes[j][1]
      const dz = nodes[i][2] - nodes[j][2]
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz)
      if (dist < 2.0 && seededRandom() > 0.3) {
        edges.push([i, j])
      }
    }
  }

  return { nodes, edges }
}

function Nodes({ nodes }: { nodes: [number, number, number][] }) {
  const meshRef = useRef<THREE.InstancedMesh>(null)
  const dummy = useMemo(() => new THREE.Object3D(), [])
  const basePositions = useMemo(() => nodes.map((n) => [...n]), [nodes])
  const offsets = useMemo(
    () => nodes.map(() => Math.random() * Math.PI * 2),
    [nodes],
  )

  useFrame(({ clock }) => {
    if (!meshRef.current) return
    const t = clock.getElapsedTime()
    for (let i = 0; i < nodes.length; i++) {
      const offset = offsets[i]
      dummy.position.set(
        basePositions[i][0] + Math.sin(t * 0.15 + offset) * 0.08,
        basePositions[i][1] + Math.cos(t * 0.12 + offset * 1.3) * 0.08,
        basePositions[i][2] + Math.sin(t * 0.1 + offset * 0.7) * 0.06,
      )
      dummy.updateMatrix()
      meshRef.current.setMatrixAt(i, dummy.matrix)
    }
    meshRef.current.instanceMatrix.needsUpdate = true
  })

  return (
    <instancedMesh ref={meshRef} args={[undefined, undefined, nodes.length]}>
      <sphereGeometry args={[0.035, 8, 8]} />
      <meshBasicMaterial color="#64748b" transparent opacity={0.7} />
    </instancedMesh>
  )
}

function Edges({
  nodes,
  edges,
}: {
  nodes: [number, number, number][]
  edges: [number, number][]
}) {
  const lineRef = useRef<THREE.LineSegments>(null)

  const basePositions = useMemo(() => {
    const positions: number[] = []
    for (const [a, b] of edges) {
      positions.push(...nodes[a], ...nodes[b])
    }
    return new Float32Array(positions)
  }, [nodes, edges])

  const offsets = useMemo(
    () => nodes.map(() => Math.random() * Math.PI * 2),
    [nodes],
  )

  useFrame(({ clock }) => {
    if (!lineRef.current) return
    const geo = lineRef.current.geometry
    const pos = geo.attributes.position
    const t = clock.getElapsedTime()

    let idx = 0
    for (const [a, b] of edges) {
      const oA = offsets[a]
      const oB = offsets[b]

      pos.setXYZ(
        idx,
        nodes[a][0] + Math.sin(t * 0.15 + oA) * 0.08,
        nodes[a][1] + Math.cos(t * 0.12 + oA * 1.3) * 0.08,
        nodes[a][2] + Math.sin(t * 0.1 + oA * 0.7) * 0.06,
      )
      idx++
      pos.setXYZ(
        idx,
        nodes[b][0] + Math.sin(t * 0.15 + oB) * 0.08,
        nodes[b][1] + Math.cos(t * 0.12 + oB * 1.3) * 0.08,
        nodes[b][2] + Math.sin(t * 0.1 + oB * 0.7) * 0.06,
      )
      idx++
    }
    pos.needsUpdate = true
  })

  return (
    <lineSegments ref={lineRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={edges.length * 2}
          array={basePositions}
          itemSize={3}
        />
      </bufferGeometry>
      <lineBasicMaterial color="#94a3b8" transparent opacity={0.18} />
    </lineSegments>
  )
}

function NetworkScene() {
  const groupRef = useRef<THREE.Group>(null)
  const { nodes, edges } = useMemo(() => generateNetwork(), [])
  const mouse = useRef({ x: 0, y: 0 })
  const baseRotation = useRef({ x: 0, y: 0 })

  useEffect(() => {
    function onMouseMove(e: MouseEvent) {
      mouse.current.x = (e.clientX / window.innerWidth - 0.5) * 2
      mouse.current.y = (e.clientY / window.innerHeight - 0.5) * 2
    }
    window.addEventListener("mousemove", onMouseMove)
    return () => window.removeEventListener("mousemove", onMouseMove)
  }, [])

  useFrame(() => {
    if (!groupRef.current) return
    // Slow base rotation
    baseRotation.current.y += 0.0008
    baseRotation.current.x += 0.0003

    // Combine base rotation with subtle mouse parallax
    const targetX = baseRotation.current.x + mouse.current.y * 0.12
    const targetY = baseRotation.current.y + mouse.current.x * 0.12

    groupRef.current.rotation.x +=
      (targetX - groupRef.current.rotation.x) * 0.03
    groupRef.current.rotation.y +=
      (targetY - groupRef.current.rotation.y) * 0.03
  })

  return (
    <group ref={groupRef}>
      <Nodes nodes={nodes} />
      <Edges nodes={nodes} edges={edges} />
    </group>
  )
}

export function NetworkGraph() {
  return (
    <div
      className="h-full w-full"
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Canvas
          camera={{ position: [0, 0, 6.5], fov: 45 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          style={{ background: "transparent" }}
        >
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={0.2} />
          <NetworkScene />
        </Canvas>
      </Suspense>
    </div>
  )
}
