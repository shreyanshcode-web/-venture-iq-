import {
    pgTable,
    text,
    timestamp,
    integer,
    jsonb,
    uuid,
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

// ── Users ──────────────────────────────────────────────
export const users = pgTable("users", {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name"),
    email: text("email").notNull().unique(),
    password: text("password"), // hashed password
    image: text("image"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
    projects: many(projects),
}));

// ── Projects ───────────────────────────────────────────
export const projects = pgTable("projects", {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
        .references(() => users.id)
        .notNull(),
    name: text("name").notNull(),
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
export const riskAssessments = pgTable("risk_assessments", {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
        .references(() => projects.id)
        .notNull(),
    marketRisk: integer("market_risk").notNull().default(0),
    fundingRisk: integer("funding_risk").notNull().default(0),
    teamRisk: integer("team_risk").notNull().default(0),
    productRisk: integer("product_risk").notNull().default(0),
    regulatoryRisk: integer("regulatory_risk").notNull().default(0),
    competitionRisk: integer("competition_risk").notNull().default(0),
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
export const simulations = pgTable("simulations", {
    id: uuid("id").defaultRandom().primaryKey(),
    projectId: uuid("project_id")
        .references(() => projects.id)
        .notNull(),
    scenarioType: text("scenario_type").notNull(), // 'conservative' | 'expected' | 'aggressive'
    simulationData: jsonb("simulation_data").notNull(), // Array of { year, p10, median, p90 }
    createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const simulationsRelations = relations(simulations, ({ one }) => ({
    project: one(projects, {
        fields: [simulations.projectId],
        references: [projects.id],
    }),
}));
