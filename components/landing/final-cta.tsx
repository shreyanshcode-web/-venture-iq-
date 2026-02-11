import Link from "next/link"
import { Button } from "@/components/ui/button"

export function FinalCta() {
  return (
    <section className="border-t border-border bg-card py-24 md:py-32">
      <div className="mx-auto max-w-6xl px-6 text-center">
        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          Stop Building Blind.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
          Model your startup before you invest time or capital.
        </p>
        <div className="mt-8">
          <Link href="/dashboard">
            <Button size="lg">Start Your Analysis</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
