import Link from "next/link"
import { FooterGrid } from "@/components/three/footer-grid"

export function Footer() {
  return (
    <footer className="relative border-t border-slate-800 bg-slate-950 text-slate-400 overflow-hidden">
      {/* 3D Background */}
      <FooterGrid />

      <div className="container relative z-10 mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12 py-12 md:py-16">
        <div className="grid gap-12 sm:grid-cols-2 md:grid-cols-4 lg:gap-8">

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-100">Product</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="#features" className="hover:text-slate-200 transition-colors">Features</Link></li>
              <li><Link href="#pricing" className="hover:text-slate-200 transition-colors">Pricing</Link></li>
              <li><Link href="#validator" className="hover:text-slate-200 transition-colors">AI Validator</Link></li>
              <li><Link href="/dashboard" className="hover:text-slate-200 transition-colors">Dashboard</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-100">Company</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/about" className="hover:text-slate-200 transition-colors">About Us</Link></li>
              <li><Link href="/blog" className="hover:text-slate-200 transition-colors">Blog</Link></li>
              <li><Link href="/careers" className="hover:text-slate-200 transition-colors">Careers</Link></li>
              <li><Link href="/contact" className="hover:text-slate-200 transition-colors">Contact</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-100">Legal</h4>
            <ul className="space-y-3 text-sm">
              <li><Link href="/privacy" className="hover:text-slate-200 transition-colors">Privacy Policy</Link></li>
              <li><Link href="/terms" className="hover:text-slate-200 transition-colors">Terms of Service</Link></li>
              <li><Link href="/security" className="hover:text-slate-200 transition-colors">Security</Link></li>
            </ul>
          </div>

          <div className="space-y-4">
            <h4 className="text-sm font-semibold text-slate-100">Connect</h4>
            <div className="flex space-x-4">
              {/* Social Placeholders */}
              <div className="h-8 w-8 rounded bg-slate-800/50 hover:bg-slate-800 transition-colors cursor-pointer" />
              <div className="h-8 w-8 rounded bg-slate-800/50 hover:bg-slate-800 transition-colors cursor-pointer" />
              <div className="h-8 w-8 rounded bg-slate-800/50 hover:bg-slate-800 transition-colors cursor-pointer" />
            </div>
            <p className="text-xs text-slate-500 mt-4">
              © 2024 VentureIQ Inc.<br />All rights reserved.
            </p>
          </div>
        </div>

        <div className="mt-12 border-t border-slate-800 pt-8 text-center text-xs">
          Built with probabilistic intelligence.
        </div>
      </div>
    </footer>
  )
}
