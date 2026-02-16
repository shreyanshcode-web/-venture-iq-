"use client"

import { useState } from "react"
import { NeuralNetwork } from "@/components/three/neural-network"

export function AIValidator() {
    const [isTyping, setIsTyping] = useState(false)

    return (
        <section id="ai-validator" className="py-20 md:py-28">
            <div className="mx-auto max-w-6xl px-6">
                <div className="flex flex-col items-center gap-12 lg:flex-row lg:gap-16">
                    {/* Left — 3D neural network */}
                    <div className="w-full lg:w-1/2">
                        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border bg-card/50">
                            <NeuralNetwork isPulsing={isTyping} />
                        </div>
                    </div>

                    {/* Right — content + interactive input */}
                    <div className="w-full lg:w-1/2">
                        <h2 className="text-balance text-2xl font-bold tracking-tight text-foreground md:text-3xl">
                            AI-Powered Idea Validation
                        </h2>
                        <p className="mt-4 max-w-lg text-base leading-relaxed text-muted-foreground">
                            Our neural engine evaluates your startup idea across market demand,
                            competition density, and execution risk — delivering a structured
                            analytical report in seconds.
                        </p>

                        {/* Interactive input — triggers neural pulse */}
                        <div className="mt-8">
                            <label
                                htmlFor="idea-demo"
                                className="mb-2 block text-sm font-medium text-foreground"
                            >
                                Try it — describe your startup idea
                            </label>
                            <div className="flex gap-3">
                                <input
                                    id="idea-demo"
                                    type="text"
                                    placeholder="e.g. AI-powered compliance reporting for fintechs"
                                    className="flex-1 rounded-md border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    onFocus={() => setIsTyping(true)}
                                    onBlur={() => setIsTyping(false)}
                                    onChange={() => setIsTyping(true)}
                                />
                            </div>
                            <p className="mt-3 text-xs text-muted-foreground">
                                Watch the neural network respond as you type.
                            </p>
                        </div>

                        {/* Feature bullets */}
                        <div className="mt-8 space-y-3">
                            {[
                                "12 ML models analyzed simultaneously",
                                "Structured risk breakdown in seconds",
                                "LLM-powered strategic explanation",
                            ].map((item) => (
                                <div key={item} className="flex items-center gap-2.5 text-sm text-muted-foreground">
                                    <div className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-foreground/40" />
                                    {item}
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
