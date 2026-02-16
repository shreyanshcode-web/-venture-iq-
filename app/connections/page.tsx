import { TopNav } from "@/components/top-nav"
import { DatabaseConnections } from "@/components/database-connections"
import type { Metadata } from "next"

export const metadata: Metadata = {
    title: "Database Connections — VentureIQ",
    description:
        "Connect and manage databases linked to the VentureIQ analysis engine. Supports PostgreSQL, MySQL, MongoDB, Snowflake, and more.",
}

export default function DatabaseConnectionsPage() {
    return (
        <div className="min-h-screen bg-background">
            <TopNav />
            <main className="mx-auto max-w-7xl px-6 py-8">
                <div className="mb-8">
                    <h1 className="text-2xl font-bold tracking-tight text-foreground">
                        Database Connections
                    </h1>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Connect your data sources to the VentureIQ analysis engine for
                        automated risk scoring, forecasting, and AI-driven insights.
                    </p>
                </div>
                <DatabaseConnections />
            </main>
        </div>
    )
}
