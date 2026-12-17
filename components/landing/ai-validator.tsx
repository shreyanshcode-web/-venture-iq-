"use client"

import { useState } from "react"
import { NeuralNetwork } from "@/components/three/neural-network"
import { getClientBackendUrl } from "@/lib/backend-url"

export function AIValidator() {

    const [isTyping, setIsTyping] = useState(false)
    const [idea, setIdea] = useState("")
    const [selectedModel, setSelectedModel] = useState("phi")
    const [isLoading, setIsLoading] = useState(false)
    const [response, setResponse] = useState<string | null>(null)

    const handleSubmit = async () => {
        if (!idea.trim()) return

        setIsLoading(true)
        setResponse(null)

        try {
            const res = await fetch(`${getClientBackendUrl()}/ideas`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    content: idea,
                    model: selectedModel,
                }),
            })

            const data = await res.json()
            if (res.ok) {
                setResponse(data.response)
            } else {
                setResponse("Error: " + (data.detail || "Failed to generate analysis"))
            }
        } catch (error) {
            setResponse("Error: Could not connect to backend.")
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <section id="ai-validator" className="py-20 md:py-28">
            <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12">
                <div className="flex flex-col items-center gap-12 lg:flex-row lg:gap-20">
                    {/* Left — 3D neural network */}
                    <div className="w-full lg:w-1/2">
                        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border bg-card/50">
                            <NeuralNetwork isPulsing={isTyping || isLoading} />
                        </div>
                    </div>

                    {/* Right — content + interactive input */}
                    <div className="w-full lg:w-1/2">
                        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
                            AI-Powered Idea Validation
                        </h2>
                        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                            Our neural engine evaluates your startup idea across market demand,
                            competition density, and execution risk — delivering a structured
                            analytical report in seconds.
                        </p>

                        {/* Interactive input — triggers neural pulse */}
                        <div className="mt-8 space-y-4">
                            <div className="flex flex-col gap-2">
                                <label
                                    htmlFor="idea-demo"
                                    className="text-sm font-medium text-foreground"
                                >
                                    Describe your startup idea
                                </label>
                                <div className="flex gap-2">
                                    <input
                                        id="idea-demo"
                                        type="text"
                                        value={idea}
                                        placeholder="e.g. AI-powered compliance reporting for fintechs"
                                        className="flex-1 rounded-md border border-border bg-background px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                        onFocus={() => setIsTyping(true)}
                                        onBlur={() => setIsTyping(false)}
                                        onChange={(e) => {
                                            setIdea(e.target.value)
                                            setIsTyping(true)
                                        }}
                                        onKeyDown={(e) => e.key === "Enter" && handleSubmit()}
                                    />
                                    <select
                                        value={selectedModel}
                                        onChange={(e) => setSelectedModel(e.target.value)}
                                        className="rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground focus:outline-none focus:ring-1 focus:ring-ring"
                                    >
                                        <option value="phi">Phi (Fast)</option>
                                        <option value="gemma">Gemma (Balanced)</option>
                                        <option value="tinyllama">TinyLlama (Lite)</option>
                                    </select>
                                </div>
                                <button
                                    onClick={handleSubmit}
                                    disabled={isLoading || !idea.trim()}
                                    className="self-start rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
                                >
                                    {isLoading ? "Validating..." : "Validate Idea"}
                                </button>
                            </div>

                            {response && (
                                <div className="max-h-60 overflow-y-auto rounded-md border border-border bg-card p-4 text-sm text-foreground shadow-sm">
                                    <pre className="whitespace-pre-wrap font-sans">{response}</pre>
                                </div>
                            )}

                            <p className="text-xs text-muted-foreground">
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
