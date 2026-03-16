// ============================================================================
// VentureIQ — Database Seed & Verification Script
// Seeds every table with test data and verifies all tables acquire data.
// Run: npx tsx prisma/seed.ts
// ============================================================================

import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
    console.log("🚀 VentureIQ — Database Seed & Verification\n");
    console.log("=".repeat(60));

    // ────────────────────────────────────────────────────────────
    // 1. SEED DATA
    // ────────────────────────────────────────────────────────────

    console.log("\n📦 SEEDING DATA...\n");

    // ── User ──
    const user = await prisma.user.upsert({
        where: { email: "admin@ventureiq.dev" },
        update: {},
        create: {
            name: "Admin User",
            email: "admin@ventureiq.dev",
            password: "$2b$10$dummyhashedpasswordforseeding1234567890",
            role: "ADMIN",
            emailVerified: new Date(),
        },
    });
    console.log("  ✅ User created:", user.id);

    const analyst = await prisma.user.upsert({
        where: { email: "analyst@ventureiq.dev" },
        update: {},
        create: {
            name: "Data Analyst",
            email: "analyst@ventureiq.dev",
            password: "$2b$10$dummyhashedpasswordforseeding0987654321",
            role: "ANALYST",
        },
    });
    console.log("  ✅ Analyst created:", analyst.id);

    // ── Session ──
    const session = await prisma.session.create({
        data: {
            userId: user.id,
            token: "seed-session-token-" + Date.now(),
            ipAddress: "127.0.0.1",
            userAgent: "VentureIQ-Seed/1.0",
            expiresAt: new Date(Date.now() + 86400000),
        },
    });
    console.log("  ✅ Session created:", session.id);

    // ── OAuthAccount ──
    const oauth = await prisma.oAuthAccount.create({
        data: {
            userId: user.id,
            provider: "google",
            providerAccountId: "google-uid-123456",
            accessToken: "ya29.seed-access-token",
            refreshToken: "1//seed-refresh-token",
            tokenExpiresAt: new Date(Date.now() + 3600000),
        },
    });
    console.log("  ✅ OAuthAccount created:", oauth.id);

    // ── PasswordResetToken ──
    const pwToken = await prisma.passwordResetToken.create({
        data: {
            userId: user.id,
            token: "pw-reset-token-" + Date.now(),
            expiresAt: new Date(Date.now() + 3600000),
        },
    });
    console.log("  ✅ PasswordResetToken created:", pwToken.id);

    // ── EmailVerificationToken ──
    const emailToken = await prisma.emailVerificationToken.create({
        data: {
            userId: analyst.id,
            token: "email-verify-token-" + Date.now(),
            expiresAt: new Date(Date.now() + 86400000),
        },
    });
    console.log("  ✅ EmailVerificationToken created:", emailToken.id);

    // ── UserProfile ──
    const profile = await prisma.userProfile.upsert({
        where: { userId: user.id },
        update: {},
        create: {
            userId: user.id,
            bio: "Platform administrator and lead architect of VentureIQ.",
            company: "VentureIQ Inc.",
            jobTitle: "CTO",
            location: "San Francisco, CA",
            website: "https://ventureiq.dev",
            timezone: "America/Los_Angeles",
        },
    });
    console.log("  ✅ UserProfile created:", profile.id);

    // ── UserPreference ──
    const pref = await prisma.userPreference.upsert({
        where: { userId: user.id },
        update: {},
        create: {
            userId: user.id,
            theme: "dark",
            language: "en",
            emailNotifications: true,
            pushNotifications: true,
            defaultAiModel: "llama3.2",
        },
    });
    console.log("  ✅ UserPreference created:", pref.id);

    // ── ApiKey ──
    const apiKey = await prisma.apiKey.create({
        data: {
            userId: user.id,
            name: "Production API Key",
            keyHash: "sha256-seed-key-hash-" + Date.now(),
            prefix: "viq_",
            scopes: JSON.stringify(["read", "write", "admin"]),
            expiresAt: new Date(Date.now() + 365 * 86400000),
        },
    });
    console.log("  ✅ ApiKey created:", apiKey.id);

    // ── FeatureFlag ──
    const featureFlag = await prisma.featureFlag.create({
        data: {
            name: "ml_pipeline_v2",
            description: "Enable the new ML pipeline with advanced hyperparameter tuning",
            isEnabled: true,
            rolloutPercent: 50,
        },
    });
    console.log("  ✅ FeatureFlag created:", featureFlag.id);

    // ── UserFeatureFlag ──
    const userFlag = await prisma.userFeatureFlag.create({
        data: {
            userId: user.id,
            featureFlagId: featureFlag.id,
            isEnabled: true,
        },
    });
    console.log("  ✅ UserFeatureFlag created:", userFlag.id);

    // ── ChatSession ──
    const chatSession = await prisma.chatSession.create({
        data: {
            userId: user.id,
            title: "Startup Validation: FinTech SaaS",
            aiModel: "llama3.2",
            totalTokens: 1520,
            totalCost: 0.00076,
        },
    });
    console.log("  ✅ ChatSession created:", chatSession.id);

    // ── Message ──
    const msg1 = await prisma.message.create({
        data: {
            sessionId: chatSession.id,
            role: "USER",
            content: "Analyze the market viability of a B2B fintech SaaS targeting SMBs in Southeast Asia.",
            tokenCount: 25,
        },
    });
    const msg2 = await prisma.message.create({
        data: {
            sessionId: chatSession.id,
            role: "ASSISTANT",
            content:
                "The Southeast Asian B2B fintech market shows strong growth potential. Key factors include rising digital adoption among SMBs, government support for financial inclusion, and a $70B+ addressable market by 2025...",
            tokenCount: 1495,
            latencyMs: 2340,
            costUsd: 0.00076,
            aiModel: "llama3.2",
        },
    });
    console.log("  ✅ Messages created:", msg1.id, msg2.id);

    // ── AiModel ──
    const aiModel = await prisma.aiModel.create({
        data: {
            name: "llama3.2-seed",
            provider: "ollama",
            description: "Meta Llama 3.2 — open-weight LLM for general-purpose chat and reasoning",
            isActive: true,
            costPerToken: 0.0000005,
            maxTokens: 128000,
        },
    });
    console.log("  ✅ AiModel created:", aiModel.id);

    // ── AiModelVersion ──
    const aiVersion = await prisma.aiModelVersion.create({
        data: {
            aiModelId: aiModel.id,
            version: "3.2.1",
            releaseNotes: "Improved reasoning and reduced hallucination rates.",
            parameterCount: "70B",
            quantization: "Q4_K_M",
            isDefault: true,
        },
    });
    console.log("  ✅ AiModelVersion created:", aiVersion.id);

    // ── AiModelPerformanceLog ──
    const aiPerf = await prisma.aiModelPerformanceLog.create({
        data: {
            aiModelId: aiModel.id,
            testName: "MMLU Benchmark",
            avgLatencyMs: 1850,
            avgTokensPerSec: 42.5,
            accuracyScore: 0.792,
            errorRate: 0.015,
            sampleCount: 5000,
        },
    });
    console.log("  ✅ AiModelPerformanceLog created:", aiPerf.id);

    // ── AiModelUsageAnalytics ──
    const aiUsage = await prisma.aiModelUsageAnalytics.create({
        data: {
            aiModelId: aiModel.id,
            periodStart: new Date("2026-02-17T00:00:00Z"),
            periodEnd: new Date("2026-02-17T23:59:59Z"),
            requestCount: 342,
            totalTokens: 512000,
            totalCostUsd: 0.256,
            avgLatencyMs: 1920,
            errorCount: 3,
            uniqueUsers: 47,
        },
    });
    console.log("  ✅ AiModelUsageAnalytics created:", aiUsage.id);

    // ── Dataset ──
    const dataset = await prisma.dataset.create({
        data: {
            userId: user.id,
            name: "Startup Funding Rounds 2020-2025",
            description: "Comprehensive dataset of startup funding rounds with 50k+ entries",
            filePath: "/data/uploads/startup_funding_2020_2025.csv",
            fileName: "startup_funding_2020_2025.csv",
            fileType: "csv",
            fileSizeBytes: BigInt(48_500_000),
            rowCount: 52340,
            columnCount: 18,
            status: "COMPLETED",
            checksumSha256: "a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2c3d4e5f6a1b2",
        },
    });
    console.log("  ✅ Dataset created:", dataset.id);

    // ── DatasetMetadata ──
    const dsMeta = await prisma.datasetMetadata.create({
        data: {
            datasetId: dataset.id,
            columnName: "funding_amount_usd",
            dataType: "float",
            nullCount: 120,
            uniqueCount: 38921,
            meanValue: 5250000.0,
            minValue: "10000",
            maxValue: "500000000",
            sampleValues: JSON.stringify([1500000, 3200000, 750000, 28000000]),
        },
    });
    console.log("  ✅ DatasetMetadata created:", dsMeta.id);

    // ── MlExperimentLog ──
    const experiment = await prisma.mlExperimentLog.create({
        data: {
            userId: user.id,
            datasetId: dataset.id,
            experimentName: "Startup Success Predictor v1",
            algorithm: "xgboost",
            hyperparameters: JSON.stringify({
                max_depth: 8,
                learning_rate: 0.05,
                n_estimators: 500,
                subsample: 0.8,
            }),
            status: "COMPLETED",
            completedAt: new Date(),
            durationMs: 45200,
        },
    });
    console.log("  ✅ MlExperimentLog created:", experiment.id);

    // ── TrainedModel ──
    const trainedModel = await prisma.trainedModel.create({
        data: {
            userId: user.id,
            datasetId: dataset.id,
            experimentId: experiment.id,
            name: "startup-success-xgb-v1",
            algorithm: "xgboost",
            framework: "scikit-learn",
            modelFilePath: "/models/startup_success_xgb_v1.joblib",
            status: "COMPLETED",
            trainingDurationMs: 45200,
        },
    });
    console.log("  ✅ TrainedModel created:", trainedModel.id);

    // ── TrainedModelMetric ──
    const metrics = await Promise.all([
        prisma.trainedModelMetric.create({
            data: { trainedModelId: trainedModel.id, metricName: "accuracy", metricValue: 0.9234, split: "test" },
        }),
        prisma.trainedModelMetric.create({
            data: { trainedModelId: trainedModel.id, metricName: "f1_score", metricValue: 0.9112, split: "test" },
        }),
        prisma.trainedModelMetric.create({
            data: { trainedModelId: trainedModel.id, metricName: "roc_auc", metricValue: 0.9587, split: "test" },
        }),
    ]);
    console.log("  ✅ TrainedModelMetrics created:", metrics.length, "records");

    // ── ModelComparison ──
    const comparison = await prisma.modelComparison.create({
        data: {
            trainedModelId: trainedModel.id,
            comparedModelId: "baseline-random-forest-v0",
            metricName: "accuracy",
            modelAValue: 0.9234,
            modelBValue: 0.8756,
            winner: "A",
            notes: "XGBoost outperforms Random Forest baseline by 4.78% on accuracy",
        },
    });
    console.log("  ✅ ModelComparison created:", comparison.id);

    // ── PredictionHistory ──
    const prediction = await prisma.predictionHistory.create({
        data: {
            userId: user.id,
            trainedModelId: trainedModel.id,
            inputData: JSON.stringify({
                funding_amount: 2500000,
                industry: "fintech",
                region: "southeast_asia",
                team_size: 12,
                revenue_growth: 0.35,
            }),
            outputData: JSON.stringify({ prediction: "success", probability: 0.87 }),
            confidenceScore: 0.87,
            latencyMs: 45,
        },
    });
    console.log("  ✅ PredictionHistory created:", prediction.id);

    // ── FeatureImportance ──
    const featureImps = await Promise.all([
        prisma.featureImportance.create({
            data: { trainedModelId: trainedModel.id, featureName: "funding_amount", importance: 0.2341, rank: 1 },
        }),
        prisma.featureImportance.create({
            data: { trainedModelId: trainedModel.id, featureName: "revenue_growth", importance: 0.1987, rank: 2 },
        }),
        prisma.featureImportance.create({
            data: { trainedModelId: trainedModel.id, featureName: "team_size", importance: 0.1523, rank: 3 },
        }),
    ]);
    console.log("  ✅ FeatureImportance created:", featureImps.length, "records");

    // ── SystemResourceLog ──
    const sysLog = await prisma.systemResourceLog.create({
        data: {
            resourceType: "CPU",
            usagePercent: 45.2,
            totalAmount: BigInt(16000),
            usedAmount: BigInt(7232),
            hostname: "ventureiq-prod-01",
        },
    });
    console.log("  ✅ SystemResourceLog created:", sysLog.id);

    // ── OllamaStatusLog ──
    const ollamaLog = await prisma.ollamaStatusLog.create({
        data: {
            status: "ONLINE",
            endpoint: "http://100.65.197.105:11434",
            responseTimeMs: 125,
            loadedModels: JSON.stringify(["llama3.2:latest", "codellama:13b"]),
            gpuUtilization: 62.5,
        },
    });
    console.log("  ✅ OllamaStatusLog created:", ollamaLog.id);

    // ── ApiResponseLog ──
    const apiLog = await prisma.apiResponseLog.create({
        data: {
            method: "POST",
            path: "/api/chat",
            statusCode: 200,
            responseTimeMs: 2340,
            ipAddress: "127.0.0.1",
            userId: user.id,
            userAgent: "Mozilla/5.0 VentureIQ-Client/1.0",
        },
    });
    console.log("  ✅ ApiResponseLog created:", apiLog.id);

    // ── SubscriptionPlan ──
    const freePlan = await prisma.subscriptionPlan.create({
        data: {
            name: "Free",
            description: "Get started with basic features",
            priceMonthly: 0,
            priceYearly: 0,
            maxChatSessions: 10,
            maxDatasets: 2,
            maxApiCalls: 100,
            maxStorageBytes: BigInt(104857600), // 100 MB
            features: JSON.stringify(["basic_chat", "dataset_upload", "community_support"]),
            sortOrder: 0,
        },
    });
    const proPlan = await prisma.subscriptionPlan.create({
        data: {
            name: "Pro",
            description: "For serious startup analysts",
            priceMonthly: 49.0,
            priceYearly: 470.0,
            maxChatSessions: null,
            maxDatasets: 50,
            maxApiCalls: 10000,
            maxStorageBytes: BigInt(10737418240), // 10 GB
            features: JSON.stringify(["unlimited_chat", "ml_pipeline", "priority_support", "api_access"]),
            sortOrder: 1,
        },
    });
    console.log("  ✅ SubscriptionPlans created:", freePlan.id, proPlan.id);

    // ── UserSubscription ──
    const subscription = await prisma.userSubscription.upsert({
        where: { userId: user.id },
        update: {},
        create: {
            userId: user.id,
            planId: proPlan.id,
            status: "ACTIVE",
            currentPeriodStart: new Date("2026-02-01"),
            currentPeriodEnd: new Date("2026-03-01"),
        },
    });
    console.log("  ✅ UserSubscription created:", subscription.id);

    // ── PaymentHistory ──
    const payment = await prisma.paymentHistory.create({
        data: {
            userId: user.id,
            amountCents: 4900,
            currency: "USD",
            status: "SUCCEEDED",
            paymentMethod: "card",
            externalId: "ch_seed_stripe_123",
            description: "Pro Plan — February 2026",
            paidAt: new Date(),
        },
    });
    console.log("  ✅ PaymentHistory created:", payment.id);

    // ── UsageBillingRecord ──
    const usageBilling = await prisma.usageBillingRecord.create({
        data: {
            userId: user.id,
            resourceType: "token",
            quantity: 512000,
            unitPrice: 0.0000005,
            totalPrice: 0.256,
            periodStart: new Date("2026-02-01"),
            periodEnd: new Date("2026-02-28"),
        },
    });
    console.log("  ✅ UsageBillingRecord created:", usageBilling.id);

    // ── Invoice ──
    const invoice = await prisma.invoice.create({
        data: {
            userId: user.id,
            invoiceNumber: "VIQ-2026-001",
            status: "PAID",
            subtotalCents: 4900,
            taxCents: 0,
            totalCents: 4900,
            currency: "USD",
            dueDate: new Date("2026-02-15"),
            paidAt: new Date("2026-02-14"),
        },
    });
    console.log("  ✅ Invoice created:", invoice.id);

    // ── ContactMessage ──
    const contact = await prisma.contactMessage.create({
        data: {
            userId: null,
            name: "Jane Doe",
            email: "jane@example.com",
            subject: "Integration inquiry",
            message: "Hi, I'm interested in your API for my startup accelerator program. Can we discuss?",
        },
    });
    console.log("  ✅ ContactMessage created:", contact.id);

    // ── SupportTicket ──
    const ticket = await prisma.supportTicket.create({
        data: {
            userId: user.id,
            subject: "ML Pipeline timeout on large dataset",
            description:
                "When uploading a dataset larger than 500MB, the ML pipeline times out after 60 seconds. Expected: should process or queue for background.",
            status: "OPEN",
            priority: "HIGH",
        },
    });
    console.log("  ✅ SupportTicket created:", ticket.id);

    // ── TicketResponse ──
    const ticketResp = await prisma.ticketResponse.create({
        data: {
            ticketId: ticket.id,
            userId: user.id,
            content: "We've identified the bottleneck. Deploying a fix with background processing for large uploads.",
            isInternal: true,
        },
    });
    console.log("  ✅ TicketResponse created:", ticketResp.id);

    // ── LoginAttempt ──
    const loginOk = await prisma.loginAttempt.create({
        data: {
            userId: user.id,
            email: user.email,
            status: "SUCCESS",
            ipAddress: "127.0.0.1",
            userAgent: "Mozilla/5.0 Chrome/120",
        },
    });
    const loginFail = await prisma.loginAttempt.create({
        data: {
            userId: null,
            email: "hacker@evil.com",
            status: "FAILED",
            ipAddress: "203.0.113.42",
            userAgent: "curl/8.0",
            failureReason: "invalid_credentials",
        },
    });
    console.log("  ✅ LoginAttempts created:", loginOk.id, loginFail.id);

    // ── RateLimitLog ──
    const rateLimit = await prisma.rateLimitLog.create({
        data: {
            ipAddress: "203.0.113.42",
            endpoint: "/api/chat",
            limitType: "ip",
            limitValue: 60,
            requestCount: 61,
            windowMs: 60000,
        },
    });
    console.log("  ✅ RateLimitLog created:", rateLimit.id);

    // ── AuditLog ──
    const audit = await prisma.auditLog.create({
        data: {
            userId: user.id,
            action: "CREATE",
            entityType: "Dataset",
            entityId: dataset.id,
            description: "Uploaded startup funding dataset",
            ipAddress: "127.0.0.1",
        },
    });
    console.log("  ✅ AuditLog created:", audit.id);

    // ── UserActivity ──
    const activity = await prisma.userActivity.create({
        data: {
            userId: user.id,
            eventType: "page_view",
            eventName: "viewed_ml_pipeline_dashboard",
            pagePath: "/dashboard/ml-pipeline",
            metadata: JSON.stringify({ referrer: "/dashboard" }),
        },
    });
    console.log("  ✅ UserActivity created:", activity.id);

    // ── SessionAnalytics ──
    const sessionAn = await prisma.sessionAnalytics.create({
        data: {
            userId: user.id,
            sessionStart: new Date(Date.now() - 3600000),
            sessionEnd: new Date(),
            durationMs: 3600000,
            pageViewCount: 24,
            actionsCount: 8,
            entryPage: "/dashboard",
            exitPage: "/dashboard/ml-pipeline",
            deviceType: "desktop",
            browser: "Chrome 120",
            os: "Windows 11",
        },
    });
    console.log("  ✅ SessionAnalytics created:", sessionAn.id);

    // ── FeatureUsageMetric ──
    const featureUsage = await prisma.featureUsageMetric.create({
        data: {
            featureName: "chat",
            periodStart: new Date("2026-02-17T00:00:00Z"),
            periodEnd: new Date("2026-02-17T23:59:59Z"),
            usageCount: 1280,
            uniqueUsers: 89,
            avgDurationMs: 45000,
        },
    });
    console.log("  ✅ FeatureUsageMetric created:", featureUsage.id);

    // ── DashboardUsageLog ──
    const dashLog = await prisma.dashboardUsageLog.create({
        data: {
            userId: user.id,
            dashboardName: "ML Pipeline Overview",
            widgetName: "Model Accuracy Chart",
            action: "view",
            durationMs: 12000,
            metadata: JSON.stringify({ filters: { dateRange: "last_30_days" } }),
        },
    });
    console.log("  ✅ DashboardUsageLog created:", dashLog.id);

    // ────────────────────────────────────────────────────────────
    // 2. VERIFY ALL TABLES
    // ────────────────────────────────────────────────────────────

    console.log("\n" + "=".repeat(60));
    console.log("\n🔍 VERIFYING ALL TABLES...\n");

    const tables: { name: string; count: () => Promise<number> }[] = [
        { name: "User", count: () => prisma.user.count() },
        { name: "Session", count: () => prisma.session.count() },
        { name: "OAuthAccount", count: () => prisma.oAuthAccount.count() },
        { name: "PasswordResetToken", count: () => prisma.passwordResetToken.count() },
        { name: "EmailVerificationToken", count: () => prisma.emailVerificationToken.count() },
        { name: "UserProfile", count: () => prisma.userProfile.count() },
        { name: "UserPreference", count: () => prisma.userPreference.count() },
        { name: "ApiKey", count: () => prisma.apiKey.count() },
        { name: "FeatureFlag", count: () => prisma.featureFlag.count() },
        { name: "UserFeatureFlag", count: () => prisma.userFeatureFlag.count() },
        { name: "ChatSession", count: () => prisma.chatSession.count() },
        { name: "Message", count: () => prisma.message.count() },
        { name: "AiModel", count: () => prisma.aiModel.count() },
        { name: "AiModelVersion", count: () => prisma.aiModelVersion.count() },
        { name: "AiModelPerformanceLog", count: () => prisma.aiModelPerformanceLog.count() },
        { name: "AiModelUsageAnalytics", count: () => prisma.aiModelUsageAnalytics.count() },
        { name: "Dataset", count: () => prisma.dataset.count() },
        { name: "DatasetMetadata", count: () => prisma.datasetMetadata.count() },
        { name: "MlExperimentLog", count: () => prisma.mlExperimentLog.count() },
        { name: "TrainedModel", count: () => prisma.trainedModel.count() },
        { name: "TrainedModelMetric", count: () => prisma.trainedModelMetric.count() },
        { name: "ModelComparison", count: () => prisma.modelComparison.count() },
        { name: "PredictionHistory", count: () => prisma.predictionHistory.count() },
        { name: "FeatureImportance", count: () => prisma.featureImportance.count() },
        { name: "SystemResourceLog", count: () => prisma.systemResourceLog.count() },
        { name: "OllamaStatusLog", count: () => prisma.ollamaStatusLog.count() },
        { name: "ApiResponseLog", count: () => prisma.apiResponseLog.count() },
        { name: "SubscriptionPlan", count: () => prisma.subscriptionPlan.count() },
        { name: "UserSubscription", count: () => prisma.userSubscription.count() },
        { name: "PaymentHistory", count: () => prisma.paymentHistory.count() },
        { name: "UsageBillingRecord", count: () => prisma.usageBillingRecord.count() },
        { name: "Invoice", count: () => prisma.invoice.count() },
        { name: "ContactMessage", count: () => prisma.contactMessage.count() },
        { name: "SupportTicket", count: () => prisma.supportTicket.count() },
        { name: "TicketResponse", count: () => prisma.ticketResponse.count() },
        { name: "LoginAttempt", count: () => prisma.loginAttempt.count() },
        { name: "RateLimitLog", count: () => prisma.rateLimitLog.count() },
        { name: "AuditLog", count: () => prisma.auditLog.count() },
        { name: "UserActivity", count: () => prisma.userActivity.count() },
        { name: "SessionAnalytics", count: () => prisma.sessionAnalytics.count() },
        { name: "FeatureUsageMetric", count: () => prisma.featureUsageMetric.count() },
        { name: "DashboardUsageLog", count: () => prisma.dashboardUsageLog.count() },
    ];

    let passed = 0;
    let failed = 0;

    for (const table of tables) {
        try {
            const count = await table.count();
            if (count > 0) {
                console.log(`  ✅ ${table.name.padEnd(30)} ${count} record(s)`);
                passed++;
            } else {
                console.log(`  ❌ ${table.name.padEnd(30)} EMPTY — 0 records`);
                failed++;
            }
        } catch (err: any) {
            console.log(`  ❌ ${table.name.padEnd(30)} ERROR — ${err.message}`);
            failed++;
        }
    }

    // ────────────────────────────────────────────────────────────
    // 3. SUMMARY
    // ────────────────────────────────────────────────────────────

    console.log("\n" + "=".repeat(60));
    console.log("\n📊 VERIFICATION SUMMARY\n");
    console.log(`  Total tables:  ${tables.length}`);
    console.log(`  ✅ Passed:     ${passed}`);
    console.log(`  ❌ Failed:     ${failed}`);
    console.log(
        `\n  Result: ${failed === 0 ? "🎉 ALL TABLES VERIFIED — DATA ACQUIRED SUCCESSFULLY!" : "⚠️  SOME TABLES FAILED — CHECK LOGS ABOVE"}`
    );
    console.log("\n" + "=".repeat(60) + "\n");
}

main()
    .catch((e) => {
        console.error("\n💥 SEED SCRIPT FAILED:", e);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });
