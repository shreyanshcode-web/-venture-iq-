"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import {
    LogOut,
    Cpu,
    HardDrive,
    Activity,
    Clock,
    Server,
    User,
    Mail,
    Calendar
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { SettingsBackground } from "@/components/three/settings-background"
import { signOut } from "next-auth/react"

interface SystemStats {
    cpuUsage: number
    memoryUsage: number
    totalMemory: number
    diskUsage: number
    uptime: number
    ollamaStatus: boolean
}

function formatUptime(seconds: number) {
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    return `${h}h ${m}m`
}

export function SettingsDashboard({ user }: { user: any }) {
    const router = useRouter()
    const [stats, setStats] = useState<SystemStats | null>(null)
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await fetch("/api/system/stats")
                if (res.ok) {
                    const data = await res.json()
                    setStats(data)
                }
            } catch (error) {
                console.error("Failed to fetch stats", error)
            } finally {
                setLoading(false)
            }
        }

        fetchStats()
        const interval = setInterval(fetchStats, 5000)
        return () => clearInterval(interval)
    }, [])

    const handleLogout = async () => {
        await signOut({ redirect: false })
        router.push("/login")
    }

    return (
        <div className="relative min-h-[calc(100vh-3.5rem)] w-full overflow-hidden p-6 md:p-12">
            <SettingsBackground />

            <div className="mx-auto max-w-6xl grid grid-cols-1 gap-8 md:grid-cols-3">

                {/* Left Column: Profile */}
                <div className="md:col-span-1 space-y-6">
                    <Card className="border-slate-200 shadow-sm bg-white/80 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2 text-slate-800">
                                <User className="h-5 w-5 text-slate-500" />
                                Profile
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex flex-col items-center py-4">
                                <div className="h-20 w-20 rounded-full bg-slate-100 flex items-center justify-center text-2xl font-bold text-slate-600 mb-3 border border-slate-200">
                                    {user.name?.[0]?.toUpperCase() || "U"}
                                </div>
                                <h3 className="text-lg font-semibold text-slate-900">{user.name}</h3>
                                <p className="text-sm text-slate-500">{user.email}</p>
                            </div>

                            <div className="space-y-3 pt-4 border-t border-slate-100">
                                <div className="flex items-center justify-between text-sm">
                                    <span className="flex items-center gap-2 text-slate-500">
                                        <Mail className="h-4 w-4" /> Email
                                    </span>
                                    <span className="font-medium text-slate-700 truncate max-w-[150px]">{user.email}</span>
                                </div>
                                <div className="flex items-center justify-between text-sm">
                                    <span className="flex items-center gap-2 text-slate-500">
                                        <Calendar className="h-4 w-4" /> Joined
                                    </span>
                                    <span className="font-medium text-slate-700">Dec 2024</span>
                                </div>
                            </div>

                            <Button
                                variant="destructive"
                                className="w-full mt-6"
                                onClick={handleLogout}
                            >
                                <LogOut className="mr-2 h-4 w-4" /> Logout
                            </Button>
                        </CardContent>
                    </Card>

                    {/* System Status Summary */}
                    <Card className="border-slate-200 shadow-sm bg-white/80 backdrop-blur-sm">
                        <CardHeader>
                            <CardTitle className="text-slate-800">System Status</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center gap-3">
                                <div className={`h-3 w-3 rounded-full ${stats?.ollamaStatus ? 'bg-emerald-500 animate-pulse' : 'bg-red-500'}`} />
                                <span className="font-medium text-slate-700">
                                    {stats?.ollamaStatus ? "All Systems Operational" : "Degraded Performance"}
                                </span>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Resource Monitor */}
                <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">

                    {/* CPU */}
                    <Card className="border-slate-200 shadow-sm bg-white/90 backdrop-blur-md transition-all hover:shadow-md hover:-translate-y-1">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-slate-600">CPU Usage</CardTitle>
                            <Cpu className="h-4 w-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stats ? `${stats.cpuUsage}%` : "..."}</div>
                            <p className="text-xs text-slate-500 mt-1">12 Cores Active</p>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
                                <div
                                    className="h-full bg-indigo-500 transition-all duration-500"
                                    style={{ width: `${stats?.cpuUsage || 0}%` }}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Memory */}
                    <Card className="border-slate-200 shadow-sm bg-white/90 backdrop-blur-md transition-all hover:shadow-md hover:-translate-y-1">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-slate-600">Memory Usage</CardTitle>
                            <Activity className="h-4 w-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stats ? `${stats.memoryUsage}%` : "..."}</div>
                            <p className="text-xs text-slate-500 mt-1">
                                {stats ? `${Math.round((stats.memoryUsage / 100) * stats.totalMemory)}GB / ${stats.totalMemory}GB` : "Calculating..."}
                            </p>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
                                <div
                                    className="h-full bg-emerald-500 transition-all duration-500"
                                    style={{ width: `${stats?.memoryUsage || 0}%` }}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Disk */}
                    <Card className="border-slate-200 shadow-sm bg-white/90 backdrop-blur-md transition-all hover:shadow-md hover:-translate-y-1">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-slate-600">Disk Usage</CardTitle>
                            <HardDrive className="h-4 w-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stats ? `${stats.diskUsage}%` : "..."}</div>
                            <p className="text-xs text-slate-500 mt-1">NVMe SSD (C:)</p>
                            <div className="h-1.5 w-full bg-slate-100 rounded-full mt-3 overflow-hidden">
                                <div
                                    className="h-full bg-amber-500 transition-all duration-500"
                                    style={{ width: `${stats?.diskUsage || 0}%` }}
                                />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Uptime */}
                    <Card className="border-slate-200 shadow-sm bg-white/90 backdrop-blur-md transition-all hover:shadow-md hover:-translate-y-1">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-slate-600">System Uptime</CardTitle>
                            <Clock className="h-4 w-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="text-2xl font-bold text-slate-900">{stats ? formatUptime(stats.uptime) : "..."}</div>
                            <p className="text-xs text-slate-500 mt-1">Continuous Operation</p>
                        </CardContent>
                    </Card>

                    {/* Ollama Status */}
                    <Card className="border-slate-200 shadow-sm bg-white/90 backdrop-blur-md transition-all hover:shadow-md hover:-translate-y-1 sm:col-span-2">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                            <CardTitle className="text-sm font-medium text-slate-600">AI Engine Status (Ollama)</CardTitle>
                            <Server className="h-4 w-4 text-slate-500" />
                        </CardHeader>
                        <CardContent>
                            <div className="flex items-center justify-between">
                                <div>
                                    <div className="text-2xl font-bold text-slate-900">
                                        {stats ? (stats.ollamaStatus ? "Online" : "Offline") : "Checking..."}
                                    </div>
                                    <p className="text-xs text-slate-500 mt-1">Host: localhost:11434</p>
                                </div>
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center ${stats?.ollamaStatus ? 'bg-emerald-100' : 'bg-red-100'}`}>
                                    <div className={`h-3 w-3 rounded-full ${stats?.ollamaStatus ? 'bg-emerald-600' : 'bg-red-600'}`} />
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                </div>
            </div>
        </div>
    )
}
