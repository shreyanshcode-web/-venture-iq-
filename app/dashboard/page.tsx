import { TopNav } from "@/components/top-nav"
import { SuccessProbability } from "@/components/success-probability"
import { RiskOverview } from "@/components/risk-overview"
import { CapitalRunway } from "@/components/capital-runway"
import { MonteCarloSimulation } from "@/components/monte-carlo-simulation"
import { AiAnalysis } from "@/components/ai-analysis"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { cn } from "@/lib/utils"
import { buttonVariants } from "@/components/ui/button"

export default async function DashboardPage() {
  const session = await auth();

  // Fetch the first project for the user
  let project = null;
  let riskData = null;
  let simulationData: Record<string, { year: string; p10: number; median: number; p90: number }[]> | undefined = undefined;

  if (session?.user?.id) {
    const userProjects = await prisma.project.findMany({
      where: { userId: session.user.id },
      take: 1,
      orderBy: { createdAt: "desc" },
      include: {
        riskAssessments: { take: 1, orderBy: { createdAt: "desc" } },
        simulations: true,
      },
    });

    if (userProjects.length > 0) {
      project = userProjects[0];

      // Risk Assessments
      if (project.riskAssessments.length > 0) {
        riskData = project.riskAssessments[0];
      }

      // Simulations
      if (project.simulations.length > 0) {
        simulationData = project.simulations.reduce(
          (acc, curr) => {
            // Prisma JSON type needs casting for specific structure
            const data = curr.simulationData as unknown as {
              year: string;
              p10: number;
              median: number;
              p90: number;
            }[];

            acc[curr.scenarioType] = data;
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
        <div className="mb-8 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              {project ? project.name : "Dashboard"}
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Overview of your venture analysis and risk assessment
            </p>
          </div>
          <Link href="/" className={cn(buttonVariants({ variant: "outline" }), "gap-2")}>
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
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
