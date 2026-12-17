const RENDER_PRODUCTION_BACKEND_URL = "https://venture-iq-api.onrender.com";
const LOCAL_BACKEND_URL = "http://localhost:8000";

function normalizeUrl(url: string): string {
    return url.trim().replace(/\/+$/, "");
}

/**
 * Resolve the FastAPI backend URL for server-side Next.js route handlers.
 */
export function getServerBackendUrl(): string {
    const configured =
        process.env.BACKEND_URL ||
        process.env.FASTAPI_URL ||
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL;

    if (configured && configured.trim().length > 0) {
        return normalizeUrl(configured);
    }

    return process.env.NODE_ENV === "production"
        ? RENDER_PRODUCTION_BACKEND_URL
        : LOCAL_BACKEND_URL;
}

/**
 * Resolve the FastAPI backend URL for browser client components.
 */
export function getClientBackendUrl(): string {
    const configured =
        process.env.NEXT_PUBLIC_BACKEND_URL ||
        process.env.NEXT_PUBLIC_API_URL;

    if (configured && configured.trim().length > 0) {
        return normalizeUrl(configured);
    }

    if (typeof window !== "undefined") {
        const host = window.location.hostname;
        if (host === "localhost" || host === "127.0.0.1") {
            return LOCAL_BACKEND_URL;
        }
        return RENDER_PRODUCTION_BACKEND_URL;
    }

    return process.env.NODE_ENV === "production"
        ? RENDER_PRODUCTION_BACKEND_URL
        : LOCAL_BACKEND_URL;
}
