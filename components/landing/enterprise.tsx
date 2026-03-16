import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"

const audiences = [
  "Founders validating ideas",
  "Accelerators screening startups",
  "Investors modeling risk",
  "Corporate innovation teams",
]

export function Enterprise() {
  return (
    <section id="enterprise" className="py-20 md:py-28">
      <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12">
        <Card className="mx-auto max-w-2xl border-border shadow-none">
          <CardHeader>
            <CardTitle className="text-balance text-xl font-bold tracking-tight md:text-2xl">
              Built for Serious Decision Makers.
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="flex flex-col gap-3">
              {audiences.map((item) => (
                <li key={item} className="flex items-center gap-3">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="flex-shrink-0 text-muted-foreground"
                    aria-hidden="true"
                  >
                    <path d="M5 12h14" />
                  </svg>
                  <span className="text-sm text-foreground md:text-base">
                    {item}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>
    </section>
  )
}
