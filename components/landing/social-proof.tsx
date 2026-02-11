export function SocialProof() {
  const logos = [
    "Sequoia",
    "Y Combinator",
    "Andreessen",
    "Techstars",
    "500 Global",
  ]

  return (
    <section className="border-y border-border bg-card py-12">
      <div className="mx-auto max-w-6xl px-6">
        <p className="mb-8 text-center text-sm font-medium text-muted-foreground">
          Designed for data-driven founders.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-x-12 gap-y-4">
          {logos.map((logo) => (
            <span
              key={logo}
              className="text-sm font-semibold tracking-wide text-muted-foreground/50"
            >
              {logo}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
