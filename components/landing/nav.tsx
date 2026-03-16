"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import { useEffect, useState } from "react"
import { cn } from "@/lib/utils"

export function LandingNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20)
    }
    window.addEventListener("scroll", handleScroll)
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 ease-in-out border-b border-transparent",
        scrolled
          ? "bg-background/80 backdrop-blur-md border-border/40 py-2"
          : "bg-transparent py-4"
      )}
    >
      <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between px-6 md:px-8 lg:px-12">
        {/* Left: Logo */}
        <Link
          href="/"
          className="flex items-center gap-2 group"
        >
          <div className="relative flex h-6 w-6 items-center justify-center rounded bg-foreground text-background font-bold text-xs shadow-sm transition-transform group-hover:scale-105">
            V
          </div>
          <span className="text-base font-semibold tracking-tight text-foreground/90 group-hover:text-foreground transition-colors">
            VentureIQ
          </span>
        </Link>

        {/* Center: Navigation */}
        <nav
          className="hidden items-center gap-8 md:flex"
          role="navigation"
          aria-label="Main navigation"
        >
          {["Features", "AI Validator", "Pricing", "Contact"].map((item) => (
            <a
              key={item}
              href={`#${item.toLowerCase().replace(" ", "-")}`}
              className="text-sm font-medium text-muted-foreground/80 transition-colors hover:text-foreground hover:scale-105"
            >
              {item}
            </a>
          ))}
        </nav>

        {/* Right: Actions */}
        <div className="flex items-center gap-3">
          <Link href="/login">
            <Button
              variant="ghost"
              size="sm"
              className="h-8 px-4 text-xs font-medium text-muted-foreground hover:text-foreground hover:bg-transparent"
            >
              Log in
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button
              size="sm"
              className="h-8 px-4 text-xs font-medium bg-foreground text-background hover:bg-foreground/90 shadow-sm transition-all hover:shadow-md"
            >
              Get Started
            </Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
