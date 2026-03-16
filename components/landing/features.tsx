import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { CodeHelix } from "@/components/three/code-helix"
import { ChaosSphere } from "@/components/three/chaos-sphere"
import { TargetGrid } from "@/components/three/target-grid"

const features = [
  {
    title: "Success Probability Engine",
    description:
      "Machine learning model estimating survival likelihood based on market conditions, burn rate, and competitive analysis across thousands of comparable ventures.",
    component: <CodeHelix className="h-full w-full" />,
  },
  {
    title: "Monte Carlo Risk Simulation",
    description:
      "5,000+ scenario simulations to stress-test financial stability under varying market conditions, team dynamics, and capital deployment strategies.",
    component: <ChaosSphere className="h-full w-full" />,
  },
  {
    title: "Strategic Risk Analysis",
    description:
      "AI-generated breakdown of execution risks, market threats, and competitive vulnerabilities with actionable mitigation recommendations.",
    component: <TargetGrid className="h-full w-full" />,
  },
]

export function Features() {
  return (
    <section id="features" className="py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12">
        <div className="mb-16">
          <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
            Everything you need to evaluate a venture.
          </h2>
          <p className="mt-6 max-w-xl text-lg text-muted-foreground">
            Three core analytical engines working together to give you a
            comprehensive view of venture viability.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {features.map((feature) => (
            <Card key={feature.title} className="overflow-hidden border-border bg-card/50 shadow-none transition-colors hover:bg-card">
              <div className="h-56 w-full border-b border-border bg-muted/20">
                {feature.component}
              </div>
              <CardHeader>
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
