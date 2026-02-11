"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Card } from "@/components/ui/card"
import { SectionCanvas } from "./section-canvas"
import { ContactSceneInner } from "./scenes/contact-scene"
import { useSectionScroll } from "@/hooks/use-section-scroll"

export function Contact() {
  const { ref, progress } = useSectionScroll()

  return (
    <section ref={ref} id="contact" className="relative overflow-hidden border-t border-border py-20 md:py-28">
      <SectionCanvas className="opacity-40">
        <ContactSceneInner progress={progress} />
      </SectionCanvas>

      <div className="relative z-10 mx-auto max-w-6xl px-6">
        <div className="mb-12">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Contact
          </h2>
        </div>

        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-2 lg:gap-16">
          {/* Left column */}
          <div className="flex flex-col gap-6">
            <p className="max-w-sm text-base leading-relaxed text-foreground">
              {"Have questions about VentureIQ? Let's talk."}
            </p>
            <div className="flex flex-col gap-4">
              <div className="flex items-center gap-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="flex-shrink-0 text-muted-foreground"
                  aria-hidden="true"
                >
                  <rect width="20" height="16" x="2" y="4" rx="2" />
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
                </svg>
                <span className="text-sm text-muted-foreground">
                  hello@ventureiq.ai
                </span>
              </div>
              <div className="flex items-center gap-3">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="flex-shrink-0 text-muted-foreground"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20" />
                  <path d="M2 12h20" />
                </svg>
                <span className="text-sm text-muted-foreground">Global</span>
              </div>
            </div>
          </div>

          {/* Right column - form */}
          <Card className="border-border p-6 shadow-none">
            <form
              className="flex flex-col gap-4"
              onSubmit={(e) => e.preventDefault()}
            >
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-name"
                  className="text-sm font-medium text-foreground"
                >
                  Name
                </label>
                <Input
                  id="contact-name"
                  placeholder="Your name"
                  className="bg-background"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-email"
                  className="text-sm font-medium text-foreground"
                >
                  Email
                </label>
                <Input
                  id="contact-email"
                  type="email"
                  placeholder="you@company.com"
                  className="bg-background"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label
                  htmlFor="contact-message"
                  className="text-sm font-medium text-foreground"
                >
                  Message
                </label>
                <Textarea
                  id="contact-message"
                  placeholder="How can we help?"
                  rows={4}
                  className="resize-none bg-background"
                />
              </div>
              <Button type="submit" className="mt-2 w-full">
                Send Message
              </Button>
            </form>
          </Card>
        </div>
      </div>
    </section>
  )
}
