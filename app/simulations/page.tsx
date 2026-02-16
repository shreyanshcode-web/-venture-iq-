"use client"

import { TopNav } from "@/components/top-nav"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import dynamic from "next/dynamic"
import {
    Area,
    AreaChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    Legend,
} from "recharts"

const DataOrb = dynamic(
    () => import("@/components/three/data-orb").then((m) => m.DataOrb),
    { ssr: false }
)

/* ── Simulation data ───────────────────────────────────── */
const scenarios = {
    conservative: [
        { year: "Y0", p10: 1000, median: 1000, p90: 1000 },
        { year: "Y1", p10: 820, median: 980, p90: 1150 },
        { year: "Y2", p10: 690, median: 940, p90: 1380 },
        { year: "Y3", p10: 510, median: 870, p90: 1520 },
        { year: "Y4", p10: 380, median: 790, p90: 1680 },
        { year: "Y5", p10: 260, median: 720, p90: 1850 },
    ],
    expected: [
        { year: "Y0", p10: 1000, median: 1000, p90: 1000 },
        { year: "Y1", p10: 900, median: 1120, p90: 1400 },
        { year: "Y2", p10: 810, median: 1280, p90: 1950 },
        { year: "Y3", p10: 720, median: 1480, p90: 2600 },
        { year: "Y4", p10: 640, median: 1720, p90: 3400 },
        { year: "Y5", p10: 560, median: 2000, p90: 4300 },
    ],
    aggressive: [
        { year: "Y0", p10: 1000, median: 1000, p90: 1000 },
        { year: "Y1", p10: 1050, median: 1350, p90: 1800 },
        { year: "Y2", p10: 1100, median: 1850, p90: 3200 },
        { year: "Y3", p10: 1150, median: 2550, p90: 5800 },
        { year: "Y4", p10: 1200, median: 3500, p90: 9500 },
        { year: "Y5", p10: 1250, median: 4800, p90: 15000 },
    ],
}

const simStats = [
    { label: "Simulations Run", value: "10,000", sub: "Monte Carlo iterations" },
    { label: "Median 5Y Outcome", value: "$2.0M", sub: "Expected scenario" },
    { label: "Survival Rate", value: "68%", sub: "Above $500K at Year 5" },
    { label: "Best Case (P90)", value: "$4.3M", sub: "90th percentile" },
]

function SimChart({ data }: { data: typeof scenarios.expected }) {
    return (
        <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 32% 91%)" vertical={false} />
                    <XAxis
                        dataKey="year"
                        tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
                        axisLine={false}
                        tickLine={false}
                        tickFormatter={(v) => `$${v >= 1000 ? `${(v / 1000).toFixed(1)}M` : `${v}K`}`}
                    />
                    <Tooltip
                        contentStyle={{
                            backgroundColor: "hsl(0 0% 100%)",
                            border: "1px solid hsl(214 32% 91%)",
                            borderRadius: "8px",
                            fontSize: "12px",
                            boxShadow: "0 4px 6px -1px rgb(0 0 0 / 0.1)",
                        }}
                        formatter={(value: number) => [`$${value >= 1000 ? `${(value / 1000).toFixed(1)}M` : `${value}K`}`]}
                    />
                    <Legend />
                    <Area
                        type="monotone"
                        dataKey="p90"
                        name="P90 (Optimistic)"
                        stroke="#22d3ee"
                        strokeWidth={2}
                        fill="#22d3ee"
                        fillOpacity={0.08}
                    />
                    <Area
                        type="monotone"
                        dataKey="median"
                        name="Median"
                        stroke="#6366f1"
                        strokeWidth={2.5}
                        fill="#6366f1"
                        fillOpacity={0.12}
                    />
                    <Area
                        type="monotone"
                        dataKey="p10"
                        name="P10 (Pessimistic)"
                        stroke="#f59e0b"
                        strokeWidth={2}
                        fill="#f59e0b"
                        fillOpacity={0.08}
                    />
                </AreaChart>
            </ResponsiveContainer>
        </div>
    )
}

export default function SimulationsPage() {
    return (
        <div className="min-h-screen bg-background">
            <TopNav />
            <main className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Monte Carlo Simulations
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        10,000-iteration probabilistic projections across conservative, expected, and aggressive scenarios
                    </p>
                </div>

                {/* Stats row */}
                <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {simStats.map((s) => (
                        <Card key={s.label}>
                            <CardContent className="p-4">
                                <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                                <p className="mt-1 text-2xl font-bold tracking-tight text-foreground">{s.value}</p>
                                <p className="mt-0.5 text-xs text-muted-foreground">{s.sub}</p>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Chart section */}
                    <Card className="lg:col-span-2">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Projection Envelope</CardTitle>
                            <CardDescription>P10 / Median / P90 bands across 5-year horizon</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Tabs defaultValue="expected">
                                <TabsList>
                                    <TabsTrigger value="conservative">Conservative</TabsTrigger>
                                    <TabsTrigger value="expected">Expected</TabsTrigger>
                                    <TabsTrigger value="aggressive">Aggressive</TabsTrigger>
                                </TabsList>
                                {Object.entries(scenarios).map(([key, data]) => (
                                    <TabsContent key={key} value={key}>
                                        <SimChart data={data} />
                                    </TabsContent>
                                ))}
                            </Tabs>
                        </CardContent>
                    </Card>

                    {/* 3D Data Orb */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Analysis Engine</CardTitle>
                            <CardDescription>
                                Processing core visualisation — data streams represent active ingestion pipelines
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="aspect-square w-full">
                                <DataOrb />
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Scenario comparison table */}
                <div className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Scenario Comparison</CardTitle>
                            <CardDescription>Terminal value distributions at Year 5</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <th className="py-3 pr-4 text-left font-medium text-muted-foreground">Scenario</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">P10</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Median</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">P90</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Spread</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {Object.entries(scenarios).map(([name, data]) => {
                                            const last = data[data.length - 1]
                                            return (
                                                <tr key={name} className="border-b border-border last:border-0">
                                                    <td className="py-3 pr-4 font-medium capitalize text-foreground">{name}</td>
                                                    <td className="px-4 py-3 text-right text-foreground">${last.p10 >= 1000 ? `${(last.p10 / 1000).toFixed(1)}M` : `${last.p10}K`}</td>
                                                    <td className="px-4 py-3 text-right font-semibold text-foreground">${last.median >= 1000 ? `${(last.median / 1000).toFixed(1)}M` : `${last.median}K`}</td>
                                                    <td className="px-4 py-3 text-right text-foreground">${last.p90 >= 1000 ? `${(last.p90 / 1000).toFixed(1)}M` : `${last.p90}K`}</td>
                                                    <td className="px-4 py-3 text-right text-muted-foreground">{((last.p90 / last.p10 - 1) * 100).toFixed(0)}%</td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    )
}
