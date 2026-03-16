import React from "react"
import type { Metadata, Viewport } from "next"
import { Inter } from "next/font/google"

import "./globals.css"

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" })

export const metadata: Metadata = {
  title: "VentureIQ - Venture Analysis Dashboard",
  description:
    "Enterprise-grade venture analysis and risk assessment platform. Monitor success probability, capital runway, and strategic risks.",
}

export const viewport: Viewport = {
  themeColor: "#334155",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="font-sans antialiased" suppressHydrationWarning>{children}</body>
    </html>
  )
}
