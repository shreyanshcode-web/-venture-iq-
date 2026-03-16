import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { authConfig } from "./auth.config";

// Full auth config — extends the lightweight config with the actual
// authorize function that uses Node.js-only modules (prisma, bcrypt).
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
                    const user = await prisma.user.findUnique({
                        where: { email },
                        select: {
                            id: true,
                            name: true,
                            email: true,
                            avatarUrl: true,
                        },
                    });

                    if (!user) return null;

                    // TODO: In production, verify password hash here
                    // e.g. const match = await bcrypt.compare(password, user.password)
                    return {
                        id: user.id,
                        name: user.name,
                        email: user.email,
                        image: user.avatarUrl,
                    };
                }

                return null;
            },
        }),
    ],
});
