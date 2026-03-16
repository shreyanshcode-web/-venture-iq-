import Link from "next/link"
import { Button } from "@/components/ui/button"
import { FusingGlobes } from "@/components/three/fusing-globes"

export function Hero() {
  return (
    <section className="relative flex min-h-[90vh] flex-col justify-center overflow-hidden pt-32 pb-16 md:pt-0 md:pb-0">
      {/* 3D Background - Fusing Globes */}
      <div className="absolute inset-0 pointer-events-none select-none overflow-hidden opacity-40">
        <FusingGlobes />
        {/* Gradient Mask for fading edges */}
        <div className="absolute inset-0 bg-gradient-to-b from-background via-transparent to-background" />
      </div>

      <div className="container relative z-10 mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12 text-center">
        <div className="flex flex-col items-center gap-8 md:gap-10">
          <h1 className="max-w-4xl text-balance text-4xl font-bold leading-tight tracking-tight text-foreground md:text-6xl lg:text-[5rem]">
            Make Startup Decisions with Probabilistic Intelligence.
          </h1>

          <p className="max-w-2xl text-pretty text-base leading-relaxed text-muted-foreground md:text-xl md:leading-normal">
            VentureIQ analyzes your idea, simulates risk, and predicts
            survival probability before you invest time or capital.
          </p>

          <div className="mt-2 flex w-full flex-col items-center justify-center gap-4 px-4 sm:flex-row sm:px-0">
            <Link href="/dashboard" className="w-full sm:w-auto">
              <Button size="lg" className="h-12 w-full px-8 text-base shadow-lg transition-all hover:shadow-xl sm:w-auto">
                Analyze Your Idea
              </Button>
            </Link>
            <Link href="#features" className="w-full sm:w-auto">
              <Button
                variant="ghost"
                size="lg"
                className="h-12 w-full px-8 text-base text-muted-foreground hover:bg-slate-100 dark:hover:bg-slate-800 sm:w-auto"
              >
                View Demo
              </Button>
            </Link>
          </div>

          <p className="mt-4 text-sm font-medium text-slate-500">
            Trusted by 500+ founders and investors.
          </p>
        </div>
      </div>
    </section>
  )
}
