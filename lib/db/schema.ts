import {
    mysqlTable,
    text,
    timestamp,
    int,
    json,
    varchar,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";
import { randomUUID } from "crypto";

// ── Users ──────────────────────────────────────────────
export const users = mysqlTable("users", {
    id: varchar("id", { length: 36 })
        .$defaultFn(() => randomUUID())
        .primaryKey(),
    name: text("name"),
    email: varchar("email", { length: 255 }).notNull().unique(),
    password: text("password"), // hashed password
    image: text("image"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
    projects: many(projects),
}));

// ── Projects ───────────────────────────────────────────
export const projects = mysqlTable("projects", {
    id: varchar("id", { length: 36 })
        .$defaultFn(() => randomUUID())
        .primaryKey(),
    userId: varchar("user_id", { length: 36 })
        .references(() => users.id)
        .notNull(),
    name: varchar("name", { length: 255 }).notNull(),
    description: text("description"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const projectsRelations = relations(projects, ({ one, many }) => ({
    user: one(users, { fields: [projects.userId], references: [users.id] }),
    riskAssessments: many(riskAssessments),
    simulations: many(simulations),
}));

// ── Risk Assessments ───────────────────────────────────
export const riskAssessments = mysqlTable("risk_assessments", {
    id: varchar("id", { length: 36 })
        .$defaultFn(() => randomUUID())
        .primaryKey(),
    projectId: varchar("project_id", { length: 36 })
        .references(() => projects.id)
        .notNull(),
    marketRisk: int("market_risk").notNull().default(0),
    fundingRisk: int("funding_risk").notNull().default(0),
    teamRisk: int("team_risk").notNull().default(0),
    productRisk: int("product_risk").notNull().default(0),
    regulatoryRisk: int("regulatory_risk").notNull().default(0),
    competitionRisk: int("competition_risk").notNull().default(0),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const riskAssessmentsRelations = relations(
    riskAssessments,
    ({ one }) => ({
        project: one(projects, {
            fields: [riskAssessments.projectId],
            references: [projects.id],
        }),
    })
);

// ── Monte Carlo Simulations ────────────────────────────
export const simulations = mysqlTable("simulations", {
    id: varchar("id", { length: 36 })
        .$defaultFn(() => randomUUID())
        .primaryKey(),
    projectId: varchar("project_id", { length: 36 })
        .references(() => projects.id)
        .notNull(),
    scenarioType: varchar("scenario_type", { length: 50 }).notNull(), // 'conservative' | 'expected' | 'aggressive'
    simulationData: json("simulation_data").notNull(), // Array of { year, p10, median, p90 }
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const simulationsRelations = relations(simulations, ({ one }) => ({
    project: one(projects, {
        fields: [simulations.projectId],
        references: [projects.id],
    }),
}));
