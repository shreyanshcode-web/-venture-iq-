"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

const metrics = [
  { label: "Monthly Burn", value: "$142K", sub: "+8% from last month" },
  { label: "Runway", value: "14 months", sub: "At current burn rate" },
  { label: "Break-even", value: "Q3 2027", sub: "Estimated projection" },
]

const data = [
  { month: "Jan", balance: 2400 },
  { month: "Feb", balance: 2260 },
  { month: "Mar", balance: 2100 },
  { month: "Apr", balance: 1950 },
  { month: "May", balance: 1820 },
  { month: "Jun", balance: 1700 },
  { month: "Jul", balance: 1580 },
  { month: "Aug", balance: 1470 },
  { month: "Sep", balance: 1380 },
  { month: "Oct", balance: 1300 },
  { month: "Nov", balance: 1230 },
  { month: "Dec", balance: 1180 },
]

export function CapitalRunway() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          {"Capital & Runway"}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {metrics.map((m) => (
            <div
              key={m.label}
              className="flex flex-col gap-1 rounded-lg border border-border p-4"
            >
              <span className="text-xs font-medium text-muted-foreground">
                {m.label}
              </span>
              <span className="text-xl font-bold text-foreground">
                {m.value}
              </span>
              <span className="text-xs text-muted-foreground">{m.sub}</span>
            </div>
          ))}
        </div>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="hsl(214 32% 91%)"
                vertical={false}
              />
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
                  borderRadius: "6px",
                  fontSize: "12px",
                  boxShadow: "none",
                }}
                formatter={(value: number) => [`$${value}K`, "Balance"]}
              />
              <Area
                type="monotone"
                dataKey="balance"
                stroke="hsl(215 25% 27%)"
                strokeWidth={2}
                fill="hsl(215 25% 27% / 0.08)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  )
}
