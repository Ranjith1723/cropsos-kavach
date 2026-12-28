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
| Farmer or volunteer | Own cases, follow-ups and claim records. Approved coordinators also see assigned villages within their organisation. Entering a village confers no shared access. |
| Approved expert | Only explicitly referred cases and own reports. Review requires referral to the approved expert profile. Claims stay personal. |
| Approved administrator | Assigned villages within the same organisation and organisation audit history. Expert review requires an expert identity. |
| Demo visitor | Simulated workflows inside one temporary database. No live directory or audit access. |

Registration accepts farmer and volunteer. Staff provisioning is manual. An authorised operator must verify identity, credentials and assigned district before assigning the role and running the provisioning command below. Existing expert and administrator accounts default to unapproved after migration. No institutional affiliation is established by a role. Session tokens expire after 24 hours or on process restart. Sign in again after deployment. Old unscoped browser drafts are not replayed.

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
- Implemented with limits. Rule-based symptom matching, referral, manual expert review, follow-up photos, timed storm documentation and dashboard signals. No validated image classifier, official insurance filing or verified expert directory is bundled. Unclassified live losses show no countdown. A selected notified localised or post-harvest loss uses a 72-hour reminder based on the [scheme guidelines](https://pmfby.gov.in/pdf/Revamped%20OGs_Final.pdf#page=77). Verify [current rules](https://www.pmfby.gov.in/guidelines), state notification, insured crop, policy and actual reporting period before relying on it. No automatic coverage decision is possible. Check policy-specific deadlines independently. Offline reports are session drafts in the same open tab. Closing the tab or signing out can lose drafts. Translations are partial.
- Verification. Run npm test and npm run build on Node 22.5 or newer. Nine tests across four files cover analytics, consent, guest separation, sample reset, role enforcement, claims, reviews, follow-ups and SQLite integrity. These checks are not a full security audit or a load test.
- Planned. Self-service staff verification, independently audited tenancy boundaries, durable encrypted offline sync, stronger identity verification, upload scanning, comprehensive audit coverage, retention and deletion controls, complete multilingual accessibility testing and independent agronomy validation.
- Externally dependent. Persistent production storage, tested backup restoration, approved experts, consent and privacy review, and any authorised insurer or institution connection.

## Deployment and pilot decision

Use Render's main branch build and start commands in render.yaml. Set JWT_SECRET and point DB_PATH at persistent storage. Current single-process SQLite and memory sessions require a single instance. A free ephemeral filesystem can lose live data on restart or redeployment. Check /api/health, then load the home page, open a demo, verify its banner and reset. Roll back to a previously tested build only with a compatible database backup.

Ready for demonstrations with fictional data. Do not collect real farmer details in a public pilot until persistence, recovery drills, access review, data protection and local expert approvals are complete. Conduct the first supervised trial with consenting participants, named support staff and a documented escalation and rollback process.


## Workspace release

The deployed service remains a free demonstration. Never enter personal or real farmer data there. The separate render-persistent.example.yaml is an inactive example for a future paid host. Only configure VITE_PERSISTENT=true after testing durable storage and restoration. See [Render storage restrictions](https://render.com/docs/free). No paid resource has been created.

The dashboard now derives crop bars, report filters, consultation status, cluster evidence, history, recorded outcomes and last refresh from scoped API data. The demo map is schematic. It places only fictional village groups. Review signals indicate similar reports, never a confirmed outbreak. Demonstration reviews, summary exports and deadlines are illustrative.

### Provisioning and backups

Run from the repository root on the secured host after building. Set DB_PATH to an existing live database. Use a separate operator account on the host. The first command lists private application data locally. Independently verify identity, contact, organisation, credentials, specialty and assignment with the issuing body. The application text itself grants no privileges. Use an internal verification reference that contains no credentials.

```sh
node server/dist/operator.js applications
node server/dist/operator.js approve EMAIL ROLE ORGANISATION DISTRICT VILLAGE SPECIALTY VERIFICATION_REFERENCE
node server/dist/operator.js revoke EMAIL
node server/dist/operator.js backup NEW_SNAPSHOT_PATH
```

Use a role of farmer, volunteer, expert or admin. For a nonexpert supply a dash for specialty. Repeat the same organisation and role with a different village to grant multiple villages. Only members assigned an organisation by the operator can share cases with that organisation. Experts require explicit referral from an authorised case holder. A role change requires fresh sign-in. The tool checks SQLite integrity and foreign keys after backup. Encrypt backups separately and move them off-host. To rehearse restoration, stop writes, preserve the original, restore to a fresh directory, point DB_PATH at the restored copy, start in isolation, check health, case history and permissions before switching traffic. Never overwrite a running database or reuse stale WAL files. Backup execution and offsite retention are operator responsibilities.

### Client and validation

The field scenes combine local photography, procedural wind, drifting pollen and rain with a motion toggle and reduced-motion support. English, Telugu and Hindi navigation, reporting controls, filters and primary actions use a shared catalogue. Local synthetic guide clips use eSpeak NG and the transcripts in client/src/guide.json. They are short safety and task guides, not readings of confidential case data. Microphone dictation still needs browser speech recognition and permission. Untranslated technical content, user entries and some messages remain in the source language. Native speaker review is outstanding.

New routes and fields include GET /api/cases/:id/history, review_status and next_visit for expert decisions, treatment and recorded_by for follow-ups, report_category for claims and request_id for retry-safe signed-in reports. New uploads are decoded, resized, stripped of metadata and re-encoded as JPEG. Preserve original evidence separately for the insurer. No automated image-based diagnosis is claimed.

Browser testing covered three audio languages, preserving form input across language changes, photo upload, analysis, report creation, simulated expert review, incident download, recovery and reset on desktop and mobile viewports. It used local isolated databases. Offline use remains limited to same-session drafts. Production acceptance still needs physical phones, slow-network field tests, legal and agronomic review, and a supervised pilot.
