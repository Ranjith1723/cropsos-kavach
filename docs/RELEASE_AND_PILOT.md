# CropSOS Kavach release and pilot assessment

## Architecture audit

The earlier Express application stored sample and live records in the same SQLite file. It filtered lists by mode but did not consistently enforce case ownership, directory scope, staff approval or audit visibility. The client shared drafts between sessions. These were the main boundaries changed in this release.

```mermaid
flowchart TD
  UI[React and Vite] --> API[Express request validation]
  API -->|Guest report or case tracking| Live[(Live SQLite)]
  API -->|Authenticated user| Check[Role, approval, district and owner checks]
  Check --> Live
  API -->|Start or reset demo| Seed[Fictional seed data]
  Seed --> Demo[(Session SQLite in memory)]
  API -->|Signed demo token and active session| Demo
```

Both modes use the same reporting, analysis, claims and follow-up handlers. Demo sessions expire after 30 minutes idle or process restart. A reset replaces only the calling session. Limits are 40 simultaneous sessions and about 6 MiB of database pages per demo. Large photo submissions may exceed capacity. The server no longer seeds production on startup. Legacy sample rows remain flagged and excluded. Save a backup before migration.

## Roles and operations

| Identity | Access |
|---|---|
| Guest | Report with consent. Track limited status using case code and phone. Each new report creates its own session. |
| Farmer or volunteer | Own cases, follow-ups and claim records. Entering a village confers no shared access. |
| Approved expert | Cases in the assigned district, expert reviews and follow-ups. Claims stay personal. |
| Approved administrator | Live cases and audit log. Expert review requires an expert identity. |
| Demo visitor | Simulated workflows inside one temporary database. No live directory or audit access. |

Registration accepts farmer and volunteer. Staff provisioning is manual. An authorised operator must verify identity, credentials and assigned district before assigning the role and setting users.approved to 1. Existing expert and administrator accounts default to unapproved after migration. No institutional affiliation is established by a role. Session tokens expire after 24 hours or on process restart. Sign in again after deployment. Old unscoped browser drafts are not replayed.

## API guide

All paths below start with /api. Send JSON and use Authorization: Bearer followed by the session token for authenticated routes. See server/src/app.ts for field schemas.

| Endpoint | Function |
|---|---|
| POST /auth/demo | Start a sample session. Passing the prior demo token resets that session. |
| POST /auth/register, /auth/login, GET /auth/me, PATCH /auth/preferences | Live enrolment, session identity and preferences |
| POST /emergency/diagnose, /emergency/report, GET /emergency/track | Guest workflows. Tracking accepts case_code and phone. Protect query logs. |
| GET and POST /cases, POST /cases/diagnose | List, save or assess a report |
| PATCH /cases/:id/outcome, /cases/:id/escalate, /cases/:id/expert-review | Outcome, referral and review |
| GET and POST /cases/:id/followups | Recovery history and observations |
| POST /storm/advice, GET and POST /claims, POST /claims/:id/submit | Advice and local documentation status. No insurer transmission. |
| GET /experts, /analytics/dashboard, /audit-logs | Directory, scoped metrics and administrator activity history |

## Implementation status

- Implemented and tested locally. Animated forest-green landing page, reduced motion, report entry, isolated sample sessions, optional six-stop tour, reset, live registration and owner checks. Live dashboards replace the sample scanner with actual reports. Mobile Chrome emulation at 390 px and desktop at 1440 px covered tour navigation, reset and registration. Fixed overflow on the recovery selector. No physical-device certification.
- Implemented with limits. Rule-based symptom matching, referral, manual expert review, follow-up photos, timed storm documentation and dashboard signals. No validated image classifier, official insurance filing or verified expert directory is bundled. The 72-hour timer is illustrative and cannot determine eligibility. Check policy-specific deadlines independently. Offline reports are session drafts in the same open tab. Closing the tab or signing out can lose drafts. Translations are partial.
- Verification. Run npm test and npm run build on Node 22.5 or newer. Seven tests across three files cover analytics, consent, guest separation, sample reset, role enforcement, claims, reviews, follow-ups and SQLite integrity. These checks are not a full security audit or a load test.
- Planned. Organisation and village tenancy, verified staff onboarding, expert assignment queues, durable encrypted offline sync, stronger identity verification, upload scanning, comprehensive audit coverage, retention and deletion controls, complete multilingual accessibility testing and independent agronomy validation.
- Externally dependent. Persistent production storage, tested backup restoration, approved experts, consent and privacy review, and any authorised insurer or institution connection.

## Deployment and pilot decision

Use Render's main branch build and start commands in render.yaml. Set JWT_SECRET and point DB_PATH at persistent storage. Current single-process SQLite and memory sessions require a single instance. A free ephemeral filesystem can lose live data on restart or redeployment. Check /api/health, then load the home page, open a demo, verify its banner and reset. Roll back to a previously tested build only with a compatible database backup.

Ready for demonstrations with fictional data. Do not collect real farmer details in a public pilot until persistence, recovery drills, access review, data protection and local expert approvals are complete. Conduct the first supervised trial with consenting participants, named support staff and a documented escalation and rollback process.
