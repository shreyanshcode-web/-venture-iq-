import { TopNav } from "@/components/top-nav"
import { SuccessProbability } from "@/components/success-probability"
import { RiskOverview } from "@/components/risk-overview"
import { CapitalRunway } from "@/components/capital-runway"
import { MonteCarloSimulation } from "@/components/monte-carlo-simulation"
import { AiAnalysis } from "@/components/ai-analysis"

export default function DashboardPage() {
  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Overview of your venture analysis and risk assessment
          </p>
        </div>
        <div className="flex flex-col gap-6">
          <SuccessProbability />
          <RiskOverview />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CapitalRunway />
            <MonteCarloSimulation />
          </div>
          <AiAnalysis />
        </div>
      </main>
    </div>
  )
}
