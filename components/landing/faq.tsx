import {
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from "@/components/ui/accordion"

const faqs = [
  {
    question: "How accurate is the probability model?",
    answer:
      "Our model is trained on thousands of venture outcomes across multiple industries and geographies. It combines Monte Carlo simulations with market-specific signals to produce probability scores that are directionally reliable, though no model can predict the future with certainty. We continuously refine accuracy as more data becomes available.",
  },
  {
    question: "What data does VentureIQ use?",
    answer:
      "VentureIQ analyzes a combination of your venture inputs (market size, burn rate, team composition, competitive landscape) alongside aggregated benchmarks from comparable startups. We do not share or sell individual user data. All analysis is performed securely and confidentially.",
  },
  {
    question: "Can investors use this platform?",
    answer:
      "Absolutely. VentureIQ is built for founders, accelerators, and investors alike. Our Enterprise plan includes dedicated VC dashboards, portfolio-level risk aggregation, and API access for integrating venture scores into existing workflows.",
  },
  {
    question: "Is there an API available?",
    answer:
      "Yes. API access is available on the Enterprise plan. It supports programmatic venture analysis, batch scoring, and integration with your existing tools. Contact our team for documentation and onboarding.",
  },
]

export function Faq() {
  return (
    <section id="faq" className="border-t border-border py-20 md:py-28">
      <div className="mx-auto max-w-3xl px-6">
        <div className="mb-12">
          <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
            Frequently Asked Questions
          </h2>
        </div>
        <Accordion type="single" collapsible className="w-full">
          {faqs.map((faq, i) => (
            <AccordionItem key={i} value={`item-${i}`}>
              <AccordionTrigger className="text-left text-sm font-medium text-foreground hover:no-underline md:text-base">
                {faq.question}
              </AccordionTrigger>
              <AccordionContent className="leading-relaxed text-muted-foreground">
                {faq.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  )
}
