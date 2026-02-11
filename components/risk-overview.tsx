import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { cn } from "@/lib/utils"

const risks = [
  { name: "Market Risk", status: "High" as const, value: 78 },
  { name: "Funding Risk", status: "Medium" as const, value: 55 },
  { name: "Team Risk", status: "Low" as const, value: 22 },
  { name: "Product Risk", status: "Medium" as const, value: 48 },
  { name: "Regulatory Risk", status: "Low" as const, value: 18 },
  { name: "Competition Risk", status: "High" as const, value: 72 },
]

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

export function RiskOverview() {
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
