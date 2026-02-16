"use client"

import { TopNav } from "@/components/top-nav"
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    CardDescription,
} from "@/components/ui/card"
import {
    Bar,
    BarChart,
    CartesianGrid,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis,
    RadarChart,
    PolarGrid,
    PolarAngleAxis,
    PolarRadiusAxis,
    Radar,
    Legend,
} from "recharts"

/* ── Report data ───────────────────────────────────────── */
const monthlyMetrics = [
    { month: "Aug", revenue: 142, burn: 168, runway: 16 },
    { month: "Sep", revenue: 155, burn: 172, runway: 15 },
    { month: "Oct", revenue: 168, burn: 165, runway: 15 },
    { month: "Nov", revenue: 175, burn: 170, runway: 14 },
    { month: "Dec", revenue: 182, burn: 174, runway: 14 },
    { month: "Jan", revenue: 195, burn: 178, runway: 13 },
]

const radarData = [
    { metric: "Market Fit", value: 72, benchmark: 65 },
    { metric: "Team Strength", value: 85, benchmark: 70 },
    { metric: "Financial Health", value: 58, benchmark: 60 },
    { metric: "Product Quality", value: 68, benchmark: 65 },
    { metric: "Growth Rate", value: 74, benchmark: 55 },
    { metric: "Competitive Edge", value: 45, benchmark: 50 },
]

const reportHistory = [
    { id: 1, date: "Feb 10, 2026", title: "Monthly Performance Report — January 2026", score: 68, change: "+3" },
    { id: 2, date: "Jan 12, 2026", title: "Monthly Performance Report — December 2025", score: 65, change: "+2" },
    { id: 3, date: "Dec 14, 2025", title: "Monthly Performance Report — November 2025", score: 63, change: "-1" },
    { id: 4, date: "Nov 11, 2025", title: "Monthly Performance Report — October 2025", score: 64, change: "+4" },
    { id: 5, date: "Oct 13, 2025", title: "Monthly Performance Report — September 2025", score: 60, change: "+2" },
]

const keyFindings = [
    {
        title: "Revenue crossing burn rate",
        body: "Monthly revenue ($195K) has surpassed burn rate ($178K) for the first time. Positive unit economics trajectory — continue scaling acquisition.",
        type: "positive" as const,
    },
    {
        title: "Customer concentration improving",
        body: "Top client share reduced from 62% to 48% over 3 months. Diversification strategy showing results with 12 new mid-market accounts.",
        type: "positive" as const,
    },
    {
        title: "Runway compression",
        body: "Despite revenue growth, runway has decreased from 16 to 13 months due to accelerated hiring. Monitor closely — target minimum 12 months.",
        type: "warning" as const,
    },
    {
        title: "Competitive moat score declining",
        body: "Feature parity gap narrowing with two competitors. Recommend accelerating the platform integration strategy to rebuild differentiation.",
        type: "negative" as const,
    },
]

function getTypeStyles(type: "positive" | "warning" | "negative") {
    switch (type) {
        case "positive":
            return "border-l-emerald-500 bg-emerald-50"
        case "warning":
            return "border-l-amber-500 bg-amber-50"
        case "negative":
            return "border-l-red-500 bg-red-50"
    }
}

function getTypeDot(type: "positive" | "warning" | "negative") {
    switch (type) {
        case "positive":
            return "bg-emerald-500"
        case "warning":
            return "bg-amber-500"
        case "negative":
            return "bg-red-500"
    }
}

export default function ReportsPage() {
    return (
        <div className="min-h-screen bg-background">
            <TopNav />
            <main className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Reports
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        AI-generated periodic analysis, performance tracking, and strategic recommendations
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
                    {/* Revenue vs Burn chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Revenue vs Burn Rate</CardTitle>
                            <CardDescription>Monthly comparison over last 6 months ($K)</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <BarChart data={monthlyMetrics}>
                                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 32% 91%)" vertical={false} />
                                        <XAxis
                                            dataKey="month"
                                            tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
                                            axisLine={false}
                                            tickLine={false}
                                        />
                                        <YAxis
                                            tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
                                            axisLine={false}
                                            tickLine={false}
                                            tickFormatter={(v) => `$${v}K`}
                                        />
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: "hsl(0 0% 100%)",
                                                border: "1px solid hsl(214 32% 91%)",
                                                borderRadius: "8px",
                                                fontSize: "12px",
                                            }}
                                            formatter={(v: number) => [`$${v}K`]}
                                        />
                                        <Legend />
                                        <Bar dataKey="revenue" name="Revenue" fill="#6366f1" radius={[4, 4, 0, 0]} />
                                        <Bar dataKey="burn" name="Burn Rate" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                                    </BarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Radar chart */}
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Performance Radar</CardTitle>
                            <CardDescription>Current scores vs. industry benchmark</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="h-64 w-full">
                                <ResponsiveContainer width="100%" height="100%">
                                    <RadarChart data={radarData} cx="50%" cy="50%" outerRadius="70%">
                                        <PolarGrid stroke="hsl(214 32% 91%)" />
                                        <PolarAngleAxis
                                            dataKey="metric"
                                            tick={{ fontSize: 11, fill: "hsl(215 16% 47%)" }}
                                        />
                                        <PolarRadiusAxis
                                            angle={90}
                                            domain={[0, 100]}
                                            tick={{ fontSize: 10, fill: "hsl(215 16% 47%)" }}
                                        />
                                        <Radar
                                            name="Your Score"
                                            dataKey="value"
                                            stroke="#6366f1"
                                            fill="#6366f1"
                                            fillOpacity={0.2}
                                            strokeWidth={2}
                                        />
                                        <Radar
                                            name="Benchmark"
                                            dataKey="benchmark"
                                            stroke="#94a3b8"
                                            fill="#94a3b8"
                                            fillOpacity={0.05}
                                            strokeWidth={1.5}
                                            strokeDasharray="4 4"
                                        />
                                        <Legend />
                                    </RadarChart>
                                </ResponsiveContainer>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Key Findings */}
                <div className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Key Findings</CardTitle>
                            <CardDescription>Analysis engine highlights from the latest report cycle</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                                {keyFindings.map((f) => (
                                    <div key={f.title} className={`rounded-lg border-l-4 p-4 ${getTypeStyles(f.type)}`}>
                                        <div className="flex items-center gap-2">
                                            <span className={`h-2 w-2 rounded-full ${getTypeDot(f.type)}`} />
                                            <span className="text-sm font-semibold text-foreground">{f.title}</span>
                                        </div>
                                        <p className="mt-1 pl-4 text-xs leading-relaxed text-muted-foreground">{f.body}</p>
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Report history */}
                <div className="mt-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Report History</CardTitle>
                            <CardDescription>Previous analysis reports and composite scores</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                    <thead>
                                        <tr className="border-b border-border">
                                            <th className="py-3 pr-4 text-left font-medium text-muted-foreground">Date</th>
                                            <th className="px-4 py-3 text-left font-medium text-muted-foreground">Report</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Score</th>
                                            <th className="px-4 py-3 text-right font-medium text-muted-foreground">Change</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {reportHistory.map((r) => (
                                            <tr key={r.id} className="border-b border-border last:border-0 transition-colors hover:bg-muted/50">
                                                <td className="py-3 pr-4 text-muted-foreground">{r.date}</td>
                                                <td className="px-4 py-3 font-medium text-foreground">{r.title}</td>
                                                <td className="px-4 py-3 text-right font-bold text-foreground">{r.score}</td>
                                                <td className={`px-4 py-3 text-right font-medium ${r.change.startsWith("+") ? "text-emerald-600" : "text-red-600"}`}>{r.change}</td>
                                            </tr>
                                        ))}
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
