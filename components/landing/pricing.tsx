"use client"

import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@/components/ui/card"
import { SectionCanvas } from "./section-canvas"
import { PricingSceneInner } from "./scenes/pricing-scene"
import { useSectionScroll } from "@/hooks/use-section-scroll"

const tiers = [
  {
    name: "Starter",
    description: "Ideal for early founders",
    price: "$19",
    features: [
      "5 idea analyses per month",
      "Basic probability score",
      "Limited simulations",
      "Email support",
    ],
    cta: "Get Started",
    highlighted: false,
  },
  {
    name: "Pro",
    description: "For serious builders",
    price: "$49",
    features: [
      "Unlimited analyses",
      "Full Monte Carlo simulations",
      "Advanced risk heatmap",
      "Strategic AI insights",
      "Priority support",
    ],
    cta: "Start Pro Plan",
    highlighted: true,
  },
  {
    name: "Enterprise",
    description: "For teams and investors",
    price: "Custom",
    features: [
      "Custom modeling",
      "API access",
      "Accelerator / VC dashboard",
      "Dedicated support",
      "Custom integrations",
    ],
    cta: "Contact Us",
    highlighted: false,
  },
]

export function Pricing() {
  const { ref, progress } = useSectionScroll()

  return (
    <section ref={ref} id="pricing" className="relative overflow-hidden py-20 md:py-28">
      <SectionCanvas className="opacity-40">
        <PricingSceneInner progress={progress} />
      </SectionCanvas>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="mb-12">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Pricing
          </h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground">
            Simple, transparent pricing for data-driven founders.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {tiers.map((tier) => (
            <Card
              key={tier.name}
              className={`flex flex-col shadow-none ${
                tier.highlighted
                  ? "border-2 border-foreground"
                  : "border-border"
              }`}
            >
              <CardHeader>
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base font-semibold">
                    {tier.name}
                  </CardTitle>
                  {tier.highlighted && (
                    <span className="rounded-full bg-foreground px-2.5 py-0.5 text-xs font-medium text-background">
                      Popular
                    </span>
                  )}
                </div>
                <CardDescription>{tier.description}</CardDescription>
              </CardHeader>

              <CardContent className="flex flex-1 flex-col">
                <div className="mb-6">
                  {tier.price === "Custom" ? (
                    <span className="text-2xl font-bold text-foreground">
                      Custom
                    </span>
                  ) : (
                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-bold text-foreground">
                        {tier.price}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        /month
                      </span>
                    </div>
                  )}
                </div>

                <ul className="flex flex-col gap-3">
                  {tier.features.map((feature) => (
                    <li key={feature} className="flex items-center gap-2.5">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        width="15"
                        height="15"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="flex-shrink-0 text-muted-foreground"
                        aria-hidden="true"
                      >
                        <path d="M20 6 9 17l-5-5" />
                      </svg>
                      <span className="text-sm text-foreground">
                        {feature}
                      </span>
                    </li>
                  ))}
                </ul>
              </CardContent>

              <CardFooter>
                <Link href="/dashboard" className="w-full">
                  <Button
                    className="w-full"
                    variant={tier.highlighted ? "default" : "outline"}
                  >
                    {tier.cta}
                  </Button>
                </Link>
              </CardFooter>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
