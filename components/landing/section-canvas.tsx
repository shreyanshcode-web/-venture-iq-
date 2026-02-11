"use client"

import { Suspense } from "react"
import { Canvas } from "@react-three/fiber"

interface SectionCanvasProps {
  children: React.ReactNode
  className?: string
}

/**
 * Lightweight Canvas wrapper for section-level 3D backgrounds.
 * Positioned absolutely behind content with low opacity.
 */
export function SectionCanvas({ children, className = "" }: SectionCanvasProps) {
  return (
    <div
      className={`pointer-events-none absolute inset-0 ${className}`}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <Canvas
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true }}
          style={{ background: "transparent" }}
          camera={{ position: [0, 0, 5], fov: 45 }}
        >
          <ambientLight intensity={0.4} />
          <directionalLight position={[5, 5, 5]} intensity={0.15} />
          {children}
        </Canvas>
      </Suspense>
    </div>
  )
}
