import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"

export function SuccessProbability() {
  return (
    <Card>
      <CardHeader>
        <CardDescription>Venture Success Probability</CardDescription>
        <CardTitle className="text-5xl font-bold tracking-tight text-foreground">
          42%
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm font-medium text-foreground">
          Probability of surviving 3 years
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          Based on current burn rate, market conditions, and competitive
          landscape analysis across 1,200 comparable ventures.
        </p>
      </CardContent>
    </Card>
  )
}
