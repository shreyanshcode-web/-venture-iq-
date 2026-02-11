"use client"

import { useEffect, useRef, useState } from "react"

/**
 * Tracks how far a section has scrolled through the viewport.
 * Returns a ref to attach to the section container and a progress value (0-1).
 * 0 = section just entering viewport from bottom, 1 = section fully past top.
 */
export function useSectionScroll() {
  const ref = useRef<HTMLDivElement>(null)
  const [progress, setProgress] = useState(0)
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    const el = ref.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting)
      },
      { threshold: 0, rootMargin: "100px" },
    )
    observer.observe(el)

    function onScroll() {
      if (!el) return
      const rect = el.getBoundingClientRect()
      const windowHeight = window.innerHeight
      // progress: 0 when bottom of section enters viewport, 1 when top of section exits
      const raw = (windowHeight - rect.top) / (windowHeight + rect.height)
      setProgress(Math.max(0, Math.min(1, raw)))
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    onScroll()

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", onScroll)
    }
  }, [])

  return { ref, progress, isVisible }
}
