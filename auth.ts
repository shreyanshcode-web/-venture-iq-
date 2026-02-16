import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { authConfig } from "./auth.config";

// Full auth config — extends the lightweight config with the actual
// authorize function that uses Node.js-only modules (pg, bcrypt, drizzle).
// This file must NEVER be imported from middleware.ts.

export const { auth, signIn, signOut, handlers } = NextAuth({
    ...authConfig,
    providers: [
        Credentials({
            credentials: {
                email: { label: "Email", type: "email" },
                password: { label: "Password", type: "password" },
            },
            async authorize(credentials) {
                const parsedCredentials = z
                    .object({ email: z.string().email(), password: z.string().min(6) })
                    .safeParse(credentials);

                if (parsedCredentials.success) {
                    const { email } = parsedCredentials.data;
                    const result = await db
                        .select()
                        .from(users)
                        .where(eq(users.email, email));

                    const user = result[0];
                    if (!user) return null;

                    // TODO: In production, verify password hash here
                    // e.g. const match = await bcrypt.compare(password, user.password)
                    return {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        image: user.image,
                    };
                }

                return null;
            },
        }),
    ],
});
