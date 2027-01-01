# Production promotion
Production is limited to the two existing authorized household members. Do not publish without a separate Access application and its dedicated audience, a separate D1 binding, validated JWT and hostname, workers.dev/preview disabled, and an authenticated DEV smoke test.

- Worker: nutrition; host: nutrition.marcelobiondo.com.br; GitHub environment: nutrition-production; branch: main.
- Database: nutrition-db, create only schema 0003 initially. Production uses the same immutable, versioned TACO sample bundled in the application (172 records); it does not depend on DEV D1. Production database stores only the actual shared weekly drafts. No DEV plan data is copied. A future catalog schema rollout can migrate the public reference data independently.
- Configure TEAM_DOMAIN, POLICY_AUD (production only), NUTRITION_ENV=production, and an encrypted HOUSEHOLD_MEMBERS with the two already authorized members.
- Separate account-owned token scoped to Individual Workers Editor of nutrition only. GitHub environment secrets mirror DEV names with **production** values; allow only main. Token is never committed or printed.
- Repository variable NUTRITION_PROD_DEPLOY_ENABLED must remain absent/false until DEV is accepted and configuration is validated. Use version upload and promotion; do not reconcile routes or grant broad permissions.
- Verify unauthenticated denial on all hostnames, authenticated /api/status (environment production, catalogStorage bundle, plansDatabase ready) and shared plans with synthetic data. The worker denies mismatched audiences/hosts.
- No personalized health targets, real intake or medical data. Navigation to Workout, Groceries and Financial and a user-controlled ingredient clipboard export are available; no automatic cross-app data exchange or financial entries. Production is an early private pilot, not a professionally validated nutritional system.
