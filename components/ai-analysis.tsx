import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

const risks = [
  {
    title: "Cash flow inflection point expected in 9 months",
    detail:
      "Current trajectory suggests a critical cash flow decision point. Either secure Series B funding or achieve 40% revenue growth to maintain operations.",
  },
  {
    title: "Customer concentration risk above threshold",
    detail:
      "Top 3 clients represent 62% of recurring revenue. Loss of any single client would reduce runway by 4-6 months.",
  },
  {
    title: "Hiring plan misaligned with burn rate targets",
    detail:
      "Planned engineering hires will increase monthly burn by $38K, pushing break-even back by approximately 2 quarters.",
  },
  {
    title: "Competitive landscape intensifying in core segment",
    detail:
      "Two well-funded competitors have entered the mid-market segment with aggressive pricing. Market share defense will require increased sales spend.",
  },
  {
    title: "Regulatory changes may impact product roadmap",
    detail:
      "Upcoming data privacy regulations in the EU and APAC regions could require 3-4 months of engineering effort for compliance.",
  },
]

export function AiAnalysis() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Strategic Risks
        </CardTitle>
        <p className="text-xs text-muted-foreground">
          AI-generated analysis based on current data
        </p>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-4">
          {risks.map((risk) => (
            <li key={risk.title} className="flex gap-3">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-foreground" />
              <div className="flex flex-col gap-1">
                <span className="text-sm font-medium text-foreground">
                  {risk.title}
                </span>
                <span className="text-xs leading-relaxed text-muted-foreground">
                  {risk.detail}
                </span>
              </div>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  )
}
