# Reka catalog and Canada Drone Level 1 Complex

This page records the initial catalog release. See [workspace alignment](reka-drone-workspace.md) for the current Canada routes and acceptance scope.

## Release scope

- Keep the current canonical host and every published Notary URL. The homepage at `/` uses the Notary layout from `73a7b26` and adds one Canada project card immediately below the hero. The original homepage anchors point to the restored sections. `/us/notary/` continues to show the dedicated Notary page.
- Canada is a separate project, `canada-drone-level-1-complex`, with country ISO code CA. The existing Notary state code CA continues to mean California. The preview does not write Canadian records into Notary tables or grant access based on existing Notary membership.
- Public release includes the certification pathway, official resources, eight introductory knowledge-area lessons, six source-linked sample cards and a ten-question free self-assessment with transient results. An introductory lesson or sample does not establish full TP 15530 objective coverage or independent expert review.
- `REKA_GLOBAL_CATALOG=0` removes the dedicated Notary catalog entry from indexing. `REKA_CANADA_PUBLIC_CONTENT=0` removes Canada from project discovery and the sitemap and returns 404 from Canada routes. Redeploy after changing either build-time setting.
- Paid checkout stays off. The plan disclosure displays CAD $39.90 as the approved proposed price, one payment for 90 days counted from confirmed activation, no automatic renewal. The intended paid plan covers complete prep and paid study features. Expiry preserves learning data once account-backed progress is implemented. The price explanation is noindex and provides only a free-preview CTA.

## Official exam baseline

Transport Canada publishes 50 multiple-choice questions, 90 minutes and a passing score of at least 80%. Advanced theory and at least 20 hours of qualifying ground school precede the test. CAR 901.90 defines the separate personal certificate criteria, including age 18 and a qualifying flight review within the 12 months before application. An RPAS Operator Certificate is a separate requirement for operations. The preview does not provide ground-school certification or real-time operating decisions.

- [Official Level 1 Complex exam](https://tc.canada.ca/en/aviation/drone-safety/drone-pilot-licensing/take-drone-pilot-online-exam/level-1-complex)
- [TP 15530 knowledge requirements](https://tc.canada.ca/en/aviation/publications/knowledge-requirements-pilots-remotely-piloted-aircraft-systems-level-1-complex-operations-tp-15530)
- [CAR 901.90](https://laws-lois.justice.gc.ca/eng/regulations/SOR-96-433/section-901.90.html)
- [Transport Canada operation requirements](https://tc.canada.ca/en/aviation/drone-safety/learn-rules-you-fly-your-drone/drone-operation-categories-pilot-certificates/level-1-complex-operations)

## Data, remaining gates and rollback

- Latest migration file in this checkout is `025_profile_avatars.sql`. Production migration ledger and a restorable Neon checkpoint were not available. This preview does not include or apply a schema migration, rewrite user records or modify Notary entitlement or Paddle webhook rules.
- Before durable practice, add an exam-scoped identity and storage adapter. Keep historic Notary state mapping explicit and validate expand/backfill/compatibility against a restored production-shaped copy before switching reads. Validate idempotent submission, exact question-version binding, saved answer privacy, attempt deadlines and a cross-project account fixture.
- Before paid launch, verify the full objective coverage matrix and obtain review of safety-critical material, including a sufficiently large, distinct question pool for 50-question timed forms. Implement and validate Canada-specific progress, review, saved items, Study Cards, Daily Study and Tutor where offered. The free sample, introduction and official resources cannot substitute for these requirements.
- Resolve any historic ambiguous Lifetime commitments against original sales and account records before enabling the Canadian product. Keep existing grants in force. Validate the authorized Paddle product and CAD price in both environments, a Canada-specific receipt ledger and refund scope, webhook verification, idempotency, settlement and account activation. No production product, charge or signed synthetic event was created for this preview.
- To withdraw the preview, set the relevant release controls above and redeploy. An immediate Vercel rollback to the previous Ready deployment is also possible. There are no database changes requiring reversal.

## Analytics

Canada preview browsing uses project view events with exam ID, country and content version. Notary attribution and pricing labels keep their existing definitions. Practice transaction, exam completion and payment telemetry require subsequent end-to-end verification. Never post question text, selected answers or account data in project event parameters.

## Local release acceptance

- Final production build generated 740 static pages. The project HTTP verifier passed 20 public routes, canonical/sitemap assertions and both historical Arizona practice redirects. The broader SEO check passed 52 routes and a 635-URL sitemap.
- In a production-build preview, Edge at 1440 px and 390 px passed project navigation, keyboard stage selection, scored Quick 10, sample cards, the CAD plan disclosure, and the U.S. Notary picker. Free Quick 10 also scored with browser JavaScript disabled. The Notary picker and approved canvas passed five widths from 320 to 1440 px.
- Existing Notary quiz, study, mistakes, session, analytics, commerce, Paddle and Lifetime verifier commands passed. The Canadian amount/90-day test and server scoring/answer-visibility test also passed.
