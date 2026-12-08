# Canada Level 1 Complex workspace alignment

Baseline: main commit 6f38916. The Reka homepage, Arizona redirects, and Notary offers are outside this change.

| Capability | Notary implementation | Canada workspace and route | Access and release status |
| --- | --- | --- | --- |
| Navigation | Chrome, StudyWorkspace, AccountMenu | The same desktop sidebar and mobile drawer under /canada/drone/ with a project selector and scoped links | Public. Canada does not display Notary subscription badges. |
| Practice and results | PracticeLaunch, ExamRunner, state-specific sitting routes and server grading | /practice/ hosts Quick 10, topic sets, recent missed topics and server grading. The Notary runner is coupled to its state question and sitting model, so Canada has a separate practice adapter. | Ten free questions. Browser drafts and scored history; the server gives feedback after the learner checks an answer or submits a set. |
| Mock | Notary sitting timing, resumption and submission | /mock-exam/ documents the official 50-question, 90-minute, 80% format | No timed mock until there is a validated pool sufficient for a distinct 50-question form. |
| Lessons and cards | StudyGuide, StudyCardsClient | /study-guide/ and existing chapter URLs, /study-cards/ | Eight starter lessons, 14 sample cards, browser read state, topic filters, self-ratings and due review. Full Pro scope remains gated from release. |
| Daily study | DailyStudyClient and daily-study-access | /daily-study/ connects lessons, attempts, card reviews and missed questions | Free preview using this browser’s records; no paid plan is offered. |
| Review and progress | CloudMistakes, Dashboard, /api/mistakes/ and /api/progress/ | /review/, /review/?view=favorites, /progress/ | Browser-local exam/account scope. Repeat imports deduplicate attempts and preserve the account’s explicit removal flags. No cross-device sync. |
| Community | CommunityDiscussions, community-store and moderation | /community-insights/ contains a Canada-specific empty state and official help | Reading the intro and public resources works. Posting, replies and reports require exam-scoped integration and moderation verification. |
| Tutor | TutorPanel and Notary question/source policy | No Canada Tutor endpoint | Pending source grounding, project entitlement and quota verification. |
| Entitlements and checkout | Notary entitlement rules, PaddleCheckout and signed webhook | /pricing/ displays CAD $39.90, 90 continuous days from activation, one payment and no renewal | Purchase closed. No Canada entitlement granted by Notary subscriptions. Notary billing and pre-existing entitlements are untouched. |

## Data and production release gates

Canadian browser state uses the project identifier and a server-confirmed account identifier. Guest state imports into the first account signed in on that browser. Existing Notary state and accounts stay at their original keys and records. Production database schema, migration ledger and a restorable backup were unavailable for verification in this release. No migration was authored or applied. Account sync, exam-relative database tables and community isolation require those checks and compatibility testing before activation.

The source coverage, held drafts and outstanding content review are recorded in [the coverage matrix](canada-level-1-complex-theory-coverage.md). Keep the Canada purchase closed until validated coverage, independent review, signed payment/entitlement lifecycle tests, a confirmed CAD Paddle price ID and reconciliation of historic Lifetime offers are complete. Canada checkout, account activation, refund and expiry tests against Paddle were not run. No real payment or production test post was made.

Personal pages and the mock/community/plan disclosures use noindex. Canadian records stay in the browser across release rollbacks. The prior Ready deployment can be restored in Vercel without a database rollback.

## Release acceptance

- The production-mode build generated 745 pages. Local HTTP regression covered 25 routes, canonical and sitemap rules, both forms of the historic Arizona practice path and preserved query parameters.
- Desktop and 390 px browser checks covered navigation, the accordion/drawer and single-click deep links. Practice checks covered sequential grading, interrupted draft recovery, a single saved score after refresh, favorites and missed answers. A local fixture verified guest import, favorite removal, account switching and isolation from a Notary Pro account.
- All eight chapter URLs were exercised. Desktop and mobile browsers verified read progress and the 14-card catalog, keyboard controls, topic filters and a due-card review. Five widths from 320 px to 1440 px passed the original Notary homepage checks.
- Existing Notary quiz, cards/review, mistakes, session, analytics, commerce, Paddle and Lifetime verifiers passed. Real customer accounts and transactions were outside the test fixture.
