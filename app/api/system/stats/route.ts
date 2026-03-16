import { NextResponse } from "next/server"
import os from "os"
import { exec } from "child_process"
import { promisify } from "util"
import { prisma } from "@/lib/prisma"

const execAsync = promisify(exec)

export const dynamic = "force-dynamic"

export async function GET() {
    try {
        // Memory
        const totalMemory = os.totalmem()
        const freeMemory = os.freemem()
        const memoryUsage = ((totalMemory - freeMemory) / totalMemory) * 100

        // CPU (simple load avg or snapshot)
        const cpus = os.cpus()
        const cpuUsage = cpus.reduce((acc, cpu) => {
            const total = Object.values(cpu.times).reduce((a, b) => a + b, 0)
            const idle = cpu.times.idle
            return acc + ((total - idle) / total)
        }, 0) / cpus.length * 100

        // Uptime
        const uptime = os.uptime()

        // Disk Usage (Windows specific or cross-platform best effort)
        let diskUsage = 0
        try {
            const { stdout } = await execAsync("wmic logicaldisk where \"DeviceID='C:'\" get Size,FreeSpace /format:csv")
            const lines = stdout.trim().split("\r\r\n")
            if (lines.length > 1) {
                const [, free, size] = lines[1].split(",")
                diskUsage = ((Number(size) - Number(free)) / Number(size)) * 100
            }
        } catch (e) {
            console.error("Disk stat error:", e)
        }

        // Ollama Status Check
        let ollamaStatus = false
        let ollamaResponseTime = 0
        try {
            const controller = new AbortController()
            const timeoutId = setTimeout(() => controller.abort(), 1000)
            const startTime = Date.now()
            const res = await fetch("http://127.0.0.1:11434/api/tags", {
                method: "GET",
                signal: controller.signal
            })
            ollamaResponseTime = Date.now() - startTime
            clearTimeout(timeoutId)
            if (res.ok) ollamaStatus = true
        } catch (e) {
            // Ollama likely offline
        }

        const roundedCpu = Math.round(cpuUsage)
        const roundedMem = Math.round(memoryUsage)
        const totalMemGB = Math.round(totalMemory / (1024 * 1024 * 1024))
        const roundedDisk = Math.round(diskUsage)

        // Persist to SystemResourceLog
        try {
            await prisma.systemResourceLog.create({
                data: {
                    cpuUsage: roundedCpu,
                    memoryUsage: roundedMem,
                    totalMemoryGb: totalMemGB,
                    diskUsage: roundedDisk,
                    uptimeSeconds: uptime,
                },
            })
        } catch (e) {
            console.error("Failed to persist system resource log:", e)
        }

        // Persist to OllamaStatusLog
        try {
            await prisma.ollamaStatusLog.create({
                data: {
                    isOnline: ollamaStatus,
                    responseTimeMs: ollamaResponseTime || null,
                    modelsLoaded: null,
                },
            })
        } catch (e) {
            console.error("Failed to persist ollama status log:", e)
        }

        return NextResponse.json({
            cpuUsage: roundedCpu,
            memoryUsage: roundedMem,
            totalMemory: totalMemGB,
            diskUsage: roundedDisk,
            uptime,
            ollamaStatus,
        })

    } catch (error) {
        console.error("System stats error:", error)
        return NextResponse.json({ error: "Failed to fetch stats" }, { status: 500 })
    }
}
