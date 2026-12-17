"use client"

import { useState, useEffect } from "react"
import { TopNav } from "@/components/top-nav"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { getClientBackendUrl } from "@/lib/backend-url"
import dynamic from "next/dynamic"

const DataOrb = dynamic(
    () => import("@/components/three/data-orb").then((m) => m.DataOrb),
    { ssr: false }
)

interface EngineStatus {
    running: boolean
    last_run_at: string | null
    next_run_at: string | null
    total_runs: number
    total_errors: number
    default_interval_seconds: number
}

export default function EnginePage() {
    const [status, setStatus] = useState<EngineStatus | null>(null)
    const [actionLoading, setActionLoading] = useState(false)

    async function fetchStatus() {
        try {
            const res = await fetch("/api/engine/status")
            const data = await res.json()
            setStatus(data)
        } catch {
            setStatus({
                running: false,
                last_run_at: null,
                next_run_at: null,
                total_runs: 0,
                total_errors: 0,
                default_interval_seconds: 60,
            })
        }
    }

    useEffect(() => {
        fetchStatus()
        const interval = setInterval(fetchStatus, 5000)
        return () => clearInterval(interval)
    }, [])

    async function handleAction(action: "start" | "stop" | "run-now") {
        setActionLoading(true)
        try {
            const backendUrl = getClientBackendUrl()
            await fetch(`${backendUrl}/engine/${action}`, { method: "POST" })
            await fetchStatus()
        } catch {
            // silently fail
        } finally {
            setActionLoading(false)
        }
    }

    const stats = status ? [
        { label: "Status", value: status.running ? "Running" : "Stopped", color: status.running ? "text-emerald-600" : "text-red-500" },
        { label: "Total Cycles", value: String(status.total_runs), color: "text-foreground" },
        { label: "Total Errors", value: String(status.total_errors), color: status.total_errors > 0 ? "text-amber-500" : "text-foreground" },
        { label: "Interval", value: `${status.default_interval_seconds}s`, color: "text-foreground" },
    ] : []

    return (
        <div className="min-h-screen bg-background">
            <TopNav />
            <main className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Analysis Engine
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Monitor and control the probabilistic analysis engine
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
                    {/* Engine visualisation */}
                    <Card className="lg:col-span-1">
                        <CardHeader>
                            <CardTitle className="text-base font-semibold">Engine Core</CardTitle>
                            <CardDescription>Real-time processing visualisation</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="relative aspect-square w-full">
                                <DataOrb />
                                {/* Status overlay */}
                                <div className="absolute inset-0 flex items-center justify-center">
                                    <div className={`h-3 w-3 rounded-full ${status?.running ? "bg-emerald-400 animate-pulse" : "bg-red-400"}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    {/* Controls + stats */}
                    <div className="flex flex-col gap-6 lg:col-span-2">
                        {/* Stats grid */}
                        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                            {stats.map((s) => (
                                <Card key={s.label}>
                                    <CardContent className="p-4">
                                        <p className="text-xs font-medium text-muted-foreground">{s.label}</p>
                                        <p className={`mt-1 text-2xl font-bold tracking-tight ${s.color}`}>{s.value}</p>
                                    </CardContent>
                                </Card>
                            ))}
                        </div>

                        {/* Controls */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold">Engine Controls</CardTitle>
                                <CardDescription>Start, stop, or trigger an immediate analysis cycle</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-wrap gap-3">
                                    <button
                                        onClick={() => handleAction("start")}
                                        disabled={actionLoading || status?.running}
                                        className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-40"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3" /></svg>
                                        Start Engine
                                    </button>
                                    <button
                                        onClick={() => handleAction("stop")}
                                        disabled={actionLoading || !status?.running}
                                        className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-40"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" /></svg>
                                        Stop Engine
                                    </button>
                                    <button
                                        onClick={() => handleAction("run-now")}
                                        disabled={actionLoading}
                                        className="inline-flex items-center gap-2 rounded-xl border border-border bg-card px-5 py-2.5 text-sm font-semibold text-foreground transition-colors hover:bg-muted disabled:opacity-40"
                                    >
                                        <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="23 4 23 10 17 10" /><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10" /></svg>
                                        Run Now
                                    </button>
                                </div>
                            </CardContent>
                        </Card>

                        {/* Timestamps */}
                        <Card>
                            <CardHeader>
                                <CardTitle className="text-base font-semibold">Timeline</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <div className="flex flex-col gap-3">
                                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                                        <span className="text-sm text-muted-foreground">Last run</span>
                                        <span className="text-sm font-medium text-foreground">
                                            {status?.last_run_at ? new Date(status.last_run_at).toLocaleString() : "Never"}
                                        </span>
                                    </div>
                                    <div className="flex items-center justify-between rounded-lg border border-border p-3">
                                        <span className="text-sm text-muted-foreground">Next scheduled</span>
                                        <span className="text-sm font-medium text-foreground">
                                            {status?.next_run_at ? new Date(status.next_run_at).toLocaleString() : "—"}
                                        </span>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    </div>
                </div>
            </main>
        </div>
    )
}
