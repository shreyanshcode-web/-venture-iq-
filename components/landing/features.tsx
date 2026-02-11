"use client"

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { SectionCanvas } from "./section-canvas"
import { FeaturesSceneInner } from "./scenes/features-scene"
import { useSectionScroll } from "@/hooks/use-section-scroll"

const features = [
  {
    title: "Success Probability Engine",
    description:
      "Machine learning model estimating survival likelihood based on market conditions, burn rate, and competitive analysis across thousands of comparable ventures.",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 20V10" />
        <path d="M18 20V4" />
        <path d="M6 20v-4" />
      </svg>
    ),
  },
  {
    title: "Monte Carlo Risk Simulation",
    description:
      "5,000+ scenario simulations to stress-test financial stability under varying market conditions, team dynamics, and capital deployment strategies.",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2" />
      </svg>
    ),
  },
  {
    title: "Strategic Risk Analysis",
    description:
      "AI-generated breakdown of execution risks, market threats, and competitive vulnerabilities with actionable mitigation recommendations.",
    icon: (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        width="24"
        height="24"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z" />
      </svg>
    ),
  },
]

export function Features() {
  const { ref, progress } = useSectionScroll()

  return (
    <section ref={ref} id="features" className="relative overflow-hidden py-20 md:py-28">
      <SectionCanvas className="opacity-50">
        <FeaturesSceneInner progress={progress} />
      </SectionCanvas>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="mb-12">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Everything you need to evaluate a venture.
          </h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground">
            Three core analytical engines working together to give you a
            comprehensive view of venture viability.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="border-border shadow-none">
              <CardHeader>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground">
                  {feature.icon}
                </div>
                <CardTitle className="text-base font-semibold">
                  {feature.title}
                </CardTitle>
                <CardDescription className="leading-relaxed">
                  {feature.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
