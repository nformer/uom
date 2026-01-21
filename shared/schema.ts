import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, boolean, timestamp, jsonb, decimal } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// ORGANIZATION HIERARCHY (BR-0002: Finance-safe hierarchy)
// ============================================================================

export const tenants = pgTable("tenants", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const businessEntities = pgTable("business_entities", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  legalName: text("legal_name"),
  taxId: text("tax_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const locations = pgTable("locations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id),
  name: text("name").notNull(),
  timezone: text("timezone").notNull().default("America/New_York"),
  address: text("address"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// USERS & RBAC (BR-0006, BR-0007, UM-REQ-001 to UM-REQ-006)
// ============================================================================

export const userRoleEnum = ["company_admin", "location_manager", "finance_admin", "front_desk", "instructor", "auditor", "security_admin", "member"] as const;
export const userStatusEnum = ["active", "deactivated", "pending"] as const;
export const invitationStatusEnum = ["pending", "accepted", "expired", "revoked"] as const;
export const scopeTypeEnum = ["company", "business_entity", "location", "department"] as const;

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  email: text("email").notNull(),
  phone: text("phone"),
  name: text("name").notNull(),
  role: text("role").notNull().default("front_desk"),
  scopeType: text("scope_type").notNull().default("location"),
  scopeId: varchar("scope_id"),
  status: text("status").notNull().default("active"),
  isActive: boolean("is_active").default(true).notNull(),
  lastActivityAt: timestamp("last_activity_at"),
  deactivatedAt: timestamp("deactivated_at"),
  deactivatedBy: varchar("deactivated_by"),
  deactivationReason: text("deactivation_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// UM-REQ-002: Staff/admin invite-only onboarding with scoped, expiring invitations
export const staffInvitations = pgTable("staff_invitations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  email: text("email").notNull(),
  name: text("name"),
  role: text("role").notNull(),
  scopeType: text("scope_type").notNull().default("location"),
  scopeId: varchar("scope_id"),
  invitedBy: varchar("invited_by").notNull().references(() => users.id),
  status: text("status").notNull().default("pending"),
  token: text("token").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  acceptedAt: timestamp("accepted_at"),
  acceptedUserId: varchar("accepted_user_id").references(() => users.id),
  revokedAt: timestamp("revoked_at"),
  revokedBy: varchar("revoked_by").references(() => users.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// UM-REQ-004: Role assignments with scopes (allows multiple roles per user)
export const roleAssignments = pgTable("role_assignments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  role: text("role").notNull(),
  scopeType: text("scope_type").notNull(),
  scopeId: varchar("scope_id"),
  grantedBy: varchar("granted_by").notNull().references(() => users.id),
  grantedAt: timestamp("granted_at").defaultNow().notNull(),
  expiresAt: timestamp("expires_at"),
  revokedAt: timestamp("revoked_at"),
  revokedBy: varchar("revoked_by").references(() => users.id),
  reason: text("reason"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// PERMISSIONS (UM-REQ-007: Role-Permission Configuration)
// ============================================================================

export const permissions = pgTable("permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  code: text("code").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  category: text("category").notNull(),
  isSystem: boolean("is_system").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const rolePermissions = pgTable("role_permissions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  role: text("role").notNull(),
  permissionId: varchar("permission_id").notNull().references(() => permissions.id),
  grantedBy: varchar("granted_by").references(() => users.id),
  grantedAt: timestamp("granted_at").defaultNow().notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// DIMENSIONS / STEWARDSHIP (BR-0004: Publish governance)
// ============================================================================

export const categories = pgTable("categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const taxCategories = pgTable("tax_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  rate: decimal("rate", { precision: 5, scale: 4 }).notNull().default("0"),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const revenueCategories = pgTable("revenue_categories", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  glCode: text("gl_code"),
  description: text("description"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// UNIFIED OFFERING MODEL (BR-0003, BR-0004, BR-0005)
// ============================================================================

export const offeringTypeEnum = ["membership", "class", "appointment", "rental", "retail", "gift_card", "package"] as const;
export const offeringStatusEnum = ["draft", "published", "retired"] as const;
export const channelEnum = ["web", "pos", "admin"] as const;

export const offerings = pgTable("offerings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(),
  status: text("status").notNull().default("draft"),
  currentVersionId: varchar("current_version_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const offeringVersions = pgTable("offering_versions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  offeringId: varchar("offering_id").notNull().references(() => offerings.id),
  versionNumber: integer("version_number").notNull().default(1),
  name: text("name").notNull(),
  description: text("description"),
  type: text("type").notNull(),
  price: decimal("price", { precision: 10, scale: 2 }).notNull().default("0"),
  categoryId: varchar("category_id").references(() => categories.id),
  taxCategoryId: varchar("tax_category_id").references(() => taxCategories.id),
  revenueCategoryId: varchar("revenue_category_id").references(() => revenueCategories.id),
  channelsEnabled: text("channels_enabled").array().notNull().default(sql`ARRAY['web', 'pos', 'admin']`),
  locationIds: text("location_ids").array().notNull().default(sql`ARRAY[]::text[]`),
  moduleConfig: jsonb("module_config").default({}),
  publishedAt: timestamp("published_at"),
  publishedBy: varchar("published_by"),
  publishReason: text("publish_reason"),
  isImmutable: boolean("is_immutable").default(false).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// AUDIT LOG (BR-0010: Append-only audit)
// ============================================================================

export const auditEvents = pgTable("audit_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  eventType: text("event_type").notNull(),
  entityType: text("entity_type").notNull(),
  entityId: varchar("entity_id").notNull(),
  actorId: varchar("actor_id"),
  actorEmail: text("actor_email"),
  scopeType: text("scope_type"),
  scopeId: varchar("scope_id"),
  beforeSnapshot: jsonb("before_snapshot"),
  afterSnapshot: jsonb("after_snapshot"),
  metadata: jsonb("metadata").default({}),
  reason: text("reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// UCE: CHARGES (Quote/Commit/Adjust/Refund)
// ============================================================================

export const chargeStatusEnum = ["quoted", "committed", "paid", "partial", "unpaid", "refunded"] as const;

export const charges = pgTable("charges", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  businessEntityId: varchar("business_entity_id").notNull().references(() => businessEntities.id),
  locationId: varchar("location_id").notNull().references(() => locations.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name"),
  customerEmail: text("customer_email"),
  status: text("status").notNull().default("quoted"),
  channel: text("channel").notNull().default("pos"),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull().default("0"),
  taxTotal: decimal("tax_total", { precision: 10, scale: 2 }).notNull().default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull().default("0"),
  paidAmount: decimal("paid_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  paymentMethod: text("payment_method"),
  isPayLater: boolean("is_pay_later").default(false).notNull(),
  isComp: boolean("is_comp").default(false).notNull(),
  compReason: text("comp_reason"),
  idempotencyKey: varchar("idempotency_key").unique(),
  committedAt: timestamp("committed_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const chargeLineItems = pgTable("charge_line_items", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chargeId: varchar("charge_id").notNull().references(() => charges.id),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  offeringName: text("offering_name").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: decimal("unit_price", { precision: 10, scale: 2 }).notNull(),
  subtotal: decimal("subtotal", { precision: 10, scale: 2 }).notNull(),
  taxRate: decimal("tax_rate", { precision: 5, scale: 4 }).notNull().default("0"),
  taxAmount: decimal("tax_amount", { precision: 10, scale: 2 }).notNull().default("0"),
  total: decimal("total", { precision: 10, scale: 2 }).notNull(),
  categoryId: varchar("category_id"),
  taxCategoryId: varchar("tax_category_id"),
  revenueCategoryId: varchar("revenue_category_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const adjustments = pgTable("adjustments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chargeId: varchar("charge_id").notNull().references(() => charges.id),
  lineItemId: varchar("line_item_id").references(() => chargeLineItems.id),
  type: text("type").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  actorId: varchar("actor_id"),
  actorEmail: text("actor_email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const refunds = pgTable("refunds", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chargeId: varchar("charge_id").notNull().references(() => charges.id),
  lineItemId: varchar("line_item_id").references(() => chargeLineItems.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  actorId: varchar("actor_id"),
  actorEmail: text("actor_email"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// MEMBERSHIPS (EB-REQ-001, EB-REQ-002: Membership status lifecycle)
// ============================================================================

export const membershipStatusEnum = ["active", "past_due", "frozen", "cancelled"] as const;

export const memberships = pgTable("memberships", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  chargeId: varchar("charge_id").references(() => charges.id),
  status: text("status").notNull().default("active"),
  startDate: timestamp("start_date").defaultNow().notNull(),
  endDate: timestamp("end_date"),
  frozenAt: timestamp("frozen_at"),
  frozenReason: text("frozen_reason"),
  unfreezeDate: timestamp("unfreeze_date"),
  cancelledAt: timestamp("cancelled_at"),
  cancelReason: text("cancel_reason"),
  pastDueAt: timestamp("past_due_at"),
  pastDueReason: text("past_due_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ============================================================================
// CREDIT PACKS / ENTITLEMENTS (EB-REQ-003, EB-REQ-004)
// ============================================================================

export const creditBalances = pgTable("credit_balances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  chargeId: varchar("charge_id").references(() => charges.id),
  initialCredits: integer("initial_credits").notNull(),
  remainingCredits: integer("remaining_credits").notNull(),
  expiresAt: timestamp("expires_at"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const creditRedemptions = pgTable("credit_redemptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  creditBalanceId: varchar("credit_balance_id").notNull().references(() => creditBalances.id),
  chargeId: varchar("charge_id").notNull().references(() => charges.id),
  chargeLineItemId: varchar("charge_line_item_id").references(() => chargeLineItems.id),
  creditsUsed: integer("credits_used").notNull(),
  redeemedOfferingVersionId: varchar("redeemed_offering_version_id").references(() => offeringVersions.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// PAYMENT ATTEMPTS (FRD-B-REQ-002: Tokenization-only, no raw card data)
// ============================================================================

export const paymentAttemptStatusEnum = ["pending", "succeeded", "failed", "cancelled"] as const;

export const paymentAttempts = pgTable("payment_attempts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  chargeId: varchar("charge_id").notNull().references(() => charges.id),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  status: text("status").notNull().default("pending"),
  paymentMethod: text("payment_method").notNull(),
  providerRef: text("provider_ref"),
  providerResponse: jsonb("provider_response"),
  failureReason: text("failure_reason"),
  attemptedBy: varchar("attempted_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// BOOKINGS (Minimal for demo - references OfferingVersion)
// ============================================================================

export const bookingStatusEnum = ["confirmed", "cancelled", "no_show", "completed"] as const;
export const bookingCancelOutcomeEnum = ["none", "fee", "credit", "refund"] as const;

export const bookings = pgTable("bookings", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  locationId: varchar("location_id").notNull().references(() => locations.id),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  chargeId: varchar("charge_id").references(() => charges.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  scheduledAt: timestamp("scheduled_at").notNull(),
  status: text("status").notNull().default("confirmed"),
  cancelledAt: timestamp("cancelled_at"),
  cancelOutcome: text("cancel_outcome"),
  cancelOutcomeReason: text("cancel_outcome_reason"),
  policySourceId: varchar("policy_source_id"),
  policySourceLabel: text("policy_source_label"),
  channel: text("channel").notNull().default("pos"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// EPIC C: MEMBER EXPERIENCE + BASIC CRM
// ============================================================================

// Leads (FRD-C-REQ-006: Basic CRM pipeline)
export const leadStageEnum = ["new", "contacted", "trial", "converted", "lost"] as const;

export const leads = pgTable("leads", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  locationId: varchar("location_id").notNull().references(() => locations.id),
  name: text("name").notNull(),
  email: text("email"),
  phone: text("phone"),
  interestType: text("interest_type"),
  stage: text("stage").notNull().default("new"),
  source: text("source"),
  notes: text("notes"),
  convertedUserId: varchar("converted_user_id"),
  convertedAt: timestamp("converted_at"),
  assignedTo: varchar("assigned_to"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Lead Tasks (CRM pipeline tasks)
export const leadTaskStatusEnum = ["pending", "completed", "cancelled"] as const;

export const leadTasks = pgTable("lead_tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  leadId: varchar("lead_id").notNull().references(() => leads.id),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  type: text("type").notNull(),
  description: text("description"),
  dueDate: timestamp("due_date"),
  status: text("status").notNull().default("pending"),
  completedAt: timestamp("completed_at"),
  completedBy: varchar("completed_by"),
  createdBy: varchar("created_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Consent Entries (FRD-C-REQ-005: Consent-managed messaging)
export const consentChannelEnum = ["email", "sms"] as const;

export const consentEntries = pgTable("consent_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  userId: varchar("user_id"),
  leadId: varchar("lead_id"),
  channel: text("channel").notNull(),
  optedIn: boolean("opted_in").notNull().default(false),
  optedInAt: timestamp("opted_in_at"),
  optedOutAt: timestamp("opted_out_at"),
  source: text("source"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Notification Events (PHI-safe delivery tracking)
export const notificationStatusEnum = ["pending", "sent", "delivered", "failed", "suppressed"] as const;

export const notificationEvents = pgTable("notification_events", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  recipientId: varchar("recipient_id"),
  recipientType: text("recipient_type"),
  channel: text("channel").notNull(),
  notificationType: text("notification_type").notNull(),
  status: text("status").notNull().default("pending"),
  providerRef: text("provider_ref"),
  failureReason: text("failure_reason"),
  suppressedReason: text("suppressed_reason"),
  relatedEntityType: text("related_entity_type"),
  relatedEntityId: varchar("related_entity_id"),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Delegations (Guardian/dependent relationships - EC-REQ-003)
export const delegations = pgTable("delegations", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  guardianId: varchar("guardian_id").notNull(),
  dependentId: varchar("dependent_id").notNull(),
  canBook: boolean("can_book").notNull().default(true),
  canPay: boolean("can_pay").notNull().default(true),
  canViewReceipts: boolean("can_view_receipts").notNull().default(true),
  grantedAt: timestamp("granted_at").defaultNow().notNull(),
  revokedAt: timestamp("revoked_at"),
  grantedBy: varchar("granted_by"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// EPIC D: LESSONS + CLASSES EXCELLENCE
// ============================================================================

// Class Schedules - Recurring schedule patterns (FRD-D-REQ-001)
export const scheduleRecurrenceEnum = ["once", "daily", "weekly", "monthly"] as const;

export const classSchedules = pgTable("class_schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  locationId: varchar("location_id").notNull().references(() => locations.id),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  instructorId: varchar("instructor_id").references(() => users.id),
  name: text("name").notNull(),
  description: text("description"),
  recurrenceType: text("recurrence_type").notNull().default("weekly"),
  daysOfWeek: integer("days_of_week").array(),
  startTime: text("start_time").notNull(),
  durationMinutes: integer("duration_minutes").notNull().default(60),
  capacity: integer("capacity").notNull().default(20),
  roomResource: text("room_resource"),
  startDate: timestamp("start_date").notNull(),
  endDate: timestamp("end_date"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Session Instances - Materialized class occurrences (FRD-D-REQ-001)
export const sessionInstanceStatusEnum = ["scheduled", "in_progress", "completed", "cancelled"] as const;

export const sessionInstances = pgTable("session_instances", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  scheduleId: varchar("schedule_id").notNull().references(() => classSchedules.id),
  locationId: varchar("location_id").notNull().references(() => locations.id),
  offeringVersionId: varchar("offering_version_id").notNull().references(() => offeringVersions.id),
  instructorId: varchar("instructor_id").references(() => users.id),
  substituteInstructorId: varchar("substitute_instructor_id").references(() => users.id),
  scheduledAt: timestamp("scheduled_at").notNull(),
  endAt: timestamp("end_at").notNull(),
  capacity: integer("capacity").notNull(),
  bookedCount: integer("booked_count").notNull().default(0),
  checkedInCount: integer("checked_in_count").notNull().default(0),
  noShowCount: integer("no_show_count").notNull().default(0),
  status: text("status").notNull().default("scheduled"),
  roomResource: text("room_resource"),
  notes: text("notes"),
  cancelledAt: timestamp("cancelled_at"),
  cancelReason: text("cancel_reason"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Attendance Records - Check-in/no-show tracking (ED-REQ-004)
export const attendanceStatusEnum = ["booked", "checked_in", "no_show", "cancelled", "late_cancel"] as const;

export const attendanceRecords = pgTable("attendance_records", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  sessionInstanceId: varchar("session_instance_id").notNull().references(() => sessionInstances.id),
  bookingId: varchar("booking_id").notNull().references(() => bookings.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  status: text("status").notNull().default("booked"),
  checkedInAt: timestamp("checked_in_at"),
  checkedInBy: varchar("checked_in_by"),
  markedNoShowAt: timestamp("marked_no_show_at"),
  markedNoShowBy: varchar("marked_no_show_by"),
  policyOutcomeId: varchar("policy_outcome_id"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Staff Availability - Working hours and time-off (ED-REQ-007)
export const availabilityTypeEnum = ["working_hours", "time_off", "buffer"] as const;

export const staffAvailability = pgTable("staff_availability", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  locationId: varchar("location_id").references(() => locations.id),
  availabilityType: text("availability_type").notNull().default("working_hours"),
  dayOfWeek: integer("day_of_week"),
  startTime: text("start_time"),
  endTime: text("end_time"),
  specificDate: timestamp("specific_date"),
  isRecurring: boolean("is_recurring").notNull().default(true),
  notes: text("notes"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Waitlist Entries - Notify-only waitlist (ED-REQ-005)
export const waitlistStatusEnum = ["waiting", "notified", "converted", "expired", "removed"] as const;

export const waitlistEntries = pgTable("waitlist_entries", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  sessionInstanceId: varchar("session_instance_id").notNull().references(() => sessionInstances.id),
  customerId: varchar("customer_id"),
  customerName: text("customer_name").notNull(),
  customerEmail: text("customer_email"),
  position: integer("position").notNull(),
  status: text("status").notNull().default("waiting"),
  joinedAt: timestamp("joined_at").defaultNow().notNull(),
  notifiedAt: timestamp("notified_at"),
  convertedAt: timestamp("converted_at"),
  convertedBookingId: varchar("converted_booking_id").references(() => bookings.id),
  expiresAt: timestamp("expires_at"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Policy Packs - Policy definitions (FRD-D-REQ-003)
export const policyPacks = pgTable("policy_packs", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  name: text("name").notNull(),
  description: text("description"),
  isDefault: boolean("is_default").default(false).notNull(),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Policy Rules - Individual rules within packs (FRD-D-REQ-003)
export const policyRuleTypeEnum = ["late_cancel", "no_show", "credit", "makeup", "prerequisite"] as const;
export const policyOutcomeTypeEnum = ["fee", "credit_deduct", "credit_grant", "makeup_grant", "block", "warn", "none"] as const;

export const policyRules = pgTable("policy_rules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  policyPackId: varchar("policy_pack_id").notNull().references(() => policyPacks.id),
  ruleType: text("rule_type").notNull(),
  name: text("name").notNull(),
  description: text("description"),
  conditionHoursBeforeStart: integer("condition_hours_before_start"),
  outcomeType: text("outcome_type").notNull(),
  outcomeAmount: decimal("outcome_amount", { precision: 10, scale: 2 }),
  outcomePercentage: decimal("outcome_percentage", { precision: 5, scale: 2 }),
  outcomeCredits: integer("outcome_credits"),
  messageTemplate: text("message_template"),
  priority: integer("priority").notNull().default(0),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Policy Attachments - Scope-based policy binding (FRD-D-REQ-003)
export const policyScopeTypeEnum = ["org", "location", "offering_template", "offering"] as const;

export const policyAttachments = pgTable("policy_attachments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  policyPackId: varchar("policy_pack_id").notNull().references(() => policyPacks.id),
  scopeType: text("scope_type").notNull(),
  scopeId: varchar("scope_id"),
  priority: integer("priority").notNull().default(0),
  effectiveFrom: timestamp("effective_from").defaultNow().notNull(),
  effectiveUntil: timestamp("effective_until"),
  isActive: boolean("is_active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Policy Outcomes - Applied policy results (FRD-D-REQ-004)
export const policyOutcomes = pgTable("policy_outcomes", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  bookingId: varchar("booking_id").references(() => bookings.id),
  attendanceRecordId: varchar("attendance_record_id"),
  policyRuleId: varchar("policy_rule_id").notNull().references(() => policyRules.id),
  policyPackId: varchar("policy_pack_id").notNull().references(() => policyPacks.id),
  triggeredEvent: text("triggered_event").notNull(),
  outcomeType: text("outcome_type").notNull(),
  outcomeAmount: decimal("outcome_amount", { precision: 10, scale: 2 }),
  outcomeCredits: integer("outcome_credits"),
  chargeId: varchar("charge_id").references(() => charges.id),
  adjustmentId: varchar("adjustment_id").references(() => adjustments.id),
  refundId: varchar("refund_id").references(() => refunds.id),
  message: text("message"),
  isWaived: boolean("is_waived").default(false).notNull(),
  waivedBy: varchar("waived_by"),
  waivedReason: text("waived_reason"),
  appliedAt: timestamp("applied_at").defaultNow().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// Policy Exceptions - Override records with approval (FRD-D-REQ-005)
export const exceptionStatusEnum = ["pending", "approved", "denied", "applied"] as const;

export const policyExceptions = pgTable("policy_exceptions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  tenantId: varchar("tenant_id").notNull().references(() => tenants.id),
  bookingId: varchar("booking_id").references(() => bookings.id),
  policyOutcomeId: varchar("policy_outcome_id").references(() => policyOutcomes.id),
  exceptionType: text("exception_type").notNull(),
  reasonCode: text("reason_code").notNull(),
  reasonDescription: text("reason_description"),
  status: text("status").notNull().default("pending"),
  requestedBy: varchar("requested_by").notNull(),
  requestedAt: timestamp("requested_at").defaultNow().notNull(),
  approvedBy: varchar("approved_by"),
  approvedAt: timestamp("approved_at"),
  deniedBy: varchar("denied_by"),
  deniedAt: timestamp("denied_at"),
  denialReason: text("denial_reason"),
  adjustmentId: varchar("adjustment_id").references(() => adjustments.id),
  refundId: varchar("refund_id").references(() => refunds.id),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const tenantsRelations = relations(tenants, ({ many }) => ({
  businessEntities: many(businessEntities),
  locations: many(locations),
  users: many(users),
  categories: many(categories),
  taxCategories: many(taxCategories),
  revenueCategories: many(revenueCategories),
  offerings: many(offerings),
  auditEvents: many(auditEvents),
  charges: many(charges),
  bookings: many(bookings),
  memberships: many(memberships),
  creditBalances: many(creditBalances),
  leads: many(leads),
  consentEntries: many(consentEntries),
  notificationEvents: many(notificationEvents),
  delegations: many(delegations),
  classSchedules: many(classSchedules),
  sessionInstances: many(sessionInstances),
  policyPacks: many(policyPacks),
}));

export const businessEntitiesRelations = relations(businessEntities, ({ one, many }) => ({
  tenant: one(tenants, { fields: [businessEntities.tenantId], references: [tenants.id] }),
  locations: many(locations),
  charges: many(charges),
}));

export const locationsRelations = relations(locations, ({ one, many }) => ({
  tenant: one(tenants, { fields: [locations.tenantId], references: [tenants.id] }),
  businessEntity: one(businessEntities, { fields: [locations.businessEntityId], references: [businessEntities.id] }),
  charges: many(charges),
  bookings: many(bookings),
}));

export const usersRelations = relations(users, ({ one }) => ({
  tenant: one(tenants, { fields: [users.tenantId], references: [tenants.id] }),
}));

export const offeringsRelations = relations(offerings, ({ one, many }) => ({
  tenant: one(tenants, { fields: [offerings.tenantId], references: [tenants.id] }),
  versions: many(offeringVersions),
}));

export const offeringVersionsRelations = relations(offeringVersions, ({ one }) => ({
  offering: one(offerings, { fields: [offeringVersions.offeringId], references: [offerings.id] }),
  category: one(categories, { fields: [offeringVersions.categoryId], references: [categories.id] }),
  taxCategory: one(taxCategories, { fields: [offeringVersions.taxCategoryId], references: [taxCategories.id] }),
  revenueCategory: one(revenueCategories, { fields: [offeringVersions.revenueCategoryId], references: [revenueCategories.id] }),
}));

export const chargesRelations = relations(charges, ({ one, many }) => ({
  tenant: one(tenants, { fields: [charges.tenantId], references: [tenants.id] }),
  businessEntity: one(businessEntities, { fields: [charges.businessEntityId], references: [businessEntities.id] }),
  location: one(locations, { fields: [charges.locationId], references: [locations.id] }),
  lineItems: many(chargeLineItems),
  adjustments: many(adjustments),
  refunds: many(refunds),
  paymentAttempts: many(paymentAttempts),
}));

export const chargeLineItemsRelations = relations(chargeLineItems, ({ one }) => ({
  charge: one(charges, { fields: [chargeLineItems.chargeId], references: [charges.id] }),
  offeringVersion: one(offeringVersions, { fields: [chargeLineItems.offeringVersionId], references: [offeringVersions.id] }),
}));

export const adjustmentsRelations = relations(adjustments, ({ one }) => ({
  charge: one(charges, { fields: [adjustments.chargeId], references: [charges.id] }),
  lineItem: one(chargeLineItems, { fields: [adjustments.lineItemId], references: [chargeLineItems.id] }),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  charge: one(charges, { fields: [refunds.chargeId], references: [charges.id] }),
  lineItem: one(chargeLineItems, { fields: [refunds.lineItemId], references: [chargeLineItems.id] }),
}));

export const bookingsRelations = relations(bookings, ({ one }) => ({
  tenant: one(tenants, { fields: [bookings.tenantId], references: [tenants.id] }),
  location: one(locations, { fields: [bookings.locationId], references: [locations.id] }),
  offeringVersion: one(offeringVersions, { fields: [bookings.offeringVersionId], references: [offeringVersions.id] }),
  charge: one(charges, { fields: [bookings.chargeId], references: [charges.id] }),
}));

export const membershipsRelations = relations(memberships, ({ one }) => ({
  tenant: one(tenants, { fields: [memberships.tenantId], references: [tenants.id] }),
  offeringVersion: one(offeringVersions, { fields: [memberships.offeringVersionId], references: [offeringVersions.id] }),
  charge: one(charges, { fields: [memberships.chargeId], references: [charges.id] }),
}));

export const creditBalancesRelations = relations(creditBalances, ({ one, many }) => ({
  tenant: one(tenants, { fields: [creditBalances.tenantId], references: [tenants.id] }),
  offeringVersion: one(offeringVersions, { fields: [creditBalances.offeringVersionId], references: [offeringVersions.id] }),
  charge: one(charges, { fields: [creditBalances.chargeId], references: [charges.id] }),
  redemptions: many(creditRedemptions),
}));

export const creditRedemptionsRelations = relations(creditRedemptions, ({ one }) => ({
  creditBalance: one(creditBalances, { fields: [creditRedemptions.creditBalanceId], references: [creditBalances.id] }),
  charge: one(charges, { fields: [creditRedemptions.chargeId], references: [charges.id] }),
  chargeLineItem: one(chargeLineItems, { fields: [creditRedemptions.chargeLineItemId], references: [chargeLineItems.id] }),
  redeemedOfferingVersion: one(offeringVersions, { fields: [creditRedemptions.redeemedOfferingVersionId], references: [offeringVersions.id] }),
}));

export const paymentAttemptsRelations = relations(paymentAttempts, ({ one }) => ({
  charge: one(charges, { fields: [paymentAttempts.chargeId], references: [charges.id] }),
}));

// Epic C Relations
export const leadsRelations = relations(leads, ({ one, many }) => ({
  tenant: one(tenants, { fields: [leads.tenantId], references: [tenants.id] }),
  location: one(locations, { fields: [leads.locationId], references: [locations.id] }),
  tasks: many(leadTasks),
}));

export const leadTasksRelations = relations(leadTasks, ({ one }) => ({
  lead: one(leads, { fields: [leadTasks.leadId], references: [leads.id] }),
  tenant: one(tenants, { fields: [leadTasks.tenantId], references: [tenants.id] }),
}));

export const consentEntriesRelations = relations(consentEntries, ({ one }) => ({
  tenant: one(tenants, { fields: [consentEntries.tenantId], references: [tenants.id] }),
}));

export const notificationEventsRelations = relations(notificationEvents, ({ one }) => ({
  tenant: one(tenants, { fields: [notificationEvents.tenantId], references: [tenants.id] }),
}));

export const delegationsRelations = relations(delegations, ({ one }) => ({
  tenant: one(tenants, { fields: [delegations.tenantId], references: [tenants.id] }),
}));

// Epic D Relations
export const classSchedulesRelations = relations(classSchedules, ({ one, many }) => ({
  tenant: one(tenants, { fields: [classSchedules.tenantId], references: [tenants.id] }),
  location: one(locations, { fields: [classSchedules.locationId], references: [locations.id] }),
  offeringVersion: one(offeringVersions, { fields: [classSchedules.offeringVersionId], references: [offeringVersions.id] }),
  instructor: one(users, { fields: [classSchedules.instructorId], references: [users.id] }),
  sessionInstances: many(sessionInstances),
}));

export const sessionInstancesRelations = relations(sessionInstances, ({ one, many }) => ({
  tenant: one(tenants, { fields: [sessionInstances.tenantId], references: [tenants.id] }),
  schedule: one(classSchedules, { fields: [sessionInstances.scheduleId], references: [classSchedules.id] }),
  location: one(locations, { fields: [sessionInstances.locationId], references: [locations.id] }),
  offeringVersion: one(offeringVersions, { fields: [sessionInstances.offeringVersionId], references: [offeringVersions.id] }),
  attendanceRecords: many(attendanceRecords),
  waitlistEntries: many(waitlistEntries),
}));

export const attendanceRecordsRelations = relations(attendanceRecords, ({ one }) => ({
  tenant: one(tenants, { fields: [attendanceRecords.tenantId], references: [tenants.id] }),
  sessionInstance: one(sessionInstances, { fields: [attendanceRecords.sessionInstanceId], references: [sessionInstances.id] }),
  booking: one(bookings, { fields: [attendanceRecords.bookingId], references: [bookings.id] }),
}));

export const staffAvailabilityRelations = relations(staffAvailability, ({ one }) => ({
  tenant: one(tenants, { fields: [staffAvailability.tenantId], references: [tenants.id] }),
  user: one(users, { fields: [staffAvailability.userId], references: [users.id] }),
  location: one(locations, { fields: [staffAvailability.locationId], references: [locations.id] }),
}));

export const waitlistEntriesRelations = relations(waitlistEntries, ({ one }) => ({
  tenant: one(tenants, { fields: [waitlistEntries.tenantId], references: [tenants.id] }),
  sessionInstance: one(sessionInstances, { fields: [waitlistEntries.sessionInstanceId], references: [sessionInstances.id] }),
  convertedBooking: one(bookings, { fields: [waitlistEntries.convertedBookingId], references: [bookings.id] }),
}));

export const policyPacksRelations = relations(policyPacks, ({ one, many }) => ({
  tenant: one(tenants, { fields: [policyPacks.tenantId], references: [tenants.id] }),
  rules: many(policyRules),
  attachments: many(policyAttachments),
}));

export const policyRulesRelations = relations(policyRules, ({ one }) => ({
  policyPack: one(policyPacks, { fields: [policyRules.policyPackId], references: [policyPacks.id] }),
}));

export const policyAttachmentsRelations = relations(policyAttachments, ({ one }) => ({
  tenant: one(tenants, { fields: [policyAttachments.tenantId], references: [tenants.id] }),
  policyPack: one(policyPacks, { fields: [policyAttachments.policyPackId], references: [policyPacks.id] }),
}));

export const policyOutcomesRelations = relations(policyOutcomes, ({ one }) => ({
  tenant: one(tenants, { fields: [policyOutcomes.tenantId], references: [tenants.id] }),
  booking: one(bookings, { fields: [policyOutcomes.bookingId], references: [bookings.id] }),
  policyRule: one(policyRules, { fields: [policyOutcomes.policyRuleId], references: [policyRules.id] }),
  policyPack: one(policyPacks, { fields: [policyOutcomes.policyPackId], references: [policyPacks.id] }),
  charge: one(charges, { fields: [policyOutcomes.chargeId], references: [charges.id] }),
  adjustment: one(adjustments, { fields: [policyOutcomes.adjustmentId], references: [adjustments.id] }),
  refund: one(refunds, { fields: [policyOutcomes.refundId], references: [refunds.id] }),
}));

export const policyExceptionsRelations = relations(policyExceptions, ({ one }) => ({
  tenant: one(tenants, { fields: [policyExceptions.tenantId], references: [tenants.id] }),
  booking: one(bookings, { fields: [policyExceptions.bookingId], references: [bookings.id] }),
  policyOutcome: one(policyOutcomes, { fields: [policyExceptions.policyOutcomeId], references: [policyOutcomes.id] }),
  adjustment: one(adjustments, { fields: [policyExceptions.adjustmentId], references: [adjustments.id] }),
  refund: one(refunds, { fields: [policyExceptions.refundId], references: [refunds.id] }),
}));

// ============================================================================
// INSERT SCHEMAS & TYPES
// ============================================================================

export const insertTenantSchema = createInsertSchema(tenants).omit({ id: true, createdAt: true });
export const insertBusinessEntitySchema = createInsertSchema(businessEntities).omit({ id: true, createdAt: true });
export const insertLocationSchema = createInsertSchema(locations).omit({ id: true, createdAt: true });
export const insertUserSchema = createInsertSchema(users).omit({ id: true, createdAt: true });
export const insertStaffInvitationSchema = createInsertSchema(staffInvitations).omit({ id: true, createdAt: true });
export const insertRoleAssignmentSchema = createInsertSchema(roleAssignments).omit({ id: true, createdAt: true, grantedAt: true });
export const insertPermissionSchema = createInsertSchema(permissions).omit({ id: true, createdAt: true });
export const insertRolePermissionSchema = createInsertSchema(rolePermissions).omit({ id: true, createdAt: true, grantedAt: true });
export const insertCategorySchema = createInsertSchema(categories).omit({ id: true, createdAt: true });
export const insertTaxCategorySchema = createInsertSchema(taxCategories).omit({ id: true, createdAt: true });
export const insertRevenueCategorySchema = createInsertSchema(revenueCategories).omit({ id: true, createdAt: true });
export const insertOfferingSchema = createInsertSchema(offerings).omit({ id: true, createdAt: true, updatedAt: true });
export const insertOfferingVersionSchema = createInsertSchema(offeringVersions).omit({ id: true, createdAt: true });
export const insertAuditEventSchema = createInsertSchema(auditEvents).omit({ id: true, createdAt: true });
export const insertChargeSchema = createInsertSchema(charges).omit({ id: true, createdAt: true });
export const insertChargeLineItemSchema = createInsertSchema(chargeLineItems).omit({ id: true, createdAt: true });
export const insertAdjustmentSchema = createInsertSchema(adjustments).omit({ id: true, createdAt: true });
export const insertRefundSchema = createInsertSchema(refunds).omit({ id: true, createdAt: true });
export const insertBookingSchema = createInsertSchema(bookings).omit({ id: true, createdAt: true });
export const insertMembershipSchema = createInsertSchema(memberships).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCreditBalanceSchema = createInsertSchema(creditBalances).omit({ id: true, createdAt: true, updatedAt: true });
export const insertCreditRedemptionSchema = createInsertSchema(creditRedemptions).omit({ id: true, createdAt: true });
export const insertPaymentAttemptSchema = createInsertSchema(paymentAttempts).omit({ id: true, createdAt: true });

// Epic C Insert Schemas
export const insertLeadSchema = createInsertSchema(leads).omit({ id: true, createdAt: true, updatedAt: true });
export const insertLeadTaskSchema = createInsertSchema(leadTasks).omit({ id: true, createdAt: true });
export const insertConsentEntrySchema = createInsertSchema(consentEntries).omit({ id: true, createdAt: true, updatedAt: true });
export const insertNotificationEventSchema = createInsertSchema(notificationEvents).omit({ id: true, createdAt: true });
export const insertDelegationSchema = createInsertSchema(delegations).omit({ id: true, createdAt: true });

// Epic D Insert Schemas
export const insertClassScheduleSchema = createInsertSchema(classSchedules).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSessionInstanceSchema = createInsertSchema(sessionInstances).omit({ id: true, createdAt: true });
export const insertAttendanceRecordSchema = createInsertSchema(attendanceRecords).omit({ id: true, createdAt: true, updatedAt: true });
export const insertStaffAvailabilitySchema = createInsertSchema(staffAvailability).omit({ id: true, createdAt: true, updatedAt: true });
export const insertWaitlistEntrySchema = createInsertSchema(waitlistEntries).omit({ id: true, createdAt: true });
export const insertPolicyPackSchema = createInsertSchema(policyPacks).omit({ id: true, createdAt: true, updatedAt: true });
export const insertPolicyRuleSchema = createInsertSchema(policyRules).omit({ id: true, createdAt: true });
export const insertPolicyAttachmentSchema = createInsertSchema(policyAttachments).omit({ id: true, createdAt: true });
export const insertPolicyOutcomeSchema = createInsertSchema(policyOutcomes).omit({ id: true, createdAt: true });
export const insertPolicyExceptionSchema = createInsertSchema(policyExceptions).omit({ id: true, createdAt: true });

export type InsertTenant = z.infer<typeof insertTenantSchema>;
export type InsertBusinessEntity = z.infer<typeof insertBusinessEntitySchema>;
export type InsertLocation = z.infer<typeof insertLocationSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type InsertCategory = z.infer<typeof insertCategorySchema>;
export type InsertTaxCategory = z.infer<typeof insertTaxCategorySchema>;
export type InsertRevenueCategory = z.infer<typeof insertRevenueCategorySchema>;
export type InsertOffering = z.infer<typeof insertOfferingSchema>;
export type InsertOfferingVersion = z.infer<typeof insertOfferingVersionSchema>;
export type InsertAuditEvent = z.infer<typeof insertAuditEventSchema>;
export type InsertCharge = z.infer<typeof insertChargeSchema>;
export type InsertChargeLineItem = z.infer<typeof insertChargeLineItemSchema>;
export type InsertAdjustment = z.infer<typeof insertAdjustmentSchema>;
export type InsertRefund = z.infer<typeof insertRefundSchema>;
export type InsertBooking = z.infer<typeof insertBookingSchema>;
export type InsertMembership = z.infer<typeof insertMembershipSchema>;
export type InsertCreditBalance = z.infer<typeof insertCreditBalanceSchema>;
export type InsertCreditRedemption = z.infer<typeof insertCreditRedemptionSchema>;
export type InsertPaymentAttempt = z.infer<typeof insertPaymentAttemptSchema>;

// Epic C Insert Types
export type InsertLead = z.infer<typeof insertLeadSchema>;
export type InsertLeadTask = z.infer<typeof insertLeadTaskSchema>;
export type InsertConsentEntry = z.infer<typeof insertConsentEntrySchema>;
export type InsertNotificationEvent = z.infer<typeof insertNotificationEventSchema>;
export type InsertDelegation = z.infer<typeof insertDelegationSchema>;

// Epic D Insert Types
export type InsertClassSchedule = z.infer<typeof insertClassScheduleSchema>;
export type InsertSessionInstance = z.infer<typeof insertSessionInstanceSchema>;
export type InsertAttendanceRecord = z.infer<typeof insertAttendanceRecordSchema>;
export type InsertStaffAvailability = z.infer<typeof insertStaffAvailabilitySchema>;
export type InsertWaitlistEntry = z.infer<typeof insertWaitlistEntrySchema>;
export type InsertPolicyPack = z.infer<typeof insertPolicyPackSchema>;
export type InsertPolicyRule = z.infer<typeof insertPolicyRuleSchema>;
export type InsertPolicyAttachment = z.infer<typeof insertPolicyAttachmentSchema>;
export type InsertPolicyOutcome = z.infer<typeof insertPolicyOutcomeSchema>;
export type InsertPolicyException = z.infer<typeof insertPolicyExceptionSchema>;

export type Tenant = typeof tenants.$inferSelect;
export type BusinessEntity = typeof businessEntities.$inferSelect;
export type Location = typeof locations.$inferSelect;
export type User = typeof users.$inferSelect;
export type StaffInvitation = typeof staffInvitations.$inferSelect;
export type RoleAssignment = typeof roleAssignments.$inferSelect;
export type InsertStaffInvitation = z.infer<typeof insertStaffInvitationSchema>;
export type InsertRoleAssignment = z.infer<typeof insertRoleAssignmentSchema>;
export type Permission = typeof permissions.$inferSelect;
export type InsertPermission = z.infer<typeof insertPermissionSchema>;
export type RolePermission = typeof rolePermissions.$inferSelect;
export type InsertRolePermission = z.infer<typeof insertRolePermissionSchema>;
export type Category = typeof categories.$inferSelect;
export type TaxCategory = typeof taxCategories.$inferSelect;
export type RevenueCategory = typeof revenueCategories.$inferSelect;
export type Offering = typeof offerings.$inferSelect;
export type OfferingVersion = typeof offeringVersions.$inferSelect;
export type AuditEvent = typeof auditEvents.$inferSelect;
export type Charge = typeof charges.$inferSelect;
export type ChargeLineItem = typeof chargeLineItems.$inferSelect;
export type Adjustment = typeof adjustments.$inferSelect;
export type Refund = typeof refunds.$inferSelect;
export type Booking = typeof bookings.$inferSelect;
export type Membership = typeof memberships.$inferSelect;
export type CreditBalance = typeof creditBalances.$inferSelect;
export type CreditRedemption = typeof creditRedemptions.$inferSelect;
export type PaymentAttempt = typeof paymentAttempts.$inferSelect;

// Epic C Select Types
export type Lead = typeof leads.$inferSelect;
export type LeadTask = typeof leadTasks.$inferSelect;
export type ConsentEntry = typeof consentEntries.$inferSelect;
export type NotificationEvent = typeof notificationEvents.$inferSelect;
export type Delegation = typeof delegations.$inferSelect;

// Epic D Select Types
export type ClassSchedule = typeof classSchedules.$inferSelect;
export type SessionInstance = typeof sessionInstances.$inferSelect;
export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type StaffAvailability = typeof staffAvailability.$inferSelect;
export type WaitlistEntry = typeof waitlistEntries.$inferSelect;
export type PolicyPack = typeof policyPacks.$inferSelect;
export type PolicyRule = typeof policyRules.$inferSelect;
export type PolicyAttachment = typeof policyAttachments.$inferSelect;
export type PolicyOutcome = typeof policyOutcomes.$inferSelect;
export type PolicyException = typeof policyExceptions.$inferSelect;

// Validation schemas for publish gating
export const publishValidationSchema = z.object({
  categoryId: z.string().min(1, "Category is required"),
  taxCategoryId: z.string().min(1, "Tax category is required"),
  revenueCategoryId: z.string().min(1, "Revenue category is required"),
  locationIds: z.array(z.string()).min(1, "At least one location is required"),
  channelsEnabled: z.array(z.string()).min(1, "At least one channel is required"),
  price: z.string().refine(val => parseFloat(val) >= 0, "Price must be non-negative"),
});
