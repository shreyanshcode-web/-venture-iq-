import { TopNav } from "@/components/top-nav"
import { SuccessProbability } from "@/components/success-probability"
import { RiskOverview } from "@/components/risk-overview"
import { CapitalRunway } from "@/components/capital-runway"
import { MonteCarloSimulation } from "@/components/monte-carlo-simulation"
import { AiAnalysis } from "@/components/ai-analysis"
import { auth } from "@/auth"
import { db } from "@/lib/db"
import { projects, riskAssessments, simulations } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

export default async function DashboardPage() {
  const session = await auth();

  // Fetch the first project for the user
  let project = null;
  let riskData = null;
  let simulationData: Record<string, { year: string; p10: number; median: number; p90: number }[]> | undefined = undefined;

  if (session?.user?.id) {
    const userProjects = await db
      .select()
      .from(projects)
      .where(eq(projects.userId, session.user.id))
      .limit(1);

    if (userProjects.length > 0) {
      project = userProjects[0];

      // Fetch Risk Assessments
      const risks = await db
        .select()
        .from(riskAssessments)
        .where(eq(riskAssessments.projectId, project.id))
        .limit(1);

      if (risks.length > 0) riskData = risks[0];

      // Fetch Simulations
      const sims = await db
        .select()
        .from(simulations)
        .where(eq(simulations.projectId, project.id));

      if (sims.length > 0) {
        simulationData = sims.reduce(
          (acc, curr) => {
            acc[curr.scenarioType] = curr.simulationData as {
              year: string;
              p10: number;
              median: number;
              p90: number;
            }[];
            return acc;
          },
          {} as Record<string, { year: string; p10: number; median: number; p90: number }[]>
        );
      }
    }
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="mx-auto max-w-7xl px-6 py-8">
        <div className="mb-8">
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {project ? project.name : "Dashboard"}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Overview of your venture analysis and risk assessment
          </p>
        </div>
        <div className="flex flex-col gap-6">
          <SuccessProbability />
          <RiskOverview riskAssessment={riskData} />
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <CapitalRunway />
            <MonteCarloSimulation scenarios={simulationData} />
          </div>
          <AiAnalysis />
        </div>
      </main>
    </div>
  )
}
