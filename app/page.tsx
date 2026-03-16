import { LandingNav } from "@/components/landing/nav"
import { Hero } from "@/components/landing/hero"
import { SocialProof } from "@/components/landing/social-proof"
import { Features } from "@/components/landing/features"
import { AIValidator } from "@/components/landing/ai-validator"
import { Analytics } from "@/components/landing/analytics"
import { HowItWorks } from "@/components/landing/how-it-works"
import { Enterprise } from "@/components/landing/enterprise"
import { FinalCta } from "@/components/landing/final-cta"
import { Contact } from "@/components/landing/contact"
import { Footer } from "@/components/landing/footer"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main>
        <Hero />
        <SocialProof />
        <Features />
        <AIValidator />
        <Analytics />
        <HowItWorks />
        <Enterprise />
        <FinalCta />
        <Contact />
      </main>
      <Footer />
    </div>
  )
}
