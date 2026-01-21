### Azure Architecture Plan (CTO) — HIPAA-like Constraints (Private-Sector Fitness Expansion)

**Context**: Web-based B2B SaaS platform expanding from public-sector parks & recreation into **private-sector fitness**, targeting **regional multi-location gym chains (5–30 locations)** (primary) and **multi-site boutique studio groups (2–10 locations)** (secondary). (Known)  
**Business model**: **SaaS-only**; **payments are integrations, not revenue**. (Known)  
**Data constraint**: Treat the system as handling **PHI-like sensitive data**; design to **HIPAA-like controls** (even if not formally claiming compliance yet). (Known)  
**Source of truth**: `Exec/CEO/CEO_BRD_Private_Sector_Fitness_Expansion.md`, `Exec/CEO/CEO_Competitive_Landscape_and_TAM_Gym_Chains_and_Boutique_Studios.md`, `Exec/CPO/CPO_MVP_and_Competitive_Modules_v2_Unified_Primitives.md`.  
**Note**: `ProductRequirements/` contains no specs at time of writing, so scope/NFRs come from the above docs; anything else is labeled **(Assumption)**.

---

### 1) Executive summary (CTO voice)

#### Recommended architecture
- **Recommendation**: **Modular monolith (v1) with service-ready boundaries**; evolve to selective services (v2+) where the integration surface and scaling justify it.
- **Why**: The MVP spans broad table stakes (membership, POS, basic CRM, member portal/app) *plus* must-win differentiators (classes/lessons policy engine, multi-site governance, access control orchestration, reporting/exports). Shipping that breadth with microservices up front increases delivery risk (operational complexity, distributed transactions, authZ duplication) without clear scaling need. A modular monolith lets us deliver fast while still enforcing clean interfaces and auditability. (Likely)
- **How we stay “service-ready”**:
  - Clear bounded contexts + internal APIs
  - Outbox pattern for events
  - Async workers for integrations (access control, exports, migration)
  - Dedicated “integration adapters” that can be extracted later with minimal refactor

#### Keep/change list for the proposed stack
- **Keep**
  - **Python 3.11+ + FastAPI**: strong fit for rapid delivery, async IO, integrations. (Likely)
  - **PostgreSQL (Azure managed) + pgvector**: single source of truth + search/embedding needs; strong ecosystem. (Likely)
  - **React 18 + Vite + TypeScript + MUI**: fast iteration for staff + member UX. (Likely)
  - **Langfuse** (PHI-safe configuration): useful for traceability and evals when/if we ship LLM features. (Likely)
- **Change / adjust**
  - **Prefer Microsoft Entra** for B2B SSO over running **Keycloak** as core IdP (keep Keycloak only if an explicit gap appears). (Likely)
  - **Avoid overlap of Celery vs Prefect**: pick **one** orchestration model for v1 to reduce operational surface. (Recommendation below: Prefect for workflows + Azure Service Bus for queues.) (Likely)
  - **Microservices architecture**: **defer**. Start modular monolith; add services only for high-churn/high-risk integration domains. (Likely)
  - **Local LLM hosting**: treat as **optional** and ship behind “PHI-safe mode”; do not block MVP on GPU capacity. (Likely)

#### HIPAA-like posture: pilots vs GA
- **What we can credibly commit to for paid pilots**
  - **Encryption everywhere** (TLS in transit; storage encryption at rest; managed keys; Key Vault) (Likely)
  - **Minimum necessary access** with **strong RBAC/ABAC**, SSO support, and admin audit trails for sensitive actions (Likely)
  - **Network isolation** for core data stores via **private endpoints** and locked-down egress (Likely)
  - **Secure-by-default logging**: application logs are **PHI-safe**; explicit redaction policy and log allowlist (Likely)
  - **Operational audit logs** and exportable records for critical actions (refunds, overrides, policy changes, access exceptions) (Known/Likely)
- **What requires GA hardening**
  - **Immutability / tamper-evidence** for audit logs as procurement-grade evidence (e.g., WORM storage + optional ledger) (Likely)
  - **Formal access reviews**, break-glass runbooks, and quarterly evidence packs (Likely)
  - **Full DR testing** and tight RTO/RPO targets validated under load (Likely)
  - **Subprocessor/vendor governance** (DPA/BAA readiness) for any AI or messaging vendors (Likely)

#### Top 5 technical/compliance risks + mitigation/owner
| Risk | Why it matters | Mitigation | Owner |
|---|---|---|---|
| **Integration “Frankenstack” reliability** (payments hardware + access control) | Known top risk; breaks day-1 ops and drives support load | “Gold set” vendors only; certification harness; idempotent sync + reconciliation jobs; clear SOR rules | **CTO + Eng Lead** |
| **Access control orchestration edge cases** | Directly impacts physical access + customer trust | Queue-based orchestration; retries/DLQ; device health; exception UX with full audit; SLAs per vendor | **CTO + Integrations** |
| **PHI-like leakage via logs/LLM tooling** | Violates non-negotiables; procurement blocker | PHI-safe logging allowlist; redaction/tokenization; Langfuse/observability configured to avoid payload capture | **CTO + Security** |
| **Tenant isolation failures** | Multi-site chains require strict separation; data breach existential | Tenant-aware authZ; Postgres RLS; strong automated tests; least privilege DB roles | **CTO + Backend** |
| **Auditability not “evidence-grade”** | Mid-market procurement expects strong audit logs | Immutable audit archive (WORM) + retention controls; export tools; admin governance; access reviews (GA) | **CTO + DevOps** |

#### Critical decisions needed now (max 8)
1. **Compute platform**: **Azure Container Apps** as primary runtime (recommended) vs AKS.  
2. **IdP**: **Entra External ID** (recommended) vs running Keycloak.  
3. **Tenant isolation strategy in Postgres**: **shared DB + RLS** (recommended) vs schema-per-tenant.  
4. **Edge/WAF**: **Azure Front Door Premium + WAF + Private Link origin** (recommended) vs App Gateway WAF.  
5. **Async backbone**: **Azure Service Bus** + workers + Prefect (recommended) vs Celery/RabbitMQ.  
6. **Audit immutability**: WORM Storage + signed audit exports (pilot) vs add Confidential Ledger (GA).  
7. **AI posture**: ship only “PHI-safe mode” initially (recommended), and gate any hosted LLM usage behind vendor/legal approvals.  
8. **Integration “gold set”**: pick initial **1–2 access control vendors** + **payment/POS integration path** to unblock pilot readiness.

---

### 2) Architecture principles (HIPAA-like by design)

1. **Least privilege by default** (users, services, data access).  
2. **Minimum necessary access**: features and APIs scoped to role + location + purpose.  
3. **Separation of duties**: no single admin can both grant privileged access and delete/alter audit evidence.  
4. **Zero trust networking**: private-by-default services, explicit ingress/egress, identity-based access between services.  
5. **Tenant isolation is a first-class invariant** (tested, monitored, enforced at DB + app layers).  
6. **Encryption in transit everywhere** (TLS 1.2+), including internal service-to-service.  
7. **Encryption at rest everywhere**, with managed keys and a path to **customer-managed keys** (GA).  
8. **Immutable (or tamper-evident) audit logs** for sensitive actions and security events.  
9. **Secure-by-default logging**: logs are **PHI-safe**; no sensitive payloads in telemetry.  
10. **Break-glass access**: time-bound, approved, fully audited, tested regularly.  
11. **Evidence-by-design**: every control produces artifacts (configs, audit trails, access reviews).  
12. **Explicit data retention + deletion**: retention windows per data class; deletion workflows are auditable.  
13. **Idempotent integrations**: retries and reconciliation without double-charging or double-provisioning.  
14. **Defense in depth for secrets**: Key Vault + managed identity; no secrets in code or CI logs.

---

### 3) System context + C4 views (textual diagrams)

#### C4 Context (actors + externals)

```
 [Members]  --->  [Member Portal/App]  --->  [SaaS Platform]
 [Staff/Admins] -> [Admin Web App] ---->      |
 [IT/Security] ->  [SSO Provider] --------->  |
                                               |
                                               +--> [Payments Processor + POS Hardware] (integration)
                                               +--> [Access Control Vendors] (integration)
                                               +--> [Messaging Provider: SMS/Email] (integration)
                                               +--> [Accounting/ERP] (exports/integration)
                                               +--> [BI / Data Warehouse] (exports/connectors)
```

#### C4 Container (runtime containers)

```
                 +----------------------+
  Internet ----> | Azure Front Door WAF |  (public)
                 +----------+-----------+
                            |
                        (Private Link)
                            |
                 +----------v-----------+         +-------------------+
                 | Web (React) hosting  |         | Entra External ID  |
                 | Static + CDN origin  |<------->| (B2B SSO/OIDC/SAML)|
                 +----------+-----------+         +-------------------+
                            |
                 +----------v-----------+         +-------------------+
                 | API (FastAPI)        |<------->| Postgres Flexible  |
                 | Container Apps       |         | Server (private)   |
                 +----+-----------+-----+         +-------------------+
                      |           |
              +-------v--+     +--v------------------+
              | Workers  |     | Orchestrator        |
              | (sync)   |     | (Prefect)           |
              +----+-----+     +----------+----------+
                   |                      |
            +------v------+       +-------v---------+
            | Service Bus |       | Storage (exports|
            | (queues/DLQ)|       | + immutable logs)|
            +-------------+       +------------------+

 Observability: Azure Monitor + App Insights + Log Analytics (PHI-safe)
 Secrets/Keys: Azure Key Vault (managed identity)
```

#### C4 Component (backend modules within the modular monolith)

```
 [API Layer]
    |
    +--> Identity & Access (tenant model, RBAC/ABAC, admin delegation)
    +--> Membership & Billing Policies (status, freezes, policy templates)
    +--> POS & Reconciliation (ledger, refunds, exports)
    +--> Scheduling + Policy Engine (classes/lessons rules, waitlists, credits)
    +--> Multi-site Governance (templates, rollout, controlled variance)
    +--> Access Control Orchestration (truth layer + adapters + reconciliation)
    +--> Reporting & Exports (standard KPIs, BI-ready exports)
    +--> Integrations Framework (webhooks, adapters, certification harness)
    +--> Audit Log (append-only events + evidence pipeline)
```

---

### 4) Azure reference architecture (concrete, opinionated)

#### Compute (primary choice)
- **Primary compute**: **Azure Container Apps (ACA)** (Recommended)
  - **Why**: fast delivery, managed scaling, supports internal-only apps in a Container Apps Environment with VNet integration; lower ops than AKS for v1. (Likely)
  - **What runs on ACA**: FastAPI API, worker services, integration adapters, Prefect (server/agent), Langfuse (if used), small internal utilities.
- **When we switch to AKS (v2+)** (Assumption)
  - If we need GPU pools for local LLM at scale, complex networking/service mesh requirements, or large multi-tenant workload isolation.

#### Network (private-by-default)
- **VNet** with separate subnets:
  - **Ingress subnet** (for private origins / private endpoints)
  - **App subnet** (Container Apps Environment)
  - **Private Endpoint subnet** (Postgres, Key Vault, Storage, Service Bus, ACR)
  - **Management subnet** (bastion/jump, if used; GA)
- **Private endpoints** for:
  - **Azure Database for PostgreSQL Flexible Server**
  - **Azure Key Vault**
  - **Azure Storage**
  - **Azure Service Bus**
  - **Azure Container Registry (ACR)** (where supported)
- **Egress control**:
  - **NAT Gateway** for deterministic outbound IP
  - **Allowlist outbound** to only approved vendors (access control, payments, messaging)
  - **(GA) Azure Firewall** for richer policy + logging (Likely)
- **Private DNS zones** to resolve private endpoints.

#### Edge/WAF
- **Recommendation**: **Azure Front Door Premium + WAF** with **Private Link origins**
  - **Why**: global edge + WAF, supports private origin connectivity; simplifies public exposure to only the edge. (Likely)
  - **Pilot**: can start with Front Door Standard if Private Link origin complexity is a blocker, but keep the origin locked down. (Assumption)

#### Secrets/keys
- **Azure Key Vault** for secrets/keys/certs.
- **Managed identities** for ACA apps; **no shared secrets** between services.
- **Key rotation**: automated where possible; documented rotation runbooks.
- **Customer-managed keys (CMK)**: **GA** requirement for higher-procurement customers. (Likely)

#### Observability
- **Azure Monitor + Application Insights + Log Analytics**
  - **PHI-safe configuration**: disable body capture; restrict dimensions; sanitize exception messages; explicit allowlist of fields. (Likely)
  - **Access controls**: least privilege RBAC to logs; separate workspaces for prod; break-glass for security incidents.
  - **Retention**:
    - Pilot: 30–90 days for operational logs (Assumption)
    - GA: 180–365+ days depending on customer/procurement needs (Assumption)

#### Container registry
- **Azure Container Registry (ACR)** with private access; image scanning enabled (Defender).

#### Policy & security management
- **Azure Policy**: enforce private endpoints, deny public network access for data stores, tag/region constraints.  
- **Defender for Cloud**: container/image scanning, posture management.  
- **(Optional GA) Sentinel**: SIEM/SOAR for incident response in higher-regulated deals. (Assumption)

#### Pilot vs GA table (required immediately vs phased)
| Area | Pilot (required) | GA (hardening) |
|---|---|---|
| Network isolation | Private endpoints for Postgres/Key Vault/Storage; restricted egress via NAT + allowlists | Azure Firewall; full Private Link origins; tighter subnet separation + NSGs |
| Identity | Entra SSO (OIDC/SAML) + RBAC/ABAC in app | SCIM provisioning; access reviews; conditional access baselines |
| Audit logs | Append-only audit events + exportable reports | WORM immutability, tamper-evidence (hash chain / ledger), formal retention policy |
| Secrets | Key Vault + managed identity | CMK options, rotation automation, separation-of-duties workflows |
| Observability | PHI-safe logs/metrics/traces | SOC-style evidence packs, SIEM, advanced anomaly detection |
| DR | PITR backups; runbook | Tested DR exercises, cross-region strategy, validated RTO/RPO |

---

### 5) Domain decomposition (bounded contexts)

> **Guiding rule**: each domain “owns” its data and invariants; cross-domain communication is via internal APIs and domain events (outbox).

| Domain | Responsibilities + key entities | APIs / events | Data ownership | Failure modes + containment |
|---|---|---|---|---|
| Membership & Billing Policies | Plans, packages, member status, freezes/holds, cancellations, policy templates; **authoritative member status** | REST: members, plans, status changes; Events: `member.status_changed`, `policy.template_updated` | `members`, `plans`, `billing_policies`, `member_status_events` | Incorrect status propagation → access issues; contain via audit + reconciliation jobs |
| POS & Reconciliation | Item catalog, sales, refunds, closeout; exportable ledger; reconciliation identifiers | REST: transactions/refunds/closeout; Events: `pos.transaction_posted`, `pos.refund_issued` | `pos_transactions`, `pos_line_items`, `refunds`, `closeouts` | Double-posting or mismatched totals; contain via idempotency keys + ledger invariants |
| Basic CRM (Lead→Member) | Leads, stages, conversion reporting | REST: leads, stage changes; Events: `lead.converted` | `leads`, `lead_events` | Data quality issues; contain via required fields + validations |
| Scheduling + Policy Engine | Class schedules, capacity, waitlists, instructor assignment; late cancel/no-show; credits/makeups/prereqs; explainability | REST: schedules, bookings, policies; Events: `booking.created`, `policy.applied`, `credit.issued` | `classes`, `sessions`, `bookings`, `policy_rules`, `credits` | Policy bugs; contain via deterministic evaluation, audit records, override workflows |
| Multi-site Governance | Org/location model, templates, controlled variance, rollout controls | REST: orgs/locations, templates, permissions; Events: `governance.template_applied` | `orgs`, `locations`, `templates`, `template_rollouts` | Bad rollout impacts many sites; contain via staged rollout + approval gates |
| Access Control Orchestration | Truth layer mapping member status → entitlements; adapters per vendor; device health; exception handling + reconciliation | REST: access exceptions, device status; Events: `entitlement.provision_requested`, `entitlement.sync_failed` | `entitlements`, `access_exceptions`, `device_health`, `sync_state` | Vendor outage/backlog; contain via queues, DLQ, retries, manual override UX |
| Reporting & Exports | Standard KPIs, multi-site rollups, scheduled exports, BI readiness | REST: reports; Jobs: scheduled exports; Events: `export.generated` | `report_definitions`, `export_jobs`, `export_artifacts` | Long-running jobs; contain via async processing + rate limits |
| Integrations Framework | Webhooks, connectors, certification harness, vendor SLAs/test cases | REST: integration configs; Jobs: connector tests; Events: `integration.test_run_completed` | `integrations`, `webhook_subscriptions`, `cert_results` | Vendor changes break integration; contain via contract tests + versioned adapters |
| Identity/Admin | RBAC/ABAC, admin delegation, approvals, break-glass | REST: roles, assignments, approvals; Events: `admin.role_changed` | `users`, `roles`, `role_assignments`, `approvals` | Privilege escalation; contain via approvals + audit + SoD |
| Audit Log | Append-only audit events for sensitive actions; evidence pipeline | Query/export APIs; Event sink | `audit_events` (append-only) + immutable archive | Tampering risk; contain via WORM archive + restricted delete privileges |

---

### 6) Data architecture (Postgres + HIPAA-like controls)

#### Postgres deployment on Azure
- **Recommendation**: **Azure Database for PostgreSQL Flexible Server** with:
  - **Private access** (no public network)
  - **Zone-redundant HA** (GA; pilot if budget allows) (Likely)
  - **PITR backups** enabled; automated backups + retention policy (Likely)

#### Tenant strategy
- **Recommendation**: **Shared database + `tenant_id` + Postgres Row Level Security (RLS)** (Likely)
  - **Why**: operational simplicity, consistent migrations, supports mid-market scale; schema-per-tenant increases migration and query complexity; db-per-tenant increases cost/ops. (Likely)
  - **Guardrails**:
    - All tables include `tenant_id` (org) and (where relevant) `location_id`
    - RLS policies enforced via a tenant-scoped DB role/session variable
    - Automated tests ensure no cross-tenant access
- **Future** (Assumption): offer “isolated DB” for very large chains as an enterprise tier.

#### Encryption + key management
- **In transit**: enforce TLS between apps and Postgres; rotate certs per platform defaults.  
- **At rest**: Azure-managed storage encryption; **GA** path to CMK if needed. (Likely)
- **Secrets**: credentials and certs in Key Vault; apps use managed identity.

#### Backup/restore, PITR, retention
- PITR enabled; retention set to match pilot needs (e.g., 7–35 days) (Assumption)
- Backups are access-controlled (separate ops role); restore operations are audited (Likely)
- **GA**: documented restore tests; RTO/RPO validated and evidenced (Likely)

#### pgvector usage + PHI considerations
- **What embeddings represent**: (Assumption) search over non-PHI text (e.g., policy templates, help content, structured metadata), or **tokenized/redacted** text where needed.
- **PHI policy**: embeddings are treated as **sensitive**; do not embed raw PHI; apply redaction/tokenization first. (Likely)
- **Retention**: embeddings follow source record retention; re-embed on model upgrade/version change. (Likely)
- **Index**: IVFFlat/HNSW as appropriate; versioned embedding columns to support migration. (Assumption)

---

### 7) Identity, authZ, and admin governance (Azure reality check)

#### Keycloak vs Entra decision
- **Recommendation**: Prefer **Microsoft Entra** as the core IdP for B2B SaaS procurement. (Likely)
  - **Entra External ID** for customer identities + federation (OIDC/SAML).
  - **Entra ID** for internal workforce (engineering/support/admin).
- **Why not Keycloak by default**: additional operational burden, patching, HA, backup, and security ownership—hard to justify for v1 if Entra meets SSO needs. (Likely)
- **When Keycloak could still be used** (Assumption): if we need niche federation flows or tenant-specific customizations not supported by Entra.

#### Tenant model (org → locations → roles)
- **Model**:
  - **Tenant = Organization**
  - **Locations** belong to tenant
  - Roles can be scoped to:
    - Tenant-wide (e.g., Org Admin, Finance Admin)
    - Location-scoped (e.g., Front Desk, Manager)
    - Region/group-of-locations (Assumption)
- **AuthZ approach**: hybrid **RBAC + ABAC**
  - RBAC for coarse permissions
  - ABAC for location scope, approval requirements, and sensitive actions (refunds, overrides)

#### SSO / SCIM / admin delegation
- **SSO**: OIDC + SAML supported via Entra; per-tenant configuration. (Likely)
- **SCIM**: GA add for chains that demand provisioning automation. (Likely)
- **Admin delegation**: separate “security admin” vs “billing admin” roles; approvals for privilege changes. (Likely)
- **Access reviews**: GA requirement; export evidence. (Likely)

#### Audit logs (events + immutability + retention)
- **What we audit** (minimum):
  - Auth events: login success/failure, MFA/SSO events (as available)
  - Privileged actions: role changes, policy changes, refunds/adjustments, access-control overrides, export generation, integration config changes
  - Data lifecycle: deletion requests, retention actions
- **Immutability approach**:
  - Pilot: append-only `audit_events` + periodic export to Storage with restricted delete (Likely)
  - GA: WORM immutable storage and tamper-evident chaining; optional ledger (Likely)
- **Retention**: configurable per customer contract; start with 1 year for audit (Assumption)

---

### 8) HIPAA-like control set (mapped to engineering)

| Control objective | Technical implementation | Owner | Evidence artifact | Pilot vs GA |
|---|---|---|---|---|
| Access control | Entra SSO; RBAC/ABAC; least privilege roles; approval for privilege changes | CTO/Security | Role matrix; SSO config; access logs; screenshots/runbooks | Pilot+GA |
| Audit controls | Append-only audit events; exportable audit reports; immutability pipeline | CTO/DevOps | Audit schema; export samples; retention config | Pilot (basic) / GA (immutable) |
| Integrity | Idempotency keys; outbox; reconciliation jobs; signed exports | Eng | Design docs; test results; reconciliation reports | Pilot+GA |
| Transmission security | TLS everywhere; private endpoints; no public DB | DevOps | Network diagrams; Azure Policy evidence | Pilot+GA |
| Encryption at rest | Managed encryption; Key Vault; CMK path | DevOps/Security | Key Vault config; storage encryption settings | Pilot (managed) / GA (CMK optional) |
| Incident response | On-call + runbooks; alerting; break-glass access; postmortems | CTO | Runbooks; incident templates; access records | Pilot (light) / GA (formal) |
| Vendor management | Approved vendor list; DPAs; security questionnaires; egress allowlists | Security/Legal | Subprocessor list; contracts; allowlist config | Pilot / GA |
| Backup/DR | PITR; restore runbook; DR tests | DevOps | Backup settings; restore test report | Pilot (runbook) / GA (tested) |
| Data minimization | Purpose-based access; field-level redaction in logs; export scoping | Eng/Product | Data map; logging policy | Pilot+GA |
| Break-glass | Time-bound privileged role; approval + audit trail | Security/DevOps | Break-glass runbook + logs | Pilot (basic) / GA (reviewed) |

---

### 9) AI architecture (no-PHI-leakage by default)

#### Which workflows use LLMs (and which must not)
- **Allowed (PHI-safe by default)** (Assumption):
  - Internal operator support: drafting non-sensitive summaries from **non-PHI** metadata (e.g., “why did this export fail?”)
  - Developer productivity (code assistance) in isolated environments (no production data)
- **Not allowed by default**:
  - Sending member PII/PHI-like data or free-text notes to any model endpoint without explicit redaction/tokenization and vendor approvals. (Likely)

#### Data policy
- **Default**: redact/tokenize sensitive content before any LLM call; log only redacted prompts; keep prompts minimal. (Likely)
- **PHI-safe mode**: LLM features disabled or restricted to strictly non-sensitive corpora. (Likely)

#### Orchestration: LangChain vs Prefect/Service Bus
- **Recommendation**:
  - **LangChain** (or equivalent) only for prompt/tool composition **inside a single AI job**
  - **Prefect** for workflow orchestration (imports, syncs, report generation, AI pipelines)
  - **Service Bus** for durable queueing + DLQ
  - Avoid using Celery in v1 to reduce overlap and broker ops. (Likely)

#### Local model strategy (Azure hosting)
- **Pilot**: do not require GPU; ship without LLM or with “PHI-safe mode” only. (Likely)
- **If/when needed** (Assumption):
  - Run local model on **AKS GPU node pool** or **Azure ML** with VNet/private endpoints
  - Strict network isolation; no outbound internet from model runtime
  - Scale via job queue; cache embeddings where policy allows

#### If any hosted LLMs are considered (conservative)
- Only for **non-PHI** workloads, behind a feature flag, with explicit vendor data handling guarantees and legal approval. (Likely)
- If Azure-hosted LLM is used (e.g., Azure OpenAI) (Assumption): require private networking options, no training on customer data, and contract readiness; default remains “PHI-safe mode.”

#### Langfuse (PHI-safe)
- Capture: prompt/version metadata, timing, model name, cost, success/failure codes  
- Do **not** store raw prompts/responses containing sensitive data; store hashes/redacted snippets only. (Likely)

---

### 10) Async processing + orchestration plan

#### Job types and SLAs (examples)
- **Imports/migrations**: minutes–hours; must be resumable and auditable. (Likely)
- **Access-control sync**: near-real-time; seconds–minutes depending on vendor SLA. (Assumption)
- **Report generation / exports**: minutes; scheduled; throttled. (Likely)
- **AI jobs** (if enabled): seconds–minutes; queued; rate-limited. (Assumption)

#### Reliability patterns
- **Queues**: Azure Service Bus queues + topics as needed; per-domain DLQ. (Likely)
- **Retries**: exponential backoff; max attempts; poison-message handling. (Likely)
- **Idempotency**: idempotency keys per external call; dedupe in DB; outbox pattern. (Likely)
- **Scheduling ownership**: Prefect is single source of truth for schedules (avoid cron sprawl). (Likely)
- **Backpressure**: per-tenant rate limits; vendor-specific throttles; bulkheads per integration. (Likely)

---

### 11) API and integrations posture (gold set + reliability)

#### REST conventions
- Versioning: `/v1/...` with additive changes; breaking changes via `/v2`. (Likely)
- Pagination: cursor-based; consistent ordering. (Likely)
- Idempotency: `Idempotency-Key` for mutation endpoints where applicable. (Likely)
- Webhooks: signed payloads; retry strategy; customer-configurable endpoints. (Assumption)

#### Integration “gold set” approach and certification harness
- **Gold set**: support a narrow, explicitly documented initial set of access control vendors (and payment/POS integration path). (Known/Likely)
- **Certification harness**:
  - Contract tests per vendor adapter (happy-path + failure-mode simulations)
  - Sandbox environment validation
  - Signed acceptance record (vendor/partner + our owner) (Known/Likely)

#### Access control orchestration reliability plan
- Health checks: adapter connectivity + vendor API health + queue depth + device health ingestion. (Likely)
- Retries + DLQ: safe retries with idempotency; DLQ triage workflow. (Likely)
- Exception queues: staff-operable workflows (temporary access, grace windows) with full audit. (Known/Likely)
- Manual override hooks: UI for overrides, approvals if required, and automatic re-sync later. (Likely)

---

### 12) Non-functional requirements (NFRs) with concrete targets

> Targets are **(Assumption)** until validated with real pilot traffic + customer expectations.

| NFR | Pilot target | GA target |
|---|---:|---:|
| Availability (SLO) | 99.5% | 99.9%+ |
| p95 API latency (core reads) | < 500ms | < 250ms |
| p95 booking/checkout flows | < 1.5s | < 1.0s |
| RPO | 1 hour | 15 min |
| RTO | 8 hours | 2 hours |
| Observability | Logs/metrics/traces for core services; alerting on queues + DB | 24/7 on-call, SLO dashboards, SIEM integration (if needed) |
| Privacy retention | Defined retention by data class; deletion is auditable | Customer-configurable retention + automated enforcement |
| Data export controls | Role-gated exports; signed export artifacts | Fine-grained export scopes; full audit + approvals |
| Accessibility (web) | WCAG 2.1 AA “best effort” | WCAG 2.1 AA verified |

---

### 13) Deployment, CI/CD, and environment model (Azure)

#### Environments
- **Dev / Stage / Prod** with separate Azure subscriptions or resource groups; prod isolated. (Likely)
- Separate data planes; no prod data in dev. (Likely)

#### IaC
- **Recommendation**: Terraform or Bicep (pick one org-wide). (Assumption)
- Policy-as-code: Azure Policy assignments in IaC. (Likely)

#### CI/CD pipeline outline
- Build: lint/test, build container images, SBOM, vulnerability scan. (Likely)
- Sign: image signing (e.g., cosign) + provenance. (Assumption)
- Deploy: GitHub Actions with OIDC to Azure (or Azure DevOps) (Assumption)
- Migrations: automated but gated; rollback plan documented. (Likely)

#### Rollback strategy + feature flags
- Blue/green or revisions in ACA; quick rollback to last healthy revision. (Likely)
- Feature flags for risky integrations and AI features. (Likely)

#### Cost drivers and controls
- Biggest drivers: logs retention, background workers, data egress to vendors, and any GPU usage for LLM. (Likely)
- Controls: per-tenant rate limits; log sampling; budgets/alerts; scheduled export throttles. (Likely)

---

### 14) Roadmap and decision gates (30/60/90)

#### 30 days (pilot foundation)
- Ship: tenant model + RBAC/ABAC, audit event schema, core domain scaffolding, CI/CD, private Postgres, Service Bus. (Likely)
- Decide: compute (ACA), IdP (Entra), tenant isolation (RLS), initial integration gold set shortlist. (Likely)

#### 60 days (MVP scope to support paid pilots)
- Deliver table stakes baseline plus must-win wedges in “thin but complete” form:
  - Membership + status + policy templates
  - POS baseline + exportable ledger
  - Member portal/app booking
  - Scheduling + policy engine core rules
  - Multi-site governance basics
  - Reporting pack + exports (BI-ready)
  - Access control orchestration for 1 vendor (or 2 max) + certification harness (Likely)

#### 90 days (pilots + hardening for rollout)
- Run 2 chain pilots + 1 boutique group pilot (goal from CEO doc). (Likely)
- Add: device health dashboards, exception handling UX, reconciliation tooling, audit export tooling, runbooks. (Likely)

#### Decision gates
- **IAM readiness**: SSO + RBAC/ABAC + audit events for privileged actions.  
- **Audit evidence**: ability to export audit logs and show immutability direction.  
- **Network isolation**: private endpoints + restricted egress + WAF.  
- **Vendor reliability**: integration certification passed; SLAs and support escalation defined.  
- **Migration readiness**: memberships + POS items + CRM leads migration tooling validated.

---

### 15) Open questions (only what materially changes architecture)

1. **Access control vendors**: which **1–2** vendors are the initial “gold set” for pilots?  
2. **Payments/POS integration path**: are we integrating a processor directly, or relying on an existing POS ecosystem/hardware stack?  
3. **Customer SSO expectations**: do pilot chain customers require **SAML**, **SCIM**, or conditional access policies on day 1?  
4. **Data residency/regions**: single Azure region for pilots, or must support multi-region/country constraints early?  
5. **Member portal/app**: web-only for v1, or do we need native mobile (which changes auth/token and release strategy)?  
6. **Audit retention requirements**: what retention durations are customers asking for in procurement (e.g., 1 year vs 7 years)?  
7. **AI scope**: is any LLM feature required for pilots, or can we keep “PHI-safe mode” (off) until after pilot validation?  
8. **Support model**: do we need dedicated customer support tooling (ticketing + secure support access) baked into v1?


