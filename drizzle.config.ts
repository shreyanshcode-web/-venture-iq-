import { defineConfig } from "drizzle-kit";
import * as dotenv from "dotenv";

dotenv.config({ path: ".env" });

if (!process.env.DATABASE_URL) {
    console.log("🔴 Cannot find database url, using default");
}

export default defineConfig({
    schema: "./lib/db/schema.ts",
    out: "./migrations",
    dialect: "mysql",
    dbCredentials: {
        url: process.env.DATABASE_URL || "mysql://root:root@localhost:3306/ventureiq",
    },
});
