"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ContactMesh } from "@/components/three/contact-mesh"
import { Mail, Clock, MapPin } from "lucide-react"

export function Contact() {
    return (
        <section id="contact" className="relative py-24 overflow-hidden border-t border-border bg-slate-50/50 dark:bg-slate-950/50">
            {/* 3D Background Element */}
            <div className="absolute top-0 right-0 w-1/2 h-full opacity-50 pointer-events-none">
                <ContactMesh />
            </div>

            <div className="container relative z-10 mx-auto max-w-[1280px] px-6 md:px-8 lg:px-12">
                <div className="grid gap-12 lg:grid-cols-2 lg:gap-8">
                    {/* Left: Contact Form */}
                    <div className="relative rounded-2xl border border-border/60 bg-background/60 p-8 shadow-[inset_0_1px_4px_rgba(0,0,0,0.02)] backdrop-blur-sm">
                        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-slate-100/50 to-transparent opacity-50" />

                        <h2 className="text-3xl font-semibold tracking-tight text-foreground">
                            Get in touch
                        </h2>
                        <p className="mt-2 text-muted-foreground">
                            Have questions about our venture analysis? We're here to help.
                        </p>

                        <form className="mt-8 space-y-6">
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div className="space-y-2">
                                    <label htmlFor="first-name" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                        First name
                                    </label>
                                    <Input id="first-name" placeholder="John" className="bg-background/80" />
                                </div>
                                <div className="space-y-2">
                                    <label htmlFor="last-name" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                        Last name
                                    </label>
                                    <Input id="last-name" placeholder="Doe" className="bg-background/80" />
                                </div>
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="email" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Email
                                </label>
                                <Input id="email" type="email" placeholder="john@example.com" className="bg-background/80" />
                            </div>
                            <div className="space-y-2">
                                <label htmlFor="message" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70">
                                    Message
                                </label>
                                <Textarea
                                    id="message"
                                    placeholder="How can we help you?"
                                    className="min-h-[120px] bg-background/80 resize-none"
                                />
                            </div>
                            <Button size="lg" className="w-full">
                                Send Message
                            </Button>
                        </form>
                    </div>

                    {/* Right: Company Details */}
                    <div className="flex flex-col justify-center space-y-8 pl-0 lg:pl-12">
                        <div>
                            <h3 className="text-lg font-medium text-foreground">Contact Information</h3>
                            <p className="mt-2 text-sm text-muted-foreground">
                                We generally respond within 24 hours on business days.
                            </p>
                        </div>

                        <div className="space-y-6">
                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-sm">
                                    <Mail className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-foreground">Email</p>
                                    <p className="text-sm text-muted-foreground">hello@ventureiq.io</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-sm">
                                    <Clock className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-foreground">Support Hours</p>
                                    <p className="text-sm text-muted-foreground">Mon-Fri, 9am - 6pm EST</p>
                                </div>
                            </div>

                            <div className="flex items-start gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-background shadow-sm">
                                    <MapPin className="h-5 w-5 text-muted-foreground" />
                                </div>
                                <div>
                                    <p className="text-sm font-medium text-foreground">Office</p>
                                    <p className="text-sm text-muted-foreground">
                                        123 Innovation Dr<br />
                                        San Francisco, CA 94103
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </section>
    )
}
