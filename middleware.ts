import NextAuth from "next-auth";
import { authConfig } from "./auth.config";

// Middleware uses the LIGHTWEIGHT auth config only.
// No pg, bcrypt, or drizzle imports — safe for Edge runtime.
export default NextAuth(authConfig).auth;

export const config = {
    matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
