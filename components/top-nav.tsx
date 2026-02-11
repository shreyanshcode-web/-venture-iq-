"use client"

import { cn } from "@/lib/utils"
import { useState } from "react"

const navItems = [
  { label: "Dashboard", href: "#" },
  { label: "Risk Analysis", href: "#" },
  { label: "Simulations", href: "#" },
  { label: "Reports", href: "#" },
]

export function TopNav() {
  const [active, setActive] = useState("Dashboard")

  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-6">
        <div className="flex items-center gap-8">
          <span className="text-lg font-bold tracking-tight text-foreground">
            VentureIQ
          </span>
          <nav className="hidden items-center gap-1 md:flex" role="navigation" aria-label="Main navigation">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => setActive(item.label)}
                className={cn(
                  "relative px-3 py-1.5 text-sm font-medium transition-colors",
                  active === item.label
                    ? "text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                {active === item.label && (
                  <span className="absolute inset-x-0 -bottom-[17px] h-px bg-foreground" />
                )}
              </button>
            ))}
          </nav>
        </div>
        <div
          className="flex h-8 w-8 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground"
          aria-label="User profile"
          role="button"
          tabIndex={0}
        >
          JD
        </div>
      </div>
    </header>
  )
}
