"use client"

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card"
import { SectionCanvas } from "./section-canvas"
import { SupportSceneInner } from "./scenes/support-scene"
import { useSectionScroll } from "@/hooks/use-section-scroll"

const blocks = [
  {
    title: "Knowledge Base",
    description: "Access guides and documentation.",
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
        <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20" />
      </svg>
    ),
  },
  {
    title: "Email Support",
    description: "support@ventureiq.ai",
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
        <rect width="20" height="16" x="2" y="4" rx="2" />
        <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
      </svg>
    ),
  },
  {
    title: "Enterprise Assistance",
    description: "Dedicated onboarding for teams.",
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
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
]

export function Support() {
  const { ref, progress } = useSectionScroll()

  return (
    <section ref={ref} id="support" className="relative overflow-hidden border-t border-border py-20 md:py-28">
      <SectionCanvas className="opacity-35">
        <SupportSceneInner progress={progress} />
      </SectionCanvas>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="mb-12">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Support
          </h2>
          <p className="mt-3 max-w-lg text-base text-muted-foreground">
            {"We're here to help you make better decisions."}
          </p>
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
          {blocks.map((block) => (
            <Card key={block.title} className="border-border shadow-none">
              <CardHeader>
                <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-md border border-border text-foreground">
                  {block.icon}
                </div>
                <CardTitle className="text-base font-semibold">
                  {block.title}
                </CardTitle>
                <CardDescription className="leading-relaxed">
                  {block.description}
                </CardDescription>
              </CardHeader>
            </Card>
          ))}
        </div>
      </div>
    </section>
  )
}
