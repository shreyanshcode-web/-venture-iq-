import Link from "next/link"
import { Button } from "@/components/ui/button"

export function LandingNav() {
  return (
    <header className="border-b border-border bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Link
          href="/"
          className="text-lg font-bold tracking-tight text-foreground"
        >
          VentureIQ
        </Link>
        <nav
          className="hidden items-center gap-8 md:flex"
          role="navigation"
          aria-label="Main navigation"
        >
          <a
            href="#features"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Features
          </a>
          <a
            href="#how-it-works"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            How It Works
          </a>
          <a
            href="#enterprise"
            className="text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            Enterprise
          </a>
        </nav>
        <div className="flex items-center gap-3">
          <Link href="/dashboard">
            <Button variant="ghost" size="sm">
              View Demo
            </Button>
          </Link>
          <Link href="/dashboard">
            <Button size="sm">Get Started</Button>
          </Link>
        </div>
      </div>
    </header>
  )
}
