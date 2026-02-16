"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Send, Plus, MessageSquare, Bot, User, AlertCircle, Trash2 } from "lucide-react";

/* ------------------------------------------------------------------ */
/*  Types                                                              */
/* ------------------------------------------------------------------ */

interface Message {
    id: string;
    role: "user" | "assistant";
    content: string;
    createdAt: string;
}

interface SessionSummary {
    id: string;
    title: string | null;
    createdAt: string;
    updatedAt: string;
    _count: { messages: number };
}

/* ------------------------------------------------------------------ */
/*  Constants                                                          */
/* ------------------------------------------------------------------ */

// TODO: Replace with real authenticated user id
const CURRENT_USER_ID = 1;

const MODEL_OPTIONS = [
    { value: "gemma:2", label: "Gemma 2" },
    { value: "phi", label: "Phi" },
    { value: "tinyllama", label: "TinyLlama" },
];

/* ------------------------------------------------------------------ */
/*  Components                                                         */
/* ------------------------------------------------------------------ */

function TypingIndicator() {
    return (
        <div className="flex items-start gap-3 px-4 py-3">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Bot size={16} />
            </div>
            <div className="flex items-center gap-1.5 rounded-2xl rounded-tl-sm bg-muted px-4 py-3">
                <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:0ms]" />
                <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:150ms]" />
                <span className="inline-block h-2 w-2 animate-bounce rounded-full bg-muted-foreground/60 [animation-delay:300ms]" />
            </div>
        </div>
    );
}

function MessageBubble({ message }: { message: Message }) {
    const isUser = message.role === "user";

    return (
        <div className={`flex items-start gap-3 px-4 py-3 ${isUser ? "flex-row-reverse" : ""}`}>
            <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${isUser ? "bg-primary/10 text-primary" : "bg-primary text-primary-foreground"
                    }`}
            >
                {isUser ? <User size={16} /> : <Bot size={16} />}
            </div>

            <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${isUser
                        ? "rounded-tr-sm bg-primary text-primary-foreground"
                        : "rounded-tl-sm bg-muted text-foreground"
                    }`}
            >
                {isUser ? (
                    <p className="whitespace-pre-wrap">{message.content}</p>
                ) : (
                    <pre className="whitespace-pre-wrap font-sans">{message.content}</pre>
                )}
                <p
                    className={`mt-1.5 text-[10px] ${isUser ? "text-primary-foreground/60" : "text-muted-foreground/60"
                        }`}
                >
                    {new Date(message.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                    })}
                </p>
            </div>
        </div>
    );
}

/* ------------------------------------------------------------------ */
/*  Page                                                               */
/* ------------------------------------------------------------------ */

export default function ChatPage() {
    const [sessions, setSessions] = useState<SessionSummary[]>([]);
    const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState("");
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [model, setModel] = useState("gemma:2");
    const [sidebarOpen, setSidebarOpen] = useState(true);

    const scrollRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLTextAreaElement>(null);

    /* ---- Load sessions on mount ---- */
    useEffect(() => {
        fetchSessions();
    }, []);

    /* ---- Scroll to bottom ---- */
    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages.length, isLoading]);

    /* ---- Focus input on session change ---- */
    useEffect(() => {
        inputRef.current?.focus();
    }, [activeSessionId]);

    /* ---- API helpers ---- */

    const fetchSessions = async () => {
        try {
            const res = await fetch(`/api/chat/sessions?userId=${CURRENT_USER_ID}`);
            const data = await res.json();
            if (data.success) setSessions(data.sessions);
        } catch {
            /* silent — sidebar will just be empty */
        }
    };

    const loadSessionMessages = async (sessionId: string) => {
        setActiveSessionId(sessionId);
        setMessages([]);
        setError(null);
        try {
            const res = await fetch(
                `/api/chat/messages?sessionId=${sessionId}&userId=${CURRENT_USER_ID}`
            );
            const data = await res.json();
            if (data.success) setMessages(data.messages);
        } catch {
            setError("Failed to load messages.");
        }
    };

    const handleNewChat = useCallback(() => {
        setActiveSessionId(null);
        setMessages([]);
        setError(null);
    }, []);

    const handleDeleteSession = useCallback(
        async (sessionId: string) => {
            try {
                await fetch("/api/chat/sessions", {
                    method: "DELETE",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ sessionId, userId: CURRENT_USER_ID }),
                });
                setSessions((prev) => prev.filter((s) => s.id !== sessionId));
                if (activeSessionId === sessionId) {
                    setActiveSessionId(null);
                    setMessages([]);
                }
            } catch {
                setError("Failed to delete session.");
            }
        },
        [activeSessionId]
    );

    /* ---- Send message ---- */
    const handleSend = useCallback(async () => {
        const text = input.trim();
        if (!text || isLoading) return;

        setError(null);
        setInput("");

        // Optimistic user message
        const tempUserMsg: Message = {
            id: `temp-${Date.now()}`,
            role: "user",
            content: text,
            createdAt: new Date().toISOString(),
        };
        setMessages((prev) => [...prev, tempUserMsg]);
        setIsLoading(true);

        try {
            const res = await fetch("/api/chat", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    userId: CURRENT_USER_ID,
                    sessionId: activeSessionId || undefined,
                    message: text,
                    model,
                }),
            });

            const data = await res.json();

            if (!data.success) {
                setError(data.error || "Something went wrong.");
                // Keep sessionId if returned even on error
                if (data.sessionId && !activeSessionId) {
                    setActiveSessionId(data.sessionId);
                }
                return;
            }

            // If a new session was created, set it active and refresh sidebar
            if (!activeSessionId && data.sessionId) {
                setActiveSessionId(data.sessionId);
                fetchSessions();
            }

            const aiMsg: Message = {
                id: `ai-${Date.now()}`,
                role: "assistant",
                content: data.reply,
                createdAt: new Date().toISOString(),
            };
            setMessages((prev) => [...prev, aiMsg]);
        } catch {
            setError("Network error. Could not reach the server.");
        } finally {
            setIsLoading(false);
        }
    }, [input, isLoading, activeSessionId, model]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            handleSend();
        }
    };

    /* ================================================================ */
    /*  JSX                                                              */
    /* ================================================================ */

    return (
        <div className="flex h-screen w-full overflow-hidden bg-background">
            {/* ====== Sidebar ====== */}
            <aside
                className={`${sidebarOpen ? "w-72" : "w-0"
                    } flex flex-col border-r border-border bg-card transition-all duration-200 overflow-hidden shrink-0`}
            >
                <div className="flex h-14 items-center justify-between border-b border-border px-4">
                    <h2 className="text-sm font-semibold tracking-tight text-foreground">Chat History</h2>
                    <button
                        onClick={handleNewChat}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        title="New Chat"
                    >
                        <Plus size={18} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-2">
                    {sessions.length === 0 && (
                        <p className="px-3 py-8 text-center text-xs text-muted-foreground">
                            No conversations yet.
                            <br />
                            Start a new chat to begin.
                        </p>
                    )}
                    {sessions.map((s) => (
                        <div
                            key={s.id}
                            className={`group relative mb-1 flex cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2.5 text-sm transition-colors ${s.id === activeSessionId
                                    ? "bg-muted font-medium text-foreground"
                                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
                                }`}
                            onClick={() => loadSessionMessages(s.id)}
                        >
                            <MessageSquare size={14} className="shrink-0" />
                            <span className="flex-1 truncate">{s.title || "Untitled"}</span>
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteSession(s.id);
                                }}
                                className="hidden h-6 w-6 items-center justify-center rounded text-muted-foreground/60 transition-colors hover:bg-destructive/10 hover:text-destructive group-hover:flex"
                                title="Delete"
                            >
                                <Trash2 size={13} />
                            </button>
                        </div>
                    ))}
                </div>

                {/* Model selector */}
                <div className="border-t border-border p-3">
                    <label className="mb-1.5 block text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                        Model
                    </label>
                    <select
                        value={model}
                        onChange={(e) => setModel(e.target.value)}
                        className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none transition-colors focus:ring-2 focus:ring-ring"
                    >
                        {MODEL_OPTIONS.map((m) => (
                            <option key={m.value} value={m.value}>
                                {m.label}
                            </option>
                        ))}
                    </select>
                </div>
            </aside>

            {/* ====== Main ====== */}
            <main className="flex flex-1 flex-col overflow-hidden">
                {/* Top bar */}
                <header className="flex h-14 shrink-0 items-center gap-3 border-b border-border bg-card px-4">
                    <button
                        onClick={() => setSidebarOpen((v) => !v)}
                        className="flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground lg:hidden"
                    >
                        <MessageSquare size={18} />
                    </button>
                    <div className="flex items-center gap-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-primary-foreground">
                            <Bot size={15} />
                        </div>
                        <div>
                            <h1 className="text-sm font-semibold leading-none text-foreground">VentureIQ</h1>
                            <p className="text-[11px] text-muted-foreground">AI Idea Validator</p>
                        </div>
                    </div>
                </header>

                {/* Messages */}
                <div ref={scrollRef} className="flex-1 overflow-y-auto">
                    {messages.length === 0 && !isLoading ? (
                        <div className="flex h-full flex-col items-center justify-center gap-4 p-6 text-center">
                            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                <Bot size={32} />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-foreground">
                                    Validate Your Startup Idea
                                </h2>
                                <p className="mt-1 max-w-md text-sm text-muted-foreground">
                                    Describe your startup concept and VentureIQ will analyze market demand,
                                    competition, feasibility, risks, and give you a survival probability score.
                                </p>
                            </div>
                            <div className="mt-2 grid w-full max-w-lg gap-2">
                                {[
                                    "An AI-powered personal stylist app for men",
                                    "A marketplace for renting heavy construction equipment",
                                    "A SaaS tool that auto-generates legal contracts for freelancers",
                                ].map((idea) => (
                                    <button
                                        key={idea}
                                        onClick={() => {
                                            setInput(idea);
                                            inputRef.current?.focus();
                                        }}
                                        className="rounded-lg border border-border bg-card px-4 py-3 text-left text-sm text-muted-foreground transition-colors hover:border-primary/30 hover:bg-muted hover:text-foreground"
                                    >
                                        {idea}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        <div className="mx-auto max-w-3xl py-4">
                            {messages.map((msg) => (
                                <MessageBubble key={msg.id} message={msg} />
                            ))}
                            {isLoading && <TypingIndicator />}
                        </div>
                    )}
                </div>

                {/* Error banner */}
                {error && (
                    <div className="mx-4 mb-2 flex items-center gap-2 rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-2.5 text-sm text-destructive">
                        <AlertCircle size={16} className="shrink-0" />
                        <span className="flex-1">{error}</span>
                        <button
                            onClick={() => setError(null)}
                            className="text-xs font-medium underline underline-offset-2 hover:no-underline"
                        >
                            Dismiss
                        </button>
                    </div>
                )}

                {/* Input bar */}
                <div className="shrink-0 border-t border-border bg-card p-4">
                    <div className="mx-auto flex max-w-3xl items-end gap-3">
                        <textarea
                            ref={inputRef}
                            value={input}
                            onChange={(e) => setInput(e.target.value)}
                            onKeyDown={handleKeyDown}
                            placeholder="Describe your startup idea…"
                            rows={1}
                            className="flex-1 resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted-foreground outline-none transition-colors focus:ring-2 focus:ring-ring"
                            style={{ maxHeight: 160 }}
                            onInput={(e) => {
                                const el = e.currentTarget;
                                el.style.height = "auto";
                                el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
                            }}
                        />
                        <button
                            onClick={handleSend}
                            disabled={isLoading || input.trim().length === 0}
                            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground transition-opacity disabled:opacity-40"
                            title="Send"
                        >
                            <Send size={18} />
                        </button>
                    </div>
                    <p className="mx-auto mt-2 max-w-3xl text-center text-[11px] text-muted-foreground">
                        VentureIQ may produce inaccurate analysis. Always validate with real market data.
                    </p>
                </div>
            </main>
        </div>
    );
}
