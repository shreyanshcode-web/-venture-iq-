"use client"

import { TopNav } from "@/components/top-nav"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { ChatInterface } from "@/components/chat-interface"
import dynamic from "next/dynamic"

const RiskGlobe = dynamic(
    () => import("@/components/three/risk-globe").then((m) => m.RiskGlobe),
    { ssr: false }
)

/* ── Risk data ─────────────────────────────────────────── */
const riskCategories = [
    { name: "Market Risk", value: 62, desc: "TAM contraction likelihood in core segment", color: "bg-amber-500" },
    { name: "Funding Risk", value: 38, desc: "Runway sustainability under current burn rate", color: "bg-emerald-500" },
    { name: "Team Risk", value: 24, desc: "Key-person dependency and hiring pipeline health", color: "bg-emerald-500" },
    { name: "Product Risk", value: 51, desc: "Feature-market fit gap and NPS trajectory", color: "bg-amber-500" },
    { name: "Regulatory Risk", value: 18, desc: "Compliance exposure in target markets", color: "bg-emerald-500" },
    { name: "Competition Risk", value: 71, desc: "New entrants and pricing pressure intensity", color: "bg-red-500" },
]

const riskInsights = [
    {
        title: "Critical: Competition heating in mid-market",
        body: "Two Series-B funded competitors launched aggressive pricing. Projected to impact 15-20% of pipeline within 6 months.",
        severity: "high" as const,
    },
    {
        title: "Warning: Market risk trending upward",
        body: "TAM estimates revised down 12% by three independent analysts. Consumer spending contraction in Q3 forecasts may accelerate this.",
        severity: "medium" as const,
    },
    {
        title: "Positive: Team structure is resilient",
        body: "Low key-person dependency score. Engineering velocity maintained through recent leadership transition. Hiring funnel healthy at 3.2x ratio.",
        severity: "low" as const,
    },
    {
        title: "Watch: Product-market fit needs attention",
        body: "NPS dropped from 52 to 44 over last quarter. Feature requests clustering around integrations — suggests platform gap vs. point-solution positioning.",
        severity: "medium" as const,
    },
]

function getSeverityStyles(severity: "high" | "medium" | "low") {
    switch (severity) {
        case "high":
            return "border-l-red-500 bg-red-50"
        case "medium":
            return "border-l-amber-500 bg-amber-50"
        case "low":
            return "border-l-emerald-500 bg-emerald-50"
    }
}

function getSeverityDot(severity: "high" | "medium" | "low") {
    switch (severity) {
        case "high":
            return "bg-red-500"
        case "medium":
            return "bg-amber-500"
        case "low":
            return "bg-emerald-500"
    }
}

export default function RiskAnalysisPage() {
    const overallRisk = Math.round(
        riskCategories.reduce((sum, r) => sum + r.value, 0) / riskCategories.length
    )

    return (
        <div className="min-h-screen bg-background">
            <TopNav />
            <main className="mx-auto max-w-7xl px-6 py-8">
                {/* Header */}
                <div className="mb-8 flex items-start justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight text-foreground">
                            Risk Analysis
                        </h1>
                        <p className="mt-1 text-sm text-muted-foreground">
                            Real-time probabilistic risk assessment across 6 dimensions
                        </p>
                    </div>
                    <div className="text-right">
                        <p className="text-sm text-muted-foreground">Overall Risk Score</p>
                        <p className="text-4xl font-bold tracking-tight text-foreground">{overallRisk}%</p>
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Left: 3D Globe */}
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Risk Globe</CardTitle>
                            <CardDescription>
                                Distortion reflects risk level. Orbiting indicators show individual dimensions.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="aspect-square w-full">
                                <RiskGlobe riskLevel={overallRisk} />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Right: Risk categories grid */}
                    <div className="flex flex-col gap-4 lg:col-span-2">
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold">Risk Breakdown</CardTitle>
                                <CardDescription>
                                    Bayesian-weighted scores from ingested data. Updated every sync cycle.
                                </CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    {riskCategories.map((risk) => (
                                        <div
                                            key={risk.name}
                                            className="flex flex-col gap-2 rounded-lg border border-border p-4 transition-colors hover:bg-muted/50"
                                        >
                                            <div className="flex items-center justify-between">
                                                <span className="text-sm font-medium text-foreground">{risk.name}</span>
                                                <span className="text-lg font-bold text-foreground">{risk.value}%</span>
                                            </div>
                                            <Progress value={risk.value} className="h-2" />
                                            <p className="text-xs text-muted-foreground">{risk.desc}</p>
                                        </div>
                                    ))}
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>

                {/* Insights section */}
                <div className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">AI Risk Insights</CardTitle>
                            <CardDescription>
                                Engine-generated observations from latest analysis cycle
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="flex flex-col gap-3">
                                {riskInsights.map((insight) => (
                                    <div
                                        key={insight.title}
                                        className={`rounded-lg border-l-4 p-4 ${getSeverityStyles(insight.severity)}`}
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className={`h-2 w-2 rounded-full ${getSeverityDot(insight.severity)}`} />
                                            <span className="text-sm font-semibold text-foreground">{insight.title}</span>
                                        </div>
                                        <p className="mt-1 pl-4 text-xs leading-relaxed text-muted-foreground">
                                            {insight.body}
                                        </p>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                <ChatSection />
            </main>
        </div>
    )
}

function ChatSection() {
    return (
        <div className="mt-6">
            <Card>
                <CardHeader>
                    <CardTitle className="text-base font-semibold">AI Validator</CardTitle>
                    <CardDescription>
                        Pitch your idea to get instant feedback on potential risks.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <div className="aspect-[4/3] w-full">
                        <ChatInterface />
                    </div>
                </CardContent>
            </Card>
        </div>
    )
}
