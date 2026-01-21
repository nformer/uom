## Out-of-scope Business Rules (Do NOT Implement Now)

### Summary
- **Total out-of-scope rules**: 11
- **Counts by disposition**:
  - **Drop**: 1
  - **Defer**: 10
  - **Replace**: 0

---

### Out-of-scope Business Rules (Do NOT Implement Now)

- **ID**: BR-0027  
  **Rule (canonical)**: Support family/corporate/collective **group accounts** with typed groupings and limits.  
  **Disposition**: Defer  
  **Reason**: Valuable, but not required to deliver fitness-first MVP primitives; adds significant edge-case complexity.  
  **If Defer**: Add when “household / corporate billing + delegation” becomes a committed capability slice (Epic C/E).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §8 "Grouped Accounts" (L92-L99)`; `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md: household model (non-goal v1)`  
  **Confidence**: Medium  

- **ID**: BR-0028  
  **Rule (canonical)**: Support **user record merging** and admin/self-service ownership transfer workflows as first-class UX.  
  **Disposition**: Defer  
  **Reason**: Needed eventually, but should be implemented after unified identity “link-then-merge” safety model is finalized.  
  **If Defer**: Phase: Identity hardening (post-pilot); ties to dedupe/link-then-merge tooling.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §8 "Grouped Accounts" (L96-L99)`; `ProductRequirements/CoreConstructs/Unified User Model/CPO_Unified_User_Identity_Model_Product_Definition.md: "Link-then-merge"`  
  **Confidence**: Medium  

- **ID**: BR-0029  
  **Rule (canonical)**: Implement loyalty earn/redeem rules with expiration/cash-value treatment and liability accounting.  
  **Disposition**: Defer  
  **Reason**: Not required for MVP; introduces accounting/reporting depth and customer-specific policy complexity.  
  **If Defer**: Phase: Retention/loyalty module (post-MVP).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §17 "Loyalty Programs" (L178-L183)`  
  **Confidence**: High  

- **ID**: BR-0030  
  **Rule (canonical)**: Support workflow-triggered custom forms with optional e-signature and immutable signed records.  
  **Disposition**: Defer  
  **Reason**: High value for certain customers, but not necessary to validate core UOM/UCE primitives in initial pilots.  
  **If Defer**: Phase: Compliance + forms module (post-MVP) or earlier if a pilot requires waivers/signatures.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §18 "Forms & E-Signature" (L186-L192)`  
  **Confidence**: Medium  

- **ID**: BR-0031  
  **Rule (canonical)**: Provide iCal calendar integrations as a product capability.  
  **Disposition**: Defer  
  **Reason**: Integration convenience; not core to scheduling correctness and policy outcomes.  
  **If Defer**: Phase: Integrations pack for scheduling (post-MVP).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §12 "Bookings & Calendars" (L131-L137)`  
  **Confidence**: High  

- **ID**: BR-0032  
  **Rule (canonical)**: Support SMTP relay configuration as a first-class notification delivery option.  
  **Disposition**: Defer  
  **Reason**: Nice-to-have for enterprises; can start with a gold-set messaging provider approach.  
  **If Defer**: Phase: Enterprise messaging controls (post-MVP).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §13 "Notifications & Email" (L140-L147)`  
  **Confidence**: Medium  

- **ID**: BR-0033  
  **Rule (canonical)**: Support Bluetooth keys/fobs/QR/barcode hardware identifiers as first-class check-in credentials.  
  **Disposition**: Defer  
  **Reason**: Hardware credential breadth should follow access control “gold set” vendor choices and certification approach.  
  **If Defer**: Phase: Access control credential expansion (Epic E Capability 12 hardening).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §14 "POS, Tills & Hardware" (L150-L156)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: gold set approach`  
  **Confidence**: Medium  

- **ID**: BR-0034  
  **Rule (canonical)**: Photo ID verification workflows are built into POS/check-in and stored/managed by the platform.  
  **Disposition**: Defer  
  **Reason**: Increases sensitive-data scope and retention obligations; implement only with explicit decision and safeguards.  
  **If Defer**: Phase: Identity assurance / high-risk fraud controls (post-pilot) — **NEEDS DECISION** on whether pilots require storage vs “view-only/no retention”.  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §14 "POS, Tills & Hardware" (L154-L156)`; `Exec/COO/COO_Compliance_and_Regulatory_Oversight_Assessment.md: sensitive photo/ID handling`  
  **Confidence**: Low  

- **ID**: BR-0035  
  **Rule (canonical)**: Implement full invoicing/journal-entry logic and GAAP deferred-vs-earned revenue automation.  
  **Disposition**: Defer  
  **Reason**: Explicitly out of MVP per UCE “hooks not GL”; requires accounting integration and recognition policy design.  
  **If Defer**: Phase: Accounting integration pack + revenue recognition (post-MVP).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §15 "Pricing, Billing & Accounting" (L159-L166)`; `ProductRequirements/CoreConstructs/Unified Charge Engine/CPO_CTO_Unified_Charge_Engine_Spec.md: non-goal (not GL/ERP)`  
  **Confidence**: High  

- **ID**: BR-0036  
  **Rule (canonical)**: Commission tracking is implemented as a first-class rules engine in v1.  
  **Disposition**: Defer  
  **Reason**: Not required to win fitness MVP; can be supported later via exports or add-on module.  
  **If Defer**: Phase: Staff compensation/export hooks (post-MVP).  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §15 "Pricing, Billing & Accounting" (L164-L166)`; `ProductRequirements/IntelliOralReview.md: §9 "Staff & HR (Light)" (L102-L107)`  
  **Confidence**: High  

- **ID**: BR-0037  
  **Rule (canonical)**: The product must ship a “native calendar UI” as a business rule requirement.  
  **Disposition**: Drop  
  **Reason**: UI preference, not a business rule; scheduling correctness and manageability are covered by other in-scope rules.  
  **If Defer**: —  
  **Source(s)**: `ProductRequirements/IntelliOralReview.md: §12 "Bookings & Calendars" (L131-L135)`  
  **Confidence**: High  
