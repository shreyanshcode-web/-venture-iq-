"use client"

import { SectionCanvas } from "./section-canvas"
import { ProcessSceneInner } from "./scenes/process-scene"
import { useSectionScroll } from "@/hooks/use-section-scroll"

const steps = [
  {
    number: "01",
    title: "Input your idea and assumptions",
    description:
      "Define your venture parameters including market size, capital requirements, burn rate, and competitive landscape.",
  },
  {
    number: "02",
    title: "We analyze market, capital, and execution variables",
    description:
      "Our engine processes thousands of data points across comparable ventures, market conditions, and financial models.",
  },
  {
    number: "03",
    title: "Receive probability score, risk heatmap, and strategic recommendations",
    description:
      "Get a comprehensive analysis with actionable insights, scenario simulations, and clear next steps for your venture.",
  },
]

export function HowItWorks() {
  const { ref, progress } = useSectionScroll()

  return (
    <section
      ref={ref}
      id="how-it-works"
      className="relative overflow-hidden border-t border-border bg-card py-20 md:py-28"
    >
      <SectionCanvas className="opacity-40">
        <ProcessSceneInner progress={progress} />
      </SectionCanvas>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="mb-14">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            How VentureIQ Works
          </h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground">
            From idea to analysis in three straightforward steps.
          </p>
        </div>
        <div className="flex flex-col gap-12 md:gap-16">
          {steps.map((step) => (
            <div key={step.number} className="flex items-start gap-6">
              <span className="flex-shrink-0 text-3xl font-bold tracking-tight text-border md:text-4xl">
                {step.number}
              </span>
              <div>
                <h3 className="text-base font-semibold text-foreground md:text-lg">
                  {step.title}
                </h3>
                <p className="mt-2 max-w-md leading-relaxed text-muted-foreground">
                  {step.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
