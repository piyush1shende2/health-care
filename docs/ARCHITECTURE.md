# Healthcare Connect: how the new modules work, and what a real backend needs

This project is a **front-end simulation**. All data lives in the browser (`localStorage`, keys prefixed `hc:`).
There is no server, database or login, so the new modules follow the same pattern. Nothing is sent anywhere.

## What exists now
| Area | Page | Notes |
|---|---|---|
| Emergency numbers | `/helplines`, header button, floating ☎ button, home strip | Data in `src/data/helplines.js` (single source). |
| Fitness & Wellbeing | `/fitness` | Activity log, goals, exercise library, planner, health log with caution messages, check-ins, breathing, challenges, sample experts, device status. |
| Organ & Tissue Donation | `/donation` | Education, pledge workflow with consent and audit history, family sharing, dashboard. No eligibility decisions, no marketplace, no matching. |
| Funeral & Memorial | `/funeral` | First-steps guidance, guided plan, checklist, sample providers, documents guidance, private memorial, support. |

## Adding content without code changes
- Emergency numbers: `src/data/helplines.js`
- Exercises, templates, challenges: `src/data/fitness.js`
- Donation education text: `src/data/donation.js`
- Traditions, situations, documents, providers: `src/data/funeral.js`
- Videos per page: `src/data/videos.js`, files in `public/videos` (`scripts/optimize-videos.sh`)

## Content that MUST be reviewed before real use
1. Religious and cultural guidance (`funeral.js`) is draft. Have representative advisors review it.
2. Donation education (`donation.js`) must be checked against NOTTO and the state authority, with a review date.
3. Emergency numbers were cross-checked against public sources in Dec 2026. Confirm against official sources and re-check regularly. Several numbers vary by state.
4. Sample providers, professionals and organisations are fictional placeholders and are labelled as such.

## Backend requirements (not implemented)
Suggested tables and routes from the brief map onto this structure when a server is added:
- Fitness: `fitness_profiles, activity_records, workout_plans, workout_sessions, health_measurements, fitness_challenges, wearable_connections` → `/api/v1/fitness/*`
- Donation: `donor_profiles, donation_preferences, donor_consent_records, donor_pledge_references, donor_family_contacts, authorised_donation_organisations, donation_audit_logs` → `/api/v1/donation/*`
- Funeral: `funeral_service_providers, funeral_bookings, funeral_planning_checklists, religious_traditions, memorial_profiles, memorial_permissions, grief_support_providers` → `/api/v1/funeral/*`, `/api/v1/memorials/*`

Each needs authentication, role-based permissions, consent checks, validation and audit logging on the server. Keep donor tables free of clinical data.
UUID primary keys, foreign keys, indexes and created/updated timestamps on every table.

## Device integration adapter (not implemented)
Define one interface and one adapter per source:
```
connect(userConsent) -> connectionId
sync(connectionId, since) -> [{type, value, unit, recordedAt, source}]
disconnect(connectionId)
```
- Google Health Connect: needs a native Android app (Health Connect SDK) and Play Console review for health permissions.
- Apple HealthKit: needs a native iOS app with the HealthKit entitlement.
- Watches/bands: use each vendor's official cloud API after developer approval.
- Bluetooth devices: Web Bluetooth where supported, using the device's published GATT profile.
Always store `source` on every record so values stay labelled (user-entered, wearable, clinician-recorded, calculated).
