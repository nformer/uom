# B2B SaaS Operations Platform Prototype

## Overview
A working prototype of a multi-tenant B2B SaaS operations platform featuring:
- **Epic A**: Unified Offering Model with draft/publish/versioning workflow
- **Epic B**: Baseline Commerce and POS with memberships, credit packs, and closeout
- **Epic C**: Member Experience + Basic CRM with leads, consent tracking, booking cancellation, and member portal
- **Epic D**: Lessons + Classes Excellence with scheduling, roster/attendance, waitlist, and policy engine
- **Identity Basics**: Multi-tenant hierarchy and RBAC with scopes
- **Audit Logging**: Append-only evidence-grade audit trail
- **UCE-lite Charge Engine**: Quote/Commit/Adjust/Refund workflow

## Business Rules Implemented
- **BR-0001**: Multi-tenant isolation (tenant_id on all records)
- **BR-0002**: Finance-safe hierarchy (Company → Business Entity → Location)
- **BR-0003**: Everything is an Offering (7 types: membership, class, appointment, rental, retail, gift_card, package)
- **BR-0004**: Publish governance (requires category, tax, revenue category, locations)
- **BR-0005**: Immutable OfferingVersion pinning (charges/bookings reference version ID)
- **BR-0007**: RBAC with scopes (company_admin, location_manager, finance_admin, front_desk, auditor)
- **BR-0010**: Append-only audit (no silent edits)
- **BR-0018**: Channel/location visibility controls

## Project Structure
```
├── client/                    # React frontend (Vite)
│   └── src/
│       ├── components/        # UI components (sidebar, theme toggle)
│       ├── lib/               # Context providers (tenant-context)
│       └── pages/             # Page components
├── server/                    # Express backend
│   ├── db.ts                  # Database connection (Drizzle + PostgreSQL)
│   ├── routes.ts              # API endpoints
│   └── storage.ts             # Database storage layer
└── shared/
    └── schema.ts              # Drizzle schema + Zod validation
```

## Database Schema (PostgreSQL)
- **tenants**: Multi-tenant companies
- **business_entities**: Finance-safe sub-entities
- **locations**: Operational sites with timezone
- **users**: User accounts with RBAC roles
- **categories/tax_categories/revenue_categories**: Dimension stewardship
- **offerings**: Sellable/bookable items (draft/published/retired)
- **offering_versions**: Immutable versioned snapshots
- **charges**: UCE committed charges
- **charge_line_items**: Pinned to OfferingVersion
- **adjustments**: Post-commit adjustments
- **refunds**: Refund records
- **bookings**: Appointments/classes pinned to OfferingVersion
- **audit_events**: Append-only audit log
- **memberships**: Status lifecycle (active/past_due/frozen/cancelled) with reason codes (EB-REQ-002)
- **credit_balances**: Credit pack balances per customer (EB-REQ-003)
- **credit_redemptions**: Per-line-item credit usage linked to charge/version (EB-REQ-004)
- **payment_attempts**: Tokenized payment tracking (FRD-B-REQ-002)
- **leads**: CRM pipeline with stage tracking (new/contacted/qualified/converted/lost) (FRD-C-REQ-006)
- **lead_tasks**: Follow-up tasks for lead nurturing
- **consent_entries**: SMS/email opt-in/out with timestamps (FRD-C-REQ-005)
- **notification_events**: PHI-safe notification delivery tracking
- **delegations**: Guardian/dependent relationships for booking/payment permissions (EC-REQ-003)
- **class_schedules**: Recurring class templates with day/time patterns (FRD-D-REQ-001)
- **session_instances**: Materialized class occurrences with capacity tracking (FRD-D-REQ-001)
- **attendance_records**: Check-in/no-show tracking per session (ED-REQ-004)
- **staff_availability**: Working hours, time-off, and buffer blocks (ED-REQ-007)
- **waitlist_entries**: Queue for full sessions with position tracking (ED-REQ-008)
- **policy_packs**: Collections of related policy rules (ED-REQ-009)
- **policy_rules**: Individual rules with conditions and outcomes (ED-REQ-010)
- **policy_attachments**: Scope-based policy binding (org/location/offering)
- **policy_outcomes**: Economic impact records via UCE
- **policy_exceptions**: Admin override for exceptional circumstances (ED-REQ-011)

## API Endpoints
### Epic A
- `GET/POST /api/tenants` - Tenant management
- `GET /api/tenants/:id/offerings` - List offerings
- `POST /api/tenants/:id/offerings` - Create offering (starts as draft)
- `GET /api/offerings/:id/versions` - Version history
- `POST /api/offering-versions/:id/validate` - Pre-publish validation
- `POST /api/offering-versions/:id/publish` - Publish (makes immutable)
- `GET /api/tenants/:id/catalog?channel=pos&locationId=xyz` - Channel-gated catalog
- `POST /api/tenants/:id/charges/quote` - Create quoted charge
- `POST /api/charges/:id/commit` - Commit with idempotency
- `POST /api/charges/:id/adjust` - Apply adjustment
- `POST /api/charges/:id/refund` - Issue refund
- `GET /api/tenants/:id/audit-events` - Audit log

### Epic B
- `GET/POST /api/tenants/:id/memberships` - Membership CRUD (EB-REQ-002)
- `PUT /api/memberships/:id` - Update membership status with reason codes
- `GET /api/tenants/:id/credit-balances` - Credit pack balances (EB-REQ-003)
- `POST /api/tenants/:id/credit-balances` - Create credit pack
- `POST /api/credit-balances/:id/redeem` - Credit redemption with line-item linkage (EB-REQ-004)
- `GET /api/charges/:id/line-items` - Line items for credit redemption
- `GET /api/tenants/:id/closeout/summary` - Daily reconciliation summary (FRD-B-REQ-005)
- `GET /api/tenants/:id/closeout/details` - Charge drilldown by date/location

### Epic C
- `GET/POST /api/tenants/:id/leads` - Lead management (FRD-C-REQ-006)
- `GET/PUT /api/leads/:id` - Lead detail and stage updates
- `POST /api/leads/:id/convert` - Convert lead to customer
- `GET/POST /api/leads/:leadId/tasks` - Lead task management
- `PUT /api/lead-tasks/:id` - Update task status
- `GET/POST /api/tenants/:id/consent-entries` - Consent tracking (FRD-C-REQ-005)
- `PUT /api/consent-entries/:id` - Update opt-in/out status
- `GET/POST /api/tenants/:id/notification-events` - PHI-safe notification tracking
- `GET/POST /api/tenants/:id/delegations` - Guardian/dependent management (EC-REQ-003)
- `PUT /api/delegations/:id/revoke` - Revoke delegation
- `GET /api/bookings/:id` - Booking with version details
- `POST /api/bookings/:id/cancel` - Cancel with policy transparency (FRD-C-REQ-004)
- `GET /api/tenants/:id/member/bookings?email=` - Member portal bookings (FRD-C-REQ-002)
- `GET /api/tenants/:id/member/receipts?email=` - Member portal receipts (FRD-C-REQ-003)
- `GET /api/tenants/:id/member/account?email=` - Member portal account info with eligibility (FRD-C-REQ-007, EC-REQ-008)

### Epic D
- `GET/POST /api/tenants/:id/class-schedules` - Class schedule management (FRD-D-REQ-001)
- `PUT/DELETE /api/class-schedules/:id` - Update/delete schedule
- `GET/POST /api/tenants/:id/session-instances` - Session instance management
- `PUT /api/session-instances/:id` - Update session status
- `GET /api/session-instances/:id/attendance` - Roster for a session
- `POST /api/tenants/:id/session-instances/:id/attendance` - Create attendance record (ED-REQ-004)
- `PUT /api/attendance-records/:id` - Check-in/mark no-show
- `GET/POST /api/tenants/:id/staff-availability` - Staff availability (ED-REQ-007)
- `GET /api/session-instances/:id/waitlist` - Waitlist entries (ED-REQ-008)
- `POST /api/tenants/:id/session-instances/:id/waitlist` - Add to waitlist
- `PUT /api/waitlist-entries/:id` - Update waitlist entry
- `GET/POST /api/tenants/:id/policy-packs` - Policy pack management (ED-REQ-009)
- `GET/POST /api/tenants/:id/policy-rules` - Policy rule management (ED-REQ-010)
- `GET/POST /api/tenants/:id/policy-exceptions` - Exception management (ED-REQ-011)
- `PUT /api/policy-exceptions/:id` - Approve/deny exception
- `GET /api/tenants/:id/policy-outcomes` - Policy outcome history

## Frontend Pages
### Epic A
1. **Offerings**: List/create offerings, view status badges
2. **Offering Detail**: Edit draft, validate, publish, create new draft from published
3. **Categories/Tax/Revenue**: Dimension stewardship
4. **POS Catalog**: Channel-gated selling, cart, checkout with pay-later/comp
5. **Charges**: View committed charges, adjustments, refunds
6. **Audit Log**: Searchable/filterable audit trail
7. **Organization**: Hierarchy visualization
8. **Bookings**: OfferingVersion-pinned bookings

### Epic B
9. **Memberships**: Status lifecycle management with reason codes (EB-REQ-002)
10. **Credit Packs**: Balance tracking and usage history (EB-REQ-003)
11. **Closeout**: Daily reconciliation with transaction drilldown (FRD-B-REQ-005)

### Epic C
12. **Leads**: CRM pipeline with kanban-style stage management and lead conversion (FRD-C-REQ-006)
13. **Member Portal**: Self-service bookings, receipts, and account info with cancellation (FRD-C-REQ-002/003/004)

### Epic D
14. **Class Schedules**: Recurring schedule templates with session instance materialization (FRD-D-REQ-001)
15. **Roster/Attendance**: Session roster view with check-in/no-show marking and waitlist management (ED-REQ-004/008)
16. **Policies**: Policy pack and rule management with exception handling (ED-REQ-009/010/011)

## Running the Project
```bash
npm run dev          # Start development server
npm run db:push      # Push schema changes to database
```

## Seed Data
POST to `/api/seed` to create demo data:
- 2 tenants (FitLife Fitness, PowerGym Chain)
- Business entities and locations
- Users with different roles
- Categories, tax categories, revenue categories
- Sample published offerings (Yoga Flow, HIIT Blast, Personal Training, etc.)

POST to `/api/seed/epic-d` to create Epic D demo data:
- Class schedule (Morning Yoga - Mon/Wed/Fri)
- Session instance with enrolled attendees
- Attendance records for check-in demo
- Waitlist entry for full session demo
- Standard cancellation policy pack with rules

## Key Design Decisions
1. **OfferingVersion immutability**: Once published, version cannot be edited
2. **Publish gating**: All required dimensions must be set before publish
3. **Channel visibility**: Offerings can be restricted to web/pos/admin channels
4. **Location availability**: Offerings scoped to specific locations
5. **Idempotent commits**: Charge commits use idempotency keys
6. **"As-sold" tracking**: Line items reference OfferingVersion ID for audit
7. **Credit redemption linkage**: Each redemption is tied to chargeLineItemId and redeemedOfferingVersionId for full auditability (EB-REQ-004)
8. **Multi-line-item credit redemption**: Credits are iteratively applied across all eligible line items (class/appointment types) until exhausted
9. **Membership status lifecycle**: Zod validation enforces enum values and reason codes with timestamps (EB-REQ-002)
10. **Payment tokenization-only**: No raw card data stored; tokens only for PCI compliance (FRD-B-REQ-002)
11. **Lead stage workflow**: Leads progress through new→contacted→qualified→converted/lost with audit trail (FRD-C-REQ-006)
12. **Booking cancellation transparency**: Cancel outcome (none/fee/credit/refund) with policySourceId/policySourceLabel (FRD-C-REQ-004)
13. **Consent tracking with timestamps**: Separate optedInAt/optedOutAt for SMS and email channels (FRD-C-REQ-005)
14. **Member portal email-based access**: Simple email lookup for bookings, receipts, and account info (FRD-C-REQ-002/003)
15. **Delegation permissions**: Guardian/dependent relationships with canBook/canPay/canViewReceipts flags (EC-REQ-003)
16. **Membership hold/freeze visibility**: Server-derived deterministic eligibility messaging with unfreezeDate window; no UI-invented logic (FRD-C-REQ-007)
17. **Session instances from schedules**: Class sessions are materialized from recurring schedules with capacity enforcement (FRD-D-REQ-001)
18. **Attendance tracking**: Separate from booking status for explicit check-in/no-show marking (ED-REQ-004)
19. **Policy precedence model**: org → site → template → offering override → admin exception (ED-REQ-009)
20. **Policy outcomes via UCE**: Economic impact (fees/credits/refunds) creates charges/adjustments, not silent mutations (ED-REQ-010)

## Prototype Limitations (Out of Scope)
- **Authentication/Authorization**: API routes are public; RBAC enforcement is modeled in schema but not enforced at runtime
- **ModuleAttachment entity**: Type-specific config is stored in `module_config` JSONB field on OfferingVersion; separate attachment table deferred
- **Production hardening**: Input sanitization, rate limiting, session management deferred

## Test Coverage
End-to-end test validated:
### Epic A
- Offerings list with status badges (draft/published)
- POS catalog with channel/location gating
- Cart functionality (add, quantity)
- Checkout flow (quote → commit)
- Receipt display
- Charges table with status
- Audit log with charge.committed events

### Epic B
- Memberships page with status lifecycle management
- Credit Packs page with balance tracking
- Credit redemption in POS checkout with multi-line-item support
- Pay-later and comp checkout options with reason codes
- Closeout daily reconciliation summary and drilldown

### Epic C
- Leads page with kanban-style pipeline view
- Lead creation and stage advancement
- Member Portal with email-based access
- Booking, receipt, and account tab navigation
- Booking cancellation with policy transparency

### Epic D
- Class Schedules page with recurring schedule creation
- Session Instances tab with capacity tracking
- Roster/Attendance page with session selection
- Check-in and no-show marking functionality
- Waitlist management with offer-spot workflow
- Policy Packs/Rules/Exceptions tabs
- Policy exception approval/denial flow
