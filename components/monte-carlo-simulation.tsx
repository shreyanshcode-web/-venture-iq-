"use client"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts"

interface SimulationDataPoint {
  year: string;
  p10: number;
  median: number;
  p90: number;
}

interface MonteCarloSimulationProps {
  scenarios?: Record<string, SimulationDataPoint[]>;
}

const defaultConservative = [
  { year: "Y1", p10: 800, median: 1000, p90: 1200 },
  { year: "Y2", p10: 600, median: 900, p90: 1100 },
  { year: "Y3", p10: 400, median: 750, p90: 1000 },
  { year: "Y4", p10: 200, median: 550, p90: 850 },
  { year: "Y5", p10: 50, median: 350, p90: 700 },
]

const defaultExpected = [
  { year: "Y1", p10: 900, median: 1200, p90: 1500 },
  { year: "Y2", p10: 800, median: 1300, p90: 1800 },
  { year: "Y3", p10: 700, median: 1400, p90: 2200 },
  { year: "Y4", p10: 600, median: 1500, p90: 2800 },
  { year: "Y5", p10: 500, median: 1700, p90: 3500 },
]

const defaultAggressive = [
  { year: "Y1", p10: 1000, median: 1400, p90: 2000 },
  { year: "Y2", p10: 1100, median: 2000, p90: 3200 },
  { year: "Y3", p10: 1200, median: 2800, p90: 5000 },
  { year: "Y4", p10: 1300, median: 3800, p90: 7500 },
  { year: "Y5", p10: 1400, median: 5200, p90: 11000 },
]

const defaultScenarios: Record<string, SimulationDataPoint[]> = {
  conservative: defaultConservative,
  expected: defaultExpected,
  aggressive: defaultAggressive,
}

function SimChart({ data }: { data: SimulationDataPoint[] }) {
  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <CartesianGrid
            strokeDasharray="3 3"
            stroke="hsl(214 32% 91%)"
            vertical={false}
          />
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
            formatter={(value: number, name: string) => {
              const labels: Record<string, string> = {
                p90: "90th Percentile",
                median: "Median",
                p10: "10th Percentile",
              }
              return [`$${value}K`, labels[name] || name]
            }}
          />
          <Area
            type="monotone"
            dataKey="p90"
            stroke="hsl(215 25% 27% / 0.3)"
            strokeWidth={1}
            fill="hsl(215 25% 27% / 0.04)"
            strokeDasharray="4 4"
          />
          <Area
            type="monotone"
            dataKey="median"
            stroke="hsl(215 25% 27%)"
            strokeWidth={2}
            fill="hsl(215 25% 27% / 0.08)"
          />
          <Area
            type="monotone"
            dataKey="p10"
            stroke="hsl(215 16% 47% / 0.5)"
            strokeWidth={1}
            fill="hsl(215 16% 47% / 0.04)"
            strokeDasharray="4 4"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  )
}

export function MonteCarloSimulation({ scenarios = defaultScenarios }: MonteCarloSimulationProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">
          Monte Carlo Simulation
        </CardTitle>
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
  )
}
