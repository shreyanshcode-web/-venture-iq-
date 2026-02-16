"use client"

import React, { useState, useCallback } from "react"
import { cn } from "@/lib/utils"

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

type DbEngine =
    | "postgresql"
    | "mysql"
    | "mongodb"
    | "redis"
    | "snowflake"
    | "bigquery"
    | "sqlite"
    | "elasticsearch"

type ConnectionStatus = "connected" | "disconnected" | "testing" | "error"

interface DbConnection {
    id: string
    name: string
    engine: DbEngine
    host: string
    port: string
    database: string
    username: string
    status: ConnectionStatus
    lastSync: string | null
    tables: number
    linkedToEngine: boolean
}

/* ------------------------------------------------------------------ */
/*  Seed data                                                          */
/* ------------------------------------------------------------------ */

const INITIAL_CONNECTIONS: DbConnection[] = [
    {
        id: "1",
        name: "Production Analytics",
        engine: "postgresql",
        host: "db.prod.ventureiq.io",
        port: "5432",
        database: "analytics_prod",
        username: "admin",
        status: "connected",
        lastSync: "2 min ago",
        tables: 47,
        linkedToEngine: true,
    },
    {
        id: "2",
        name: "User Activity Store",
        engine: "mongodb",
        host: "mongo.cluster.ventureiq.io",
        port: "27017",
        database: "user_events",
        username: "reader",
        status: "connected",
        lastSync: "10 min ago",
        tables: 23,
        linkedToEngine: true,
    },
    {
        id: "3",
        name: "Cache Layer",
        engine: "redis",
        host: "redis.ventureiq.io",
        port: "6379",
        database: "0",
        username: "default",
        status: "disconnected",
        lastSync: null,
        tables: 0,
        linkedToEngine: false,
    },
    {
        id: "4",
        name: "Data Warehouse",
        engine: "snowflake",
        host: "xy12345.us-east-1.snowflakecomputing.com",
        port: "443",
        database: "VENTURE_DW",
        username: "ETL_USER",
        status: "connected",
        lastSync: "1 hr ago",
        tables: 112,
        linkedToEngine: true,
    },
    {
        id: "5",
        name: "Search Index",
        engine: "elasticsearch",
        host: "es.ventureiq.io",
        port: "9200",
        database: "ventures",
        username: "elastic",
        status: "error",
        lastSync: null,
        tables: 8,
        linkedToEngine: false,
    },
]

/* ------------------------------------------------------------------ */
/*  DB-specific meta (color, icon, etc.)                               */
/* ------------------------------------------------------------------ */

const ENGINE_META: Record<
    DbEngine,
    { label: string; gradient: string; icon: React.ReactNode }
> = {
    postgresql: {
        label: "PostgreSQL",
        gradient: "from-blue-500 to-indigo-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <path d="M12 2C6.48 2 2 5.58 2 10c0 2.13 1.07 4.05 2.79 5.44L4 22l4.29-2.57C9.5 19.81 10.72 20 12 20c5.52 0 10-3.58 10-8s-4.48-8-10-8z" />
                <path d="M9 10h.01M12 10h.01M15 10h.01" strokeLinecap="round" />
            </svg>
        ),
    },
    mysql: {
        label: "MySQL",
        gradient: "from-orange-400 to-amber-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <ellipse cx="12" cy="6" rx="8" ry="3" />
                <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
                <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
            </svg>
        ),
    },
    mongodb: {
        label: "MongoDB",
        gradient: "from-green-500 to-emerald-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <path d="M12 2L4 7v10l8 5 8-5V7l-8-5z" />
                <path d="M12 22V12" />
                <path d="M12 12L4 7" />
                <path d="M12 12l8-5" />
            </svg>
        ),
    },
    redis: {
        label: "Redis",
        gradient: "from-red-500 to-rose-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <rect x="3" y="3" width="18" height="18" rx="3" />
                <path d="M8 12h8M12 8v8" strokeLinecap="round" />
            </svg>
        ),
    },
    snowflake: {
        label: "Snowflake",
        gradient: "from-cyan-400 to-sky-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <path d="M12 2v20M2 12h20M4.93 4.93l14.14 14.14M19.07 4.93L4.93 19.07" strokeLinecap="round" />
            </svg>
        ),
    },
    bigquery: {
        label: "BigQuery",
        gradient: "from-violet-500 to-purple-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <circle cx="11" cy="11" r="7" />
                <path d="M16 16l4.5 4.5" strokeLinecap="round" />
                <path d="M8 11h6M11 8v6" strokeLinecap="round" />
            </svg>
        ),
    },
    sqlite: {
        label: "SQLite",
        gradient: "from-slate-400 to-slate-600",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6z" />
                <path d="M14 2v6h6" />
                <path d="M8 13h8M8 17h5" strokeLinecap="round" />
            </svg>
        ),
    },
    elasticsearch: {
        label: "Elasticsearch",
        gradient: "from-yellow-400 to-orange-500",
        icon: (
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth={1.8}>
                <circle cx="11" cy="11" r="8" />
                <path d="M21 21l-4.35-4.35" strokeLinecap="round" />
            </svg>
        ),
    },
}

/* ------------------------------------------------------------------ */
/*  Status badge                                                       */
/* ------------------------------------------------------------------ */

function StatusBadge({ status }: { status: ConnectionStatus }) {
    const cfg: Record<
        ConnectionStatus,
        { dot: string; text: string; label: string }
    > = {
        connected: {
            dot: "bg-emerald-400 shadow-emerald-400/50 shadow-[0_0_6px]",
            text: "text-emerald-600",
            label: "Connected",
        },
        disconnected: {
            dot: "bg-slate-400",
            text: "text-slate-500",
            label: "Offline",
        },
        testing: {
            dot: "bg-amber-400 animate-pulse shadow-amber-400/50 shadow-[0_0_6px]",
            text: "text-amber-600",
            label: "Testing…",
        },
        error: {
            dot: "bg-red-500 shadow-red-400/50 shadow-[0_0_6px]",
            text: "text-red-600",
            label: "Error",
        },
    }
    const c = cfg[status]
    return (
        <span className="inline-flex items-center gap-1.5">
            <span className={cn("inline-block h-2 w-2 rounded-full", c.dot)} />
            <span className={cn("text-xs font-medium", c.text)}>{c.label}</span>
        </span>
    )
}

/* ------------------------------------------------------------------ */
/*  Add-connection modal                                               */
/* ------------------------------------------------------------------ */

const ENGINES: DbEngine[] = [
    "postgresql",
    "mysql",
    "mongodb",
    "redis",
    "snowflake",
    "bigquery",
    "sqlite",
    "elasticsearch",
]

function AddConnectionModal({
    open,
    onClose,
    onAdd,
}: {
    open: boolean
    onClose: () => void
    onAdd: (c: DbConnection) => void
}) {
    const [engine, setEngine] = useState<DbEngine>("postgresql")
    const [name, setName] = useState("")
    const [host, setHost] = useState("")
    const [port, setPort] = useState("")
    const [database, setDatabase] = useState("")
    const [username, setUsername] = useState("")

    const reset = () => {
        setEngine("postgresql")
        setName("")
        setHost("")
        setPort("")
        setDatabase("")
        setUsername("")
    }

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault()
        onAdd({
            id: crypto.randomUUID(),
            name: name || `${ENGINE_META[engine].label} Connection`,
            engine,
            host,
            port,
            database,
            username,
            status: "disconnected",
            lastSync: null,
            tables: 0,
            linkedToEngine: false,
        })
        reset()
        onClose()
    }

    if (!open) return null

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* backdrop */}
            <div
                className="absolute inset-0 bg-black/40 backdrop-blur-sm"
                onClick={onClose}
            />
            {/* modal */}
            <form
                onSubmit={handleSubmit}
                className="relative z-10 w-full max-w-lg rounded-2xl border border-border bg-card p-8 shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            >
                <h2 className="mb-6 text-xl font-bold text-foreground">
                    Add Database Connection
                </h2>

                {/* Engine selector — pill grid */}
                <label className="mb-2 block text-sm font-medium text-muted-foreground">
                    Database Engine
                </label>
                <div className="mb-5 grid grid-cols-4 gap-2">
                    {ENGINES.map((e) => {
                        const meta = ENGINE_META[e]
                        return (
                            <button
                                type="button"
                                key={e}
                                onClick={() => setEngine(e)}
                                className={cn(
                                    "flex flex-col items-center gap-1 rounded-xl border px-2 py-3 text-xs font-medium transition-all",
                                    engine === e
                                        ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary/30"
                                        : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:bg-muted"
                                )}
                            >
                                <span
                                    className={cn(
                                        "flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br text-white",
                                        meta.gradient
                                    )}
                                >
                                    {meta.icon}
                                </span>
                                {meta.label}
                            </button>
                        )
                    })}
                </div>

                {/* Fields */}
                <div className="space-y-4">
                    <InputField
                        label="Connection Name"
                        value={name}
                        onChange={setName}
                        placeholder="e.g. Production DB"
                    />
                    <div className="grid grid-cols-3 gap-3">
                        <div className="col-span-2">
                            <InputField
                                label="Host"
                                value={host}
                                onChange={setHost}
                                placeholder="db.example.com"
                                required
                            />
                        </div>
                        <InputField
                            label="Port"
                            value={port}
                            onChange={setPort}
                            placeholder="5432"
                            required
                        />
                    </div>
                    <InputField
                        label="Database"
                        value={database}
                        onChange={setDatabase}
                        placeholder="my_database"
                        required
                    />
                    <InputField
                        label="Username"
                        value={username}
                        onChange={setUsername}
                        placeholder="admin"
                        required
                    />
                    <InputField
                        label="Password"
                        value=""
                        onChange={() => { }}
                        placeholder="••••••••"
                        type="password"
                    />
                </div>

                <div className="mt-8 flex items-center justify-end gap-3">
                    <button
                        type="button"
                        onClick={() => {
                            reset()
                            onClose()
                        }}
                        className="rounded-lg px-4 py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition"
                    >
                        Cancel
                    </button>
                    <button
                        type="submit"
                        className="rounded-lg bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground shadow-md hover:opacity-90 transition"
                    >
                        Add Connection
                    </button>
                </div>
            </form>
        </div>
    )
}

function InputField({
    label,
    value,
    onChange,
    placeholder,
    required,
    type = "text",
}: {
    label: string
    value: string
    onChange: (v: string) => void
    placeholder?: string
    required?: boolean
    type?: string
}) {
    return (
        <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
                {label}
            </label>
            <input
                type={type}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                required={required}
                className="w-full rounded-lg border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/40 transition"
            />
        </div>
    )
}

/* ------------------------------------------------------------------ */
/*  Connection card                                                    */
/* ------------------------------------------------------------------ */

function ConnectionCard({
    conn,
    onToggleLink,
    onTest,
    onRemove,
}: {
    conn: DbConnection
    onToggleLink: (id: string) => void
    onTest: (id: string) => void
    onRemove: (id: string) => void
}) {
    const meta = ENGINE_META[conn.engine]
    return (
        <div
            className={cn(
                "group relative overflow-hidden rounded-2xl border transition-all duration-300",
                conn.linkedToEngine
                    ? "border-primary/30 bg-card shadow-lg shadow-primary/5 hover:shadow-xl hover:shadow-primary/10"
                    : "border-border bg-card hover:border-primary/20 hover:shadow-md"
            )}
        >
            {/* Gradient accent bar */}
            <div
                className={cn(
                    "absolute left-0 top-0 h-full w-1 rounded-l-2xl bg-gradient-to-b",
                    meta.gradient
                )}
            />

            <div className="p-5 pl-5">
                {/* Header row */}
                <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                        <span
                            className={cn(
                                "flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow-md",
                                meta.gradient
                            )}
                        >
                            {meta.icon}
                        </span>
                        <div>
                            <h3 className="text-sm font-semibold text-foreground leading-tight">
                                {conn.name}
                            </h3>
                            <p className="text-xs text-muted-foreground">{meta.label}</p>
                        </div>
                    </div>
                    <StatusBadge status={conn.status} />
                </div>

                {/* Details */}
                <div className="mt-4 grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                    <Detail label="Host" value={conn.host} />
                    <Detail label="Port" value={conn.port} />
                    <Detail label="Database" value={conn.database} />
                    <Detail
                        label="Tables"
                        value={conn.tables > 0 ? String(conn.tables) : "—"}
                    />
                </div>

                {/* Last sync */}
                {conn.lastSync && (
                    <p className="mt-3 text-[11px] text-muted-foreground">
                        Last synced: <span className="font-medium">{conn.lastSync}</span>
                    </p>
                )}

                {/* Actions */}
                <div className="mt-4 flex items-center gap-2 border-t border-border pt-4">
                    {/* Link toggle */}
                    <button
                        type="button"
                        onClick={() => onToggleLink(conn.id)}
                        className={cn(
                            "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition-all",
                            conn.linkedToEngine
                                ? "bg-primary/10 text-primary hover:bg-primary/20"
                                : "bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground"
                        )}
                    >
                        {/* link icon */}
                        <svg
                            viewBox="0 0 16 16"
                            className="h-3.5 w-3.5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <path
                                d="M6.5 9.5a3.5 3.5 0 005 0l2-2a3.5 3.5 0 00-5-5l-1 1"
                                strokeLinecap="round"
                            />
                            <path
                                d="M9.5 6.5a3.5 3.5 0 00-5 0l-2 2a3.5 3.5 0 005 5l1-1"
                                strokeLinecap="round"
                            />
                        </svg>
                        {conn.linkedToEngine ? "Linked" : "Link to Engine"}
                    </button>

                    {/* Test connection */}
                    <button
                        type="button"
                        onClick={() => onTest(conn.id)}
                        disabled={conn.status === "testing"}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted/80 hover:text-foreground transition disabled:opacity-40"
                    >
                        <svg
                            viewBox="0 0 16 16"
                            className={cn("h-3.5 w-3.5", conn.status === "testing" && "animate-spin")}
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <path
                                d="M14 8a6 6 0 11-2-4.47"
                                strokeLinecap="round"
                            />
                        </svg>
                        Test
                    </button>

                    {/* Remove */}
                    <button
                        type="button"
                        onClick={() => onRemove(conn.id)}
                        className="ml-auto rounded-lg p-1.5 text-muted-foreground/60 opacity-0 transition group-hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
                        aria-label="Remove connection"
                    >
                        <svg
                            viewBox="0 0 16 16"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <path d="M2 4h12M5.33 4V2.67a1.33 1.33 0 011.34-1.34h2.66a1.33 1.33 0 011.34 1.34V4M12.67 4v9.33a1.33 1.33 0 01-1.34 1.34H4.67a1.33 1.33 0 01-1.34-1.34V4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>
    )
}

function Detail({ label, value }: { label: string; value: string }) {
    return (
        <div className="min-w-0">
            <span className="block text-muted-foreground">{label}</span>
            <span className="block truncate font-medium text-foreground">
                {value}
            </span>
        </div>
    )
}

/* ------------------------------------------------------------------ */
/*  Analysis engine panel                                              */
/* ------------------------------------------------------------------ */

function AnalysisEnginePanel({
    linkedCount,
    totalTables,
}: {
    linkedCount: number
    totalTables: number
}) {
    return (
        <div className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card p-6">
            {/* decorative circles */}
            <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full bg-primary/5 blur-3xl" />
            <div className="pointer-events-none absolute -bottom-10 -left-10 h-32 w-32 rounded-full bg-primary/5 blur-2xl" />

            <div className="relative">
                <div className="flex items-center gap-3 mb-5">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-md">
                        <svg
                            viewBox="0 0 24 24"
                            className="h-5 w-5"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path
                                d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                            />
                        </svg>
                    </span>
                    <div>
                        <h2 className="text-lg font-bold text-foreground">Analysis Engine</h2>
                        <p className="text-xs text-muted-foreground">
                            Powered by VentureIQ ML Pipeline
                        </p>
                    </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                    <StatCard label="Linked Sources" value={String(linkedCount)} accent />
                    <StatCard label="Total Tables" value={linkedCount > 0 ? String(totalTables) : "—"} />
                    <StatCard
                        label="Engine Status"
                        value={linkedCount > 0 ? "Active" : "Idle"}
                        pulse={linkedCount > 0}
                    />
                </div>

                {linkedCount > 0 && (
                    <div className="mt-5">
                        <div className="mb-1 flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">Ingestion Progress</span>
                            <span className="font-medium text-foreground">78%</span>
                        </div>
                        <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                            <div
                                className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70 transition-all duration-1000"
                                style={{ width: "78%" }}
                            />
                        </div>
                    </div>
                )}
            </div>
        </div>
    )
}

function StatCard({
    label,
    value,
    accent,
    pulse,
}: {
    label: string
    value: string
    accent?: boolean
    pulse?: boolean
}) {
    return (
        <div className="rounded-xl bg-background/60 border border-border px-4 py-3 backdrop-blur">
            <p className="text-xs text-muted-foreground">{label}</p>
            <p
                className={cn(
                    "mt-0.5 text-xl font-bold",
                    accent ? "text-primary" : "text-foreground"
                )}
            >
                {pulse && (
                    <span className="relative mr-1.5 inline-block h-2 w-2 rounded-full bg-emerald-400">
                        <span className="absolute inset-0 animate-ping rounded-full bg-emerald-400 opacity-75" />
                    </span>
                )}
                {value}
            </p>
        </div>
    )
}

/* ------------------------------------------------------------------ */
/*  Main export                                                        */
/* ------------------------------------------------------------------ */

export function DatabaseConnections() {
    const [connections, setConnections] = useState<DbConnection[]>(INITIAL_CONNECTIONS)
    const [showModal, setShowModal] = useState(false)
    const [filter, setFilter] = useState<"all" | "linked" | "unlinked">("all")

    const handleAdd = useCallback((c: DbConnection) => {
        setConnections((prev) => [...prev, c])
    }, [])

    const handleToggleLink = useCallback((id: string) => {
        setConnections((prev) =>
            prev.map((c) =>
                c.id === id ? { ...c, linkedToEngine: !c.linkedToEngine } : c
            )
        )
    }, [])

    const handleTest = useCallback((id: string) => {
        setConnections((prev) =>
            prev.map((c) => (c.id === id ? { ...c, status: "testing" as ConnectionStatus } : c))
        )
        // simulate async test
        setTimeout(() => {
            setConnections((prev) =>
                prev.map((c) =>
                    c.id === id ? { ...c, status: "connected" as ConnectionStatus, lastSync: "just now" } : c
                )
            )
        }, 2000)
    }, [])

    const handleRemove = useCallback((id: string) => {
        setConnections((prev) => prev.filter((c) => c.id !== id))
    }, [])

    const filtered = connections.filter((c) => {
        if (filter === "linked") return c.linkedToEngine
        if (filter === "unlinked") return !c.linkedToEngine
        return true
    })

    const linkedCount = connections.filter((c) => c.linkedToEngine).length
    const totalTables = connections
        .filter((c) => c.linkedToEngine)
        .reduce((s, c) => s + c.tables, 0)

    return (
        <>
            {/* Analysis Engine Panel */}
            <AnalysisEnginePanel linkedCount={linkedCount} totalTables={totalTables} />

            {/* Toolbar */}
            <div className="mt-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div>
                    <h2 className="text-lg font-bold text-foreground">Data Sources</h2>
                    <p className="text-sm text-muted-foreground">
                        {connections.length} database{connections.length !== 1 && "s"} configured
                        {" · "}
                        {linkedCount} linked to analysis engine
                    </p>
                </div>
                <div className="flex items-center gap-3">
                    {/* Filter pills */}
                    <div className="flex items-center rounded-lg border border-border bg-muted/50 p-0.5">
                        {(["all", "linked", "unlinked"] as const).map((f) => (
                            <button
                                key={f}
                                type="button"
                                onClick={() => setFilter(f)}
                                className={cn(
                                    "rounded-md px-3 py-1 text-xs font-medium capitalize transition-all",
                                    filter === f
                                        ? "bg-card text-foreground shadow-sm"
                                        : "text-muted-foreground hover:text-foreground"
                                )}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    {/* Add button */}
                    <button
                        type="button"
                        onClick={() => setShowModal(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md hover:opacity-90 transition"
                    >
                        <svg
                            viewBox="0 0 16 16"
                            className="h-4 w-4"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={2}
                        >
                            <path d="M8 3v10M3 8h10" strokeLinecap="round" />
                        </svg>
                        Add Source
                    </button>
                </div>
            </div>

            {/* Connection cards grid */}
            <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filtered.map((c) => (
                    <ConnectionCard
                        key={c.id}
                        conn={c}
                        onToggleLink={handleToggleLink}
                        onTest={handleTest}
                        onRemove={handleRemove}
                    />
                ))}
                {filtered.length === 0 && (
                    <div className="col-span-full flex flex-col items-center justify-center rounded-2xl border border-dashed border-border py-16 text-center">
                        <svg
                            viewBox="0 0 24 24"
                            className="mb-3 h-10 w-10 text-muted-foreground/40"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth={1.5}
                        >
                            <ellipse cx="12" cy="6" rx="8" ry="3" />
                            <path d="M4 6v6c0 1.66 3.58 3 8 3s8-1.34 8-3V6" />
                            <path d="M4 12v6c0 1.66 3.58 3 8 3s8-1.34 8-3v-6" />
                        </svg>
                        <p className="text-sm font-medium text-muted-foreground">
                            No connections match this filter
                        </p>
                        <button
                            type="button"
                            onClick={() => setFilter("all")}
                            className="mt-2 text-xs font-medium text-primary hover:underline"
                        >
                            Show all connections
                        </button>
                    </div>
                )}
            </div>

            <AddConnectionModal
                open={showModal}
                onClose={() => setShowModal(false)}
                onAdd={handleAdd}
            />
        </>
    )
}
