"use client"

import { BarChart3D } from "@/components/three/bar-chart-3d"

export function Analytics() {
    return (
        <section id="analytics" className="py-20 md:py-28">
            <div className="mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12">
                <div className="flex flex-col items-center gap-12 lg:flex-row-reverse lg:gap-20">
                    {/* Right — 3D bar chart */}
                    <div className="w-full lg:w-1/2">
                        <div className="aspect-[4/3] overflow-hidden rounded-lg border border-border bg-card/50">
                            <BarChart3D />
                        </div>
                    </div>

                    {/* Left — content */}
                    <div className="w-full lg:w-1/2">
                        <h2 className="text-balance text-3xl font-bold tracking-tight text-foreground md:text-4xl lg:text-5xl">
                            Visual Analytics Dashboard
                        </h2>
                        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                            Visualize model performance across 12 trained classifiers. Compare
                            accuracy, ROC-AUC, and feature importance in an investor-grade
                            dashboard.
                        </p>

                        {/* Metric cards */}
                        <div className="mt-8 grid grid-cols-2 gap-4">
                            {[
                                { label: "Models Trained", value: "12" },
                                { label: "Cross-Validation", value: "5-fold" },
                                { label: "Best Selector", value: "ROC-AUC" },
                                { label: "Prediction Speed", value: "<100ms" },
                            ].map((metric) => (
                                <div
                                    key={metric.label}
                                    className="rounded-md border border-border bg-card p-4"
                                >
                                    <div className="text-xl font-bold text-foreground">
                                        {metric.value}
                                    </div>
                                    <div className="mt-1 text-xs text-muted-foreground">
                                        {metric.label}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
