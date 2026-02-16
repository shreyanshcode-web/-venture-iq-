import Link from "next/link"
import { Button } from "@/components/ui/button"
import { ProbabilitySphere } from "@/components/three/probability-sphere"

export function Hero() {
  return (
    <section className="relative overflow-hidden py-20 md:py-28">
      {/* 3D probability sphere — full background */}
      <div className="pointer-events-none absolute inset-0 opacity-40">
        <ProbabilitySphere />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="flex flex-col items-start gap-12 lg:flex-row lg:items-center lg:gap-16">
          {/* Left content */}
          <div className="flex-1">
            <h1 className="text-balance text-4xl font-bold leading-tight tracking-tight text-foreground md:text-5xl lg:text-[3.25rem]">
              Make Startup Decisions with Probabilistic Intelligence.
            </h1>
            <p className="mt-5 max-w-lg text-pretty text-base leading-relaxed text-muted-foreground md:text-lg">
              VentureIQ analyzes your idea, simulates risk, and predicts
              survival probability before you invest time or capital.
            </p>
            <div className="mt-8 flex items-center gap-4">
              <Link href="/dashboard">
                <Button size="lg">Analyze Your Idea</Button>
              </Link>
              <Link href="/dashboard">
                <Button
                  variant="ghost"
                  size="lg"
                  className="text-muted-foreground"
                >
                  View Demo
                </Button>
              </Link>
            </div>
            <p className="mt-6 text-sm text-muted-foreground">
              Built for founders, incubators, and early-stage investors.
            </p>
          </div>

          {/* Right — 3D sphere focal point */}
          <div className="hidden w-full max-w-md flex-shrink-0 lg:block lg:max-w-sm xl:max-w-md">
            <div className="aspect-square">
              <ProbabilitySphere />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
