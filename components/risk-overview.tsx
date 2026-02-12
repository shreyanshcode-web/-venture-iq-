import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

interface RiskAssessment {
  marketRisk: number;
  fundingRisk: number;
  teamRisk: number;
  productRisk: number;
  regulatoryRisk: number;
  competitionRisk: number;
}

interface RiskOverviewProps {
  riskAssessment?: RiskAssessment | null;
}

const statusStyles: Record<string, string> = {
  Low: "bg-success/10 text-success",
  Medium: "bg-warning/10 text-warning",
  High: "bg-destructive/10 text-destructive",
}

const progressStyles: Record<string, string> = {
  Low: "[&>div]:bg-success",
  Medium: "[&>div]:bg-warning",
  High: "[&>div]:bg-destructive",
}

function getStatus(value: number) {
  if (value < 33) return "Low";
  if (value < 66) return "Medium";
  return "High";
}

export function RiskOverview({ riskAssessment }: RiskOverviewProps) {
  // Default values if no data provided
  const data = riskAssessment || {
    marketRisk: 0,
    fundingRisk: 0,
    teamRisk: 0,
    productRisk: 0,
    regulatoryRisk: 0,
    competitionRisk: 0,
  };

  const risks = [
    { name: "Market Risk", value: data.marketRisk },
    { name: "Funding Risk", value: data.fundingRisk },
    { name: "Team Risk", value: data.teamRisk },
    { name: "Product Risk", value: data.productRisk },
    { name: "Regulatory Risk", value: data.regulatoryRisk },
    { name: "Competition Risk", value: data.competitionRisk },
  ].map(r => ({
    ...r,
    status: getStatus(r.value)
  }));

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Risk Overview</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {risks.map((risk) => (
            <div
              key={risk.name}
              className="flex flex-col gap-3 rounded-lg border border-border p-4"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-foreground">
                  {risk.name}
                </span>
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-semibold",
                    statusStyles[risk.status]
                  )}
                >
                  {risk.status}
                </span>
              </div>
              <Progress
                value={risk.value}
                className={cn("h-1.5", progressStyles[risk.status])}
              />
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
