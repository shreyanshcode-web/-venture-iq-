export function DashboardMockup() {
  return (
    <div
      className="rounded-lg border border-border bg-card p-4 shadow-sm"
      aria-hidden="true"
    >
      {/* Mockup toolbar */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="h-2.5 w-2.5 rounded-full bg-destructive/40" />
          <div className="h-2.5 w-2.5 rounded-full bg-warning/40" />
          <div className="h-2.5 w-2.5 rounded-full bg-success/40" />
        </div>
        <div className="h-3 w-24 rounded bg-muted" />
      </div>

      {/* Probability card */}
      <div className="mb-3 rounded-md border border-border p-3">
        <div className="mb-1 h-2 w-28 rounded bg-muted" />
        <div className="mb-2 text-2xl font-bold tracking-tight text-foreground">
          42%
        </div>
        <div className="h-1.5 w-full rounded-full bg-muted">
          <div className="h-1.5 w-[42%] rounded-full bg-primary" />
        </div>
      </div>

      {/* Mini metrics row */}
      <div className="mb-3 grid grid-cols-3 gap-2">
        {[
          { label: "Burn Rate", value: "$48K/mo" },
          { label: "Runway", value: "14 mo" },
          { label: "Risk Score", value: "Medium" },
        ].map((metric) => (
          <div
            key={metric.label}
            className="rounded-md border border-border p-2"
          >
            <div className="mb-0.5 text-[10px] text-muted-foreground">
              {metric.label}
            </div>
            <div className="text-xs font-semibold text-foreground">
              {metric.value}
            </div>
          </div>
        ))}
      </div>

      {/* Mini chart */}
      <div className="rounded-md border border-border p-3">
        <div className="mb-2 h-2 w-20 rounded bg-muted" />
        <div className="flex items-end gap-1">
          {[40, 55, 35, 65, 50, 70, 60, 80, 72, 85, 68, 90].map(
            (height, i) => (
              <div
                key={i}
                className="flex-1 rounded-sm bg-primary/20"
                style={{ height: `${height * 0.5}px` }}
              >
                <div
                  className="w-full rounded-sm bg-primary/60"
                  style={{ height: `${height * 0.3}px`, marginTop: "auto" }}
                />
              </div>
            ),
          )}
        </div>
      </div>
    </div>
  )
}
