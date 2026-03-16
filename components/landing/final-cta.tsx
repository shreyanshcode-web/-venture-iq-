import Link from "next/link"
import { Button } from "@/components/ui/button"

export function FinalCta() {
  return (
    <section className="border-t border-border bg-card py-24 md:py-32">
      <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12 text-center">
        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
          Stop Building Blind.
        </h2>
        <p className="mx-auto mt-4 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
          Model your startup before you build it.
        </p>
        <div className="mt-8">
          <Link href="/dashboard">
            <Button size="lg">Run Your First Analysis</Button>
          </Link>
        </div>
      </div>
    </section>
  )
}
