import { LandingNav } from "@/components/landing/nav"
import { Hero } from "@/components/landing/hero"
import { SocialProof } from "@/components/landing/social-proof"
import { Features } from "@/components/landing/features"
import { HowItWorks } from "@/components/landing/how-it-works"
import { Enterprise } from "@/components/landing/enterprise"
import { Pricing } from "@/components/landing/pricing"
import { Support } from "@/components/landing/support"
import { Contact } from "@/components/landing/contact"
import { Faq } from "@/components/landing/faq"
import { FinalCta } from "@/components/landing/final-cta"
import { Footer } from "@/components/landing/footer"

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-background">
      <LandingNav />
      <main>
        <Hero />
        <SocialProof />
        <Features />
        <HowItWorks />
        <Enterprise />
        <Pricing />
        <Support />
        <Contact />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
    </div>
  )
}
