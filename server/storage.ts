import { eq, and, desc, gte, lte, sql } from "drizzle-orm";
import { db } from "./db";
import {
  tenants, businessEntities, locations, users, staffInvitations, roleAssignments, permissions, rolePermissions, categories, taxCategories, revenueCategories,
  offerings, offeringVersions, auditEvents, charges, chargeLineItems, adjustments, refunds, bookings,
  memberships, creditBalances, creditRedemptions, paymentAttempts,
  leads, leadTasks, consentEntries, notificationEvents, delegations,
  classSchedules, sessionInstances, attendanceRecords, staffAvailability, waitlistEntries,
  policyPacks, policyRules, policyAttachments, policyOutcomes, policyExceptions,
  type Tenant, type BusinessEntity, type Location, type User, type StaffInvitation, type RoleAssignment, type Permission, type RolePermission, type Category, type TaxCategory, type RevenueCategory,
  type Offering, type OfferingVersion, type AuditEvent, type Charge, type ChargeLineItem, type Adjustment, type Refund, type Booking,
  type Membership, type CreditBalance, type CreditRedemption, type PaymentAttempt,
  type Lead, type LeadTask, type ConsentEntry, type NotificationEvent, type Delegation,
  type ClassSchedule, type SessionInstance, type AttendanceRecord, type StaffAvailability, type WaitlistEntry,
  type PolicyPack, type PolicyRule, type PolicyAttachment, type PolicyOutcome, type PolicyException,
  type InsertTenant, type InsertBusinessEntity, type InsertLocation, type InsertUser, type InsertStaffInvitation, type InsertRoleAssignment, type InsertPermission, type InsertRolePermission, type InsertCategory, type InsertTaxCategory, type InsertRevenueCategory,
  type InsertOffering, type InsertOfferingVersion, type InsertAuditEvent, type InsertCharge, type InsertChargeLineItem, type InsertAdjustment, type InsertRefund, type InsertBooking,
  type InsertMembership, type InsertCreditBalance, type InsertCreditRedemption, type InsertPaymentAttempt,
  type InsertLead, type InsertLeadTask, type InsertConsentEntry, type InsertNotificationEvent, type InsertDelegation,
  type InsertClassSchedule, type InsertSessionInstance, type InsertAttendanceRecord, type InsertStaffAvailability, type InsertWaitlistEntry,
  type InsertPolicyPack, type InsertPolicyRule, type InsertPolicyAttachment, type InsertPolicyOutcome, type InsertPolicyException
} from "@shared/schema";

export interface IStorage {
  // Tenants
  getTenants(): Promise<Tenant[]>;
  getTenant(id: string): Promise<Tenant | undefined>;
  createTenant(data: InsertTenant): Promise<Tenant>;

  // Business Entities
  getBusinessEntities(tenantId: string): Promise<BusinessEntity[]>;
  createBusinessEntity(data: InsertBusinessEntity): Promise<BusinessEntity>;

  // Locations
  getLocations(tenantId: string): Promise<Location[]>;
  getLocation(id: string): Promise<Location | undefined>;
  createLocation(data: InsertLocation): Promise<Location>;

  // Users (UM-REQ-001: Directory search)
  getUsers(tenantId: string): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  searchUsers(tenantId: string, query: string): Promise<User[]>;
  createUser(data: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  deactivateUser(id: string, deactivatedBy: string, reason: string): Promise<User | undefined>;

  // Staff Invitations (UM-REQ-002: Invite-only onboarding)
  getStaffInvitations(tenantId: string): Promise<StaffInvitation[]>;
  getStaffInvitation(id: string): Promise<StaffInvitation | undefined>;
  getStaffInvitationByToken(token: string): Promise<StaffInvitation | undefined>;
  createStaffInvitation(data: InsertStaffInvitation): Promise<StaffInvitation>;
  updateStaffInvitation(id: string, data: Partial<InsertStaffInvitation>): Promise<StaffInvitation | undefined>;

  // Role Assignments (UM-REQ-004: Scoped role assignments)
  getRoleAssignments(tenantId: string): Promise<RoleAssignment[]>;
  getUserRoleAssignments(userId: string): Promise<RoleAssignment[]>;
  createRoleAssignment(data: InsertRoleAssignment): Promise<RoleAssignment>;
  revokeRoleAssignment(id: string, revokedBy: string): Promise<RoleAssignment | undefined>;

  // Permissions (UM-REQ-007: Role-Permission Configuration)
  getPermissions(tenantId: string): Promise<Permission[]>;
  createPermission(data: InsertPermission): Promise<Permission>;
  updatePermission(id: string, data: Partial<InsertPermission>): Promise<Permission | undefined>;
  deletePermission(id: string): Promise<boolean>;
  getRolePermissions(tenantId: string, role?: string): Promise<RolePermission[]>;
  createRolePermission(data: InsertRolePermission): Promise<RolePermission>;
  deleteRolePermission(id: string): Promise<boolean>;
  getRolesWithPermissions(tenantId: string): Promise<{ role: string; permissions: Permission[] }[]>;

  // Categories
  getCategories(tenantId: string): Promise<Category[]>;
  createCategory(data: InsertCategory): Promise<Category>;
  updateCategory(id: string, data: Partial<InsertCategory>): Promise<Category | undefined>;

  // Tax Categories
  getTaxCategories(tenantId: string): Promise<TaxCategory[]>;
  createTaxCategory(data: InsertTaxCategory): Promise<TaxCategory>;
  updateTaxCategory(id: string, data: Partial<InsertTaxCategory>): Promise<TaxCategory | undefined>;

  // Revenue Categories
  getRevenueCategories(tenantId: string): Promise<RevenueCategory[]>;
  createRevenueCategory(data: InsertRevenueCategory): Promise<RevenueCategory>;
  updateRevenueCategory(id: string, data: Partial<InsertRevenueCategory>): Promise<RevenueCategory | undefined>;

  // Offerings
  getOfferings(tenantId: string): Promise<Offering[]>;
  getOffering(id: string): Promise<Offering | undefined>;
  createOffering(data: InsertOffering): Promise<Offering>;
  updateOffering(id: string, data: Partial<InsertOffering>): Promise<Offering | undefined>;

  // Offering Versions
  getOfferingVersions(offeringId: string): Promise<OfferingVersion[]>;
  getOfferingVersion(id: string): Promise<OfferingVersion | undefined>;
  createOfferingVersion(data: InsertOfferingVersion): Promise<OfferingVersion>;
  updateOfferingVersion(id: string, data: Partial<InsertOfferingVersion>): Promise<OfferingVersion | undefined>;
  getPublishedOfferingVersions(tenantId: string): Promise<OfferingVersion[]>;

  // Audit Events
  getAuditEvents(tenantId: string, limit?: number): Promise<AuditEvent[]>;
  getAuditEventsByEntity(entityType: string, entityId: string): Promise<AuditEvent[]>;
  createAuditEvent(data: InsertAuditEvent): Promise<AuditEvent>;

  // Version Usage Counts
  getVersionUsageCount(offeringVersionId: string): Promise<{ chargesCount: number; bookingsCount: number }>;

  // Charges (UCE)
  getCharges(tenantId: string): Promise<Charge[]>;
  getCharge(id: string): Promise<Charge | undefined>;
  createCharge(data: InsertCharge): Promise<Charge>;
  updateCharge(id: string, data: Partial<InsertCharge>): Promise<Charge | undefined>;
  getChargeByIdempotencyKey(key: string): Promise<Charge | undefined>;

  // Charge Line Items
  getChargeLineItems(chargeId: string): Promise<ChargeLineItem[]>;
  createChargeLineItem(data: InsertChargeLineItem): Promise<ChargeLineItem>;

  // Adjustments
  getAdjustments(chargeId: string): Promise<Adjustment[]>;
  createAdjustment(data: InsertAdjustment): Promise<Adjustment>;

  // Refunds
  getRefunds(chargeId: string): Promise<Refund[]>;
  createRefund(data: InsertRefund): Promise<Refund>;

  // Bookings
  getBookings(tenantId: string): Promise<Booking[]>;
  createBooking(data: InsertBooking): Promise<Booking>;

  // Memberships (EB-REQ-001, EB-REQ-002)
  getMemberships(tenantId: string): Promise<Membership[]>;
  getMembership(id: string): Promise<Membership | undefined>;
  createMembership(data: InsertMembership): Promise<Membership>;
  updateMembership(id: string, data: Partial<InsertMembership>): Promise<Membership | undefined>;

  // Credit Balances (EB-REQ-003, EB-REQ-004)
  getCreditBalances(tenantId: string): Promise<CreditBalance[]>;
  getCreditBalancesByCustomer(tenantId: string, customerEmail: string): Promise<CreditBalance[]>;
  getCreditBalance(id: string): Promise<CreditBalance | undefined>;
  createCreditBalance(data: InsertCreditBalance): Promise<CreditBalance>;
  updateCreditBalance(id: string, data: Partial<InsertCreditBalance>): Promise<CreditBalance | undefined>;

  // Credit Redemptions
  getCreditRedemptions(creditBalanceId: string): Promise<CreditRedemption[]>;
  createCreditRedemption(data: InsertCreditRedemption): Promise<CreditRedemption>;

  // Payment Attempts (FRD-B-REQ-002)
  getPaymentAttempts(chargeId: string): Promise<PaymentAttempt[]>;
  createPaymentAttempt(data: InsertPaymentAttempt): Promise<PaymentAttempt>;
  updatePaymentAttempt(id: string, data: Partial<InsertPaymentAttempt>): Promise<PaymentAttempt | undefined>;

  // Closeout/Reconciliation (FRD-B-REQ-005)
  getCloseoutSummary(tenantId: string, locationId?: string, date?: string): Promise<{
    totalCharges: number;
    totalRefunds: number;
    totalAdjustments: number;
    paidAmount: number;
    unpaidAmount: number;
    payLaterCount: number;
    compCount: number;
  }>;

  // Epic C: Leads (FRD-C-REQ-006)
  getLeads(tenantId: string): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | undefined>;
  createLead(data: InsertLead): Promise<Lead>;
  updateLead(id: string, data: Partial<InsertLead>): Promise<Lead | undefined>;

  // Epic C: Lead Tasks
  getLeadTasks(leadId: string): Promise<LeadTask[]>;
  createLeadTask(data: InsertLeadTask): Promise<LeadTask>;
  updateLeadTask(id: string, data: Partial<InsertLeadTask>): Promise<LeadTask | undefined>;

  // Epic C: Consent Entries (FRD-C-REQ-005)
  getConsentEntries(tenantId: string, userId?: string): Promise<ConsentEntry[]>;
  createConsentEntry(data: InsertConsentEntry): Promise<ConsentEntry>;
  updateConsentEntry(id: string, data: Partial<InsertConsentEntry>): Promise<ConsentEntry | undefined>;

  // Epic C: Notification Events
  getNotificationEvents(tenantId: string, limit?: number): Promise<NotificationEvent[]>;
  createNotificationEvent(data: InsertNotificationEvent): Promise<NotificationEvent>;

  // Epic C: Delegations (EC-REQ-003)
  getDelegations(tenantId: string, guardianId?: string): Promise<Delegation[]>;
  createDelegation(data: InsertDelegation): Promise<Delegation>;
  updateDelegation(id: string, data: Partial<InsertDelegation>): Promise<Delegation | undefined>;

  // Epic C: Bookings with cancel support
  getBooking(id: string): Promise<Booking | undefined>;
  updateBooking(id: string, data: Partial<InsertBooking>): Promise<Booking | undefined>;
  getBookingsByCustomer(tenantId: string, customerEmail: string): Promise<Booking[]>;

  // Epic D: Class Schedules (FRD-D-REQ-001)
  getClassSchedules(tenantId: string, locationId?: string): Promise<ClassSchedule[]>;
  getClassSchedule(id: string): Promise<ClassSchedule | undefined>;
  createClassSchedule(data: InsertClassSchedule): Promise<ClassSchedule>;
  updateClassSchedule(id: string, data: Partial<InsertClassSchedule>): Promise<ClassSchedule | undefined>;

  // Epic D: Session Instances
  getSessionInstances(tenantId: string, scheduleId?: string, startDate?: Date, endDate?: Date): Promise<SessionInstance[]>;
  getSessionInstance(id: string): Promise<SessionInstance | undefined>;
  createSessionInstance(data: InsertSessionInstance): Promise<SessionInstance>;
  updateSessionInstance(id: string, data: Partial<InsertSessionInstance>): Promise<SessionInstance | undefined>;

  // Epic D: Attendance Records (ED-REQ-004)
  getAttendanceRecords(sessionInstanceId: string): Promise<AttendanceRecord[]>;
  getAttendanceRecord(id: string): Promise<AttendanceRecord | undefined>;
  createAttendanceRecord(data: InsertAttendanceRecord): Promise<AttendanceRecord>;
  updateAttendanceRecord(id: string, data: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined>;

  // Epic D: Staff Availability (ED-REQ-007)
  getStaffAvailability(tenantId: string, userId?: string): Promise<StaffAvailability[]>;
  createStaffAvailability(data: InsertStaffAvailability): Promise<StaffAvailability>;
  updateStaffAvailability(id: string, data: Partial<InsertStaffAvailability>): Promise<StaffAvailability | undefined>;
  deleteStaffAvailability(id: string): Promise<void>;

  // Epic D: Waitlist Entries (ED-REQ-005)
  getWaitlistEntries(sessionInstanceId: string): Promise<WaitlistEntry[]>;
  createWaitlistEntry(data: InsertWaitlistEntry): Promise<WaitlistEntry>;
  updateWaitlistEntry(id: string, data: Partial<InsertWaitlistEntry>): Promise<WaitlistEntry | undefined>;

  // Epic D: Policy Packs (FRD-D-REQ-003)
  getPolicyPacks(tenantId: string): Promise<PolicyPack[]>;
  getPolicyPack(id: string): Promise<PolicyPack | undefined>;
  createPolicyPack(data: InsertPolicyPack): Promise<PolicyPack>;
  updatePolicyPack(id: string, data: Partial<InsertPolicyPack>): Promise<PolicyPack | undefined>;

  // Epic D: Policy Rules
  getPolicyRules(policyPackId: string): Promise<PolicyRule[]>;
  getPolicyRulesByTenant(tenantId: string): Promise<PolicyRule[]>;
  createPolicyRule(data: InsertPolicyRule): Promise<PolicyRule>;
  updatePolicyRule(id: string, data: Partial<InsertPolicyRule>): Promise<PolicyRule | undefined>;
  deletePolicyRule(id: string): Promise<void>;

  // Epic D: Policy Attachments
  getPolicyAttachments(tenantId: string, scopeType?: string, scopeId?: string): Promise<PolicyAttachment[]>;
  createPolicyAttachment(data: InsertPolicyAttachment): Promise<PolicyAttachment>;
  updatePolicyAttachment(id: string, data: Partial<InsertPolicyAttachment>): Promise<PolicyAttachment | undefined>;
  deletePolicyAttachment(id: string): Promise<void>;

  // Epic D: Policy Outcomes (FRD-D-REQ-004)
  getPolicyOutcomes(tenantId: string, bookingId?: string): Promise<PolicyOutcome[]>;
  createPolicyOutcome(data: InsertPolicyOutcome): Promise<PolicyOutcome>;
  updatePolicyOutcome(id: string, data: Partial<InsertPolicyOutcome>): Promise<PolicyOutcome | undefined>;

  // Epic D: Policy Exceptions (FRD-D-REQ-005)
  getPolicyExceptions(tenantId: string): Promise<PolicyException[]>;
  getPolicyException(id: string): Promise<PolicyException | undefined>;
  createPolicyException(data: InsertPolicyException): Promise<PolicyException>;
  updatePolicyException(id: string, data: Partial<InsertPolicyException>): Promise<PolicyException | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Tenants
  async getTenants(): Promise<Tenant[]> {
    return db.select().from(tenants);
  }

  async getTenant(id: string): Promise<Tenant | undefined> {
    const [tenant] = await db.select().from(tenants).where(eq(tenants.id, id));
    return tenant;
  }

  async createTenant(data: InsertTenant): Promise<Tenant> {
    const [tenant] = await db.insert(tenants).values(data).returning();
    return tenant;
  }

  // Business Entities
  async getBusinessEntities(tenantId: string): Promise<BusinessEntity[]> {
    return db.select().from(businessEntities).where(eq(businessEntities.tenantId, tenantId));
  }

  async createBusinessEntity(data: InsertBusinessEntity): Promise<BusinessEntity> {
    const [entity] = await db.insert(businessEntities).values(data).returning();
    return entity;
  }

  // Locations
  async getLocations(tenantId: string): Promise<Location[]> {
    return db.select().from(locations).where(eq(locations.tenantId, tenantId));
  }

  async getLocation(id: string): Promise<Location | undefined> {
    const [location] = await db.select().from(locations).where(eq(locations.id, id));
    return location;
  }

  async createLocation(data: InsertLocation): Promise<Location> {
    const [location] = await db.insert(locations).values(data).returning();
    return location;
  }

  // Users
  async getUsers(tenantId: string): Promise<User[]> {
    return db.select().from(users).where(eq(users.tenantId, tenantId)).orderBy(desc(users.createdAt));
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  // UM-REQ-001: Directory search by email, phone, name, role, status
  async searchUsers(tenantId: string, query: string): Promise<User[]> {
    const searchTerm = `%${query.toLowerCase()}%`;
    return db.select().from(users).where(
      and(
        eq(users.tenantId, tenantId),
        sql`(LOWER(${users.email}) LIKE ${searchTerm} OR LOWER(${users.name}) LIKE ${searchTerm} OR LOWER(${users.phone}) LIKE ${searchTerm} OR LOWER(${users.role}) LIKE ${searchTerm})`
      )
    ).orderBy(desc(users.createdAt));
  }

  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user;
  }

  // UM-REQ-003: Deactivation preserves audit trail
  async deactivateUser(id: string, deactivatedBy: string, reason: string): Promise<User | undefined> {
    const [user] = await db.update(users).set({
      status: "deactivated",
      isActive: false,
      deactivatedAt: new Date(),
      deactivatedBy,
      deactivationReason: reason
    }).where(eq(users.id, id)).returning();
    return user;
  }

  // Staff Invitations (UM-REQ-002)
  async getStaffInvitations(tenantId: string): Promise<StaffInvitation[]> {
    return db.select().from(staffInvitations).where(eq(staffInvitations.tenantId, tenantId)).orderBy(desc(staffInvitations.createdAt));
  }

  async getStaffInvitation(id: string): Promise<StaffInvitation | undefined> {
    const [invitation] = await db.select().from(staffInvitations).where(eq(staffInvitations.id, id));
    return invitation;
  }

  async getStaffInvitationByToken(token: string): Promise<StaffInvitation | undefined> {
    const [invitation] = await db.select().from(staffInvitations).where(eq(staffInvitations.token, token));
    return invitation;
  }

  async createStaffInvitation(data: InsertStaffInvitation): Promise<StaffInvitation> {
    const [invitation] = await db.insert(staffInvitations).values(data).returning();
    return invitation;
  }

  async updateStaffInvitation(id: string, data: Partial<InsertStaffInvitation>): Promise<StaffInvitation | undefined> {
    const [invitation] = await db.update(staffInvitations).set(data).where(eq(staffInvitations.id, id)).returning();
    return invitation;
  }

  // Role Assignments (UM-REQ-004)
  async getRoleAssignments(tenantId: string): Promise<RoleAssignment[]> {
    return db.select().from(roleAssignments).where(
      and(eq(roleAssignments.tenantId, tenantId), eq(roleAssignments.isActive, true))
    ).orderBy(desc(roleAssignments.grantedAt));
  }

  async getUserRoleAssignments(userId: string): Promise<RoleAssignment[]> {
    return db.select().from(roleAssignments).where(eq(roleAssignments.userId, userId)).orderBy(desc(roleAssignments.grantedAt));
  }

  async createRoleAssignment(data: InsertRoleAssignment): Promise<RoleAssignment> {
    const [assignment] = await db.insert(roleAssignments).values(data).returning();
    return assignment;
  }

  async revokeRoleAssignment(id: string, revokedBy: string): Promise<RoleAssignment | undefined> {
    const [assignment] = await db.update(roleAssignments).set({
      isActive: false,
      revokedAt: new Date(),
      revokedBy
    }).where(eq(roleAssignments.id, id)).returning();
    return assignment;
  }

  // Permissions (UM-REQ-007: Role-Permission Configuration)
  async getPermissions(tenantId: string): Promise<Permission[]> {
    return db.select().from(permissions).where(eq(permissions.tenantId, tenantId));
  }

  async createPermission(data: InsertPermission): Promise<Permission> {
    const [permission] = await db.insert(permissions).values(data).returning();
    return permission;
  }

  async updatePermission(id: string, data: Partial<InsertPermission>): Promise<Permission | undefined> {
    const [permission] = await db.update(permissions).set(data).where(eq(permissions.id, id)).returning();
    return permission;
  }

  async deletePermission(id: string): Promise<boolean> {
    const result = await db.delete(permissions).where(eq(permissions.id, id));
    return true;
  }

  async getRolePermissions(tenantId: string, role?: string): Promise<RolePermission[]> {
    if (role) {
      return db.select().from(rolePermissions).where(
        and(eq(rolePermissions.tenantId, tenantId), eq(rolePermissions.role, role), eq(rolePermissions.isActive, true))
      );
    }
    return db.select().from(rolePermissions).where(
      and(eq(rolePermissions.tenantId, tenantId), eq(rolePermissions.isActive, true))
    );
  }

  async createRolePermission(data: InsertRolePermission): Promise<RolePermission> {
    const [rolePermission] = await db.insert(rolePermissions).values(data).returning();
    return rolePermission;
  }

  async deleteRolePermission(id: string): Promise<boolean> {
    await db.update(rolePermissions).set({ isActive: false }).where(eq(rolePermissions.id, id));
    return true;
  }

  async getRolesWithPermissions(tenantId: string): Promise<{ role: string; permissions: Permission[] }[]> {
    const allPermissions = await this.getPermissions(tenantId);
    const allRolePermissions = await this.getRolePermissions(tenantId);
    
    const roleGroups = new Map<string, Permission[]>();
    const roles = ["company_admin", "location_manager", "finance_admin", "front_desk", "instructor", "auditor", "security_admin", "member"];
    
    for (const role of roles) {
      roleGroups.set(role, []);
    }
    
    for (const rp of allRolePermissions) {
      const perm = allPermissions.find(p => p.id === rp.permissionId);
      if (perm) {
        const existing = roleGroups.get(rp.role) || [];
        existing.push(perm);
        roleGroups.set(rp.role, existing);
      }
    }
    
    return Array.from(roleGroups.entries()).map(([role, permissions]) => ({ role, permissions }));
  }

  // Categories
  async getCategories(tenantId: string): Promise<Category[]> {
    return db.select().from(categories).where(eq(categories.tenantId, tenantId));
  }

  async createCategory(data: InsertCategory): Promise<Category> {
    const [category] = await db.insert(categories).values(data).returning();
    return category;
  }

  async updateCategory(id: string, data: Partial<InsertCategory>): Promise<Category | undefined> {
    const [category] = await db.update(categories).set(data).where(eq(categories.id, id)).returning();
    return category;
  }

  // Tax Categories
  async getTaxCategories(tenantId: string): Promise<TaxCategory[]> {
    return db.select().from(taxCategories).where(eq(taxCategories.tenantId, tenantId));
  }

  async createTaxCategory(data: InsertTaxCategory): Promise<TaxCategory> {
    const [taxCategory] = await db.insert(taxCategories).values(data).returning();
    return taxCategory;
  }

  async updateTaxCategory(id: string, data: Partial<InsertTaxCategory>): Promise<TaxCategory | undefined> {
    const [taxCategory] = await db.update(taxCategories).set(data).where(eq(taxCategories.id, id)).returning();
    return taxCategory;
  }

  // Revenue Categories
  async getRevenueCategories(tenantId: string): Promise<RevenueCategory[]> {
    return db.select().from(revenueCategories).where(eq(revenueCategories.tenantId, tenantId));
  }

  async createRevenueCategory(data: InsertRevenueCategory): Promise<RevenueCategory> {
    const [revenueCategory] = await db.insert(revenueCategories).values(data).returning();
    return revenueCategory;
  }

  async updateRevenueCategory(id: string, data: Partial<InsertRevenueCategory>): Promise<RevenueCategory | undefined> {
    const [revenueCategory] = await db.update(revenueCategories).set(data).where(eq(revenueCategories.id, id)).returning();
    return revenueCategory;
  }

  // Offerings
  async getOfferings(tenantId: string): Promise<Offering[]> {
    return db.select().from(offerings).where(eq(offerings.tenantId, tenantId)).orderBy(desc(offerings.updatedAt));
  }

  async getOffering(id: string): Promise<Offering | undefined> {
    const [offering] = await db.select().from(offerings).where(eq(offerings.id, id));
    return offering;
  }

  async createOffering(data: InsertOffering): Promise<Offering> {
    const [offering] = await db.insert(offerings).values(data).returning();
    return offering;
  }

  async updateOffering(id: string, data: Partial<InsertOffering>): Promise<Offering | undefined> {
    const [offering] = await db.update(offerings).set({ ...data, updatedAt: new Date() }).where(eq(offerings.id, id)).returning();
    return offering;
  }

  // Offering Versions
  async getOfferingVersions(offeringId: string): Promise<OfferingVersion[]> {
    return db.select().from(offeringVersions).where(eq(offeringVersions.offeringId, offeringId)).orderBy(desc(offeringVersions.versionNumber));
  }

  async getOfferingVersion(id: string): Promise<OfferingVersion | undefined> {
    const [version] = await db.select().from(offeringVersions).where(eq(offeringVersions.id, id));
    return version;
  }

  async createOfferingVersion(data: InsertOfferingVersion): Promise<OfferingVersion> {
    const [version] = await db.insert(offeringVersions).values(data).returning();
    return version;
  }

  async updateOfferingVersion(id: string, data: Partial<InsertOfferingVersion>): Promise<OfferingVersion | undefined> {
    const [version] = await db.update(offeringVersions).set(data).where(eq(offeringVersions.id, id)).returning();
    return version;
  }

  async getPublishedOfferingVersions(tenantId: string): Promise<OfferingVersion[]> {
    const result = await db
      .select({ version: offeringVersions })
      .from(offeringVersions)
      .innerJoin(offerings, eq(offeringVersions.offeringId, offerings.id))
      .where(and(eq(offerings.tenantId, tenantId), eq(offerings.status, "published")));
    return result.map(r => r.version);
  }

  // Audit Events
  async getAuditEvents(tenantId: string, limit = 100): Promise<AuditEvent[]> {
    return db.select().from(auditEvents).where(eq(auditEvents.tenantId, tenantId)).orderBy(desc(auditEvents.createdAt)).limit(limit);
  }

  async createAuditEvent(data: InsertAuditEvent): Promise<AuditEvent> {
    const [event] = await db.insert(auditEvents).values(data).returning();
    return event;
  }

  async getAuditEventsByEntity(entityType: string, entityId: string): Promise<AuditEvent[]> {
    // All offering-related events (created, updated, published, draft_created, duplicated, retired)
    // now use entityType="offering" and entityId=offering.id for consistent lookup
    return db.select().from(auditEvents)
      .where(and(eq(auditEvents.entityType, entityType), eq(auditEvents.entityId, entityId)))
      .orderBy(desc(auditEvents.createdAt));
  }

  async getVersionUsageCount(offeringVersionId: string): Promise<{ chargesCount: number; bookingsCount: number }> {
    const chargeItems = await db.select().from(chargeLineItems).where(eq(chargeLineItems.offeringVersionId, offeringVersionId));
    const bookingItems = await db.select().from(bookings).where(eq(bookings.offeringVersionId, offeringVersionId));
    return { chargesCount: chargeItems.length, bookingsCount: bookingItems.length };
  }

  // Charges
  async getCharges(tenantId: string): Promise<Charge[]> {
    return db.select().from(charges).where(eq(charges.tenantId, tenantId)).orderBy(desc(charges.createdAt));
  }

  async getCharge(id: string): Promise<Charge | undefined> {
    const [charge] = await db.select().from(charges).where(eq(charges.id, id));
    return charge;
  }

  async createCharge(data: InsertCharge): Promise<Charge> {
    const [charge] = await db.insert(charges).values(data).returning();
    return charge;
  }

  async updateCharge(id: string, data: Partial<InsertCharge>): Promise<Charge | undefined> {
    const [charge] = await db.update(charges).set(data).where(eq(charges.id, id)).returning();
    return charge;
  }

  async getChargeByIdempotencyKey(key: string): Promise<Charge | undefined> {
    const [charge] = await db.select().from(charges).where(eq(charges.idempotencyKey, key));
    return charge;
  }

  // Charge Line Items
  async getChargeLineItems(chargeId: string): Promise<ChargeLineItem[]> {
    return db.select().from(chargeLineItems).where(eq(chargeLineItems.chargeId, chargeId));
  }

  async createChargeLineItem(data: InsertChargeLineItem): Promise<ChargeLineItem> {
    const [item] = await db.insert(chargeLineItems).values(data).returning();
    return item;
  }

  // Adjustments
  async getAdjustments(chargeId: string): Promise<Adjustment[]> {
    return db.select().from(adjustments).where(eq(adjustments.chargeId, chargeId));
  }

  async createAdjustment(data: InsertAdjustment): Promise<Adjustment> {
    const [adjustment] = await db.insert(adjustments).values(data).returning();
    return adjustment;
  }

  // Refunds
  async getRefunds(chargeId: string): Promise<Refund[]> {
    return db.select().from(refunds).where(eq(refunds.chargeId, chargeId));
  }

  async createRefund(data: InsertRefund): Promise<Refund> {
    const [refund] = await db.insert(refunds).values(data).returning();
    return refund;
  }

  // Bookings
  async getBookings(tenantId: string): Promise<Booking[]> {
    return db.select().from(bookings).where(eq(bookings.tenantId, tenantId)).orderBy(desc(bookings.scheduledAt));
  }

  async createBooking(data: InsertBooking): Promise<Booking> {
    const [booking] = await db.insert(bookings).values(data).returning();
    return booking;
  }

  // Memberships (EB-REQ-001, EB-REQ-002)
  async getMemberships(tenantId: string): Promise<Membership[]> {
    return db.select().from(memberships).where(eq(memberships.tenantId, tenantId)).orderBy(desc(memberships.createdAt));
  }

  async getMembership(id: string): Promise<Membership | undefined> {
    const [membership] = await db.select().from(memberships).where(eq(memberships.id, id));
    return membership;
  }

  async createMembership(data: InsertMembership): Promise<Membership> {
    const [membership] = await db.insert(memberships).values(data).returning();
    return membership;
  }

  async updateMembership(id: string, data: Partial<InsertMembership>): Promise<Membership | undefined> {
    const [membership] = await db.update(memberships).set({ ...data, updatedAt: new Date() }).where(eq(memberships.id, id)).returning();
    return membership;
  }

  // Credit Balances (EB-REQ-003, EB-REQ-004)
  async getCreditBalances(tenantId: string): Promise<CreditBalance[]> {
    return db.select().from(creditBalances).where(eq(creditBalances.tenantId, tenantId)).orderBy(desc(creditBalances.createdAt));
  }

  async getCreditBalancesByCustomer(tenantId: string, customerEmail: string): Promise<CreditBalance[]> {
    return db.select().from(creditBalances)
      .where(and(eq(creditBalances.tenantId, tenantId), eq(creditBalances.customerEmail, customerEmail), eq(creditBalances.isActive, true)))
      .orderBy(desc(creditBalances.createdAt));
  }

  async getCreditBalance(id: string): Promise<CreditBalance | undefined> {
    const [balance] = await db.select().from(creditBalances).where(eq(creditBalances.id, id));
    return balance;
  }

  async createCreditBalance(data: InsertCreditBalance): Promise<CreditBalance> {
    const [balance] = await db.insert(creditBalances).values(data).returning();
    return balance;
  }

  async updateCreditBalance(id: string, data: Partial<InsertCreditBalance>): Promise<CreditBalance | undefined> {
    const [balance] = await db.update(creditBalances).set({ ...data, updatedAt: new Date() }).where(eq(creditBalances.id, id)).returning();
    return balance;
  }

  // Credit Redemptions
  async getCreditRedemptions(creditBalanceId: string): Promise<CreditRedemption[]> {
    return db.select().from(creditRedemptions).where(eq(creditRedemptions.creditBalanceId, creditBalanceId)).orderBy(desc(creditRedemptions.createdAt));
  }

  async createCreditRedemption(data: InsertCreditRedemption): Promise<CreditRedemption> {
    const [redemption] = await db.insert(creditRedemptions).values(data).returning();
    return redemption;
  }

  // Payment Attempts (FRD-B-REQ-002)
  async getPaymentAttempts(chargeId: string): Promise<PaymentAttempt[]> {
    return db.select().from(paymentAttempts).where(eq(paymentAttempts.chargeId, chargeId)).orderBy(desc(paymentAttempts.createdAt));
  }

  async createPaymentAttempt(data: InsertPaymentAttempt): Promise<PaymentAttempt> {
    const [attempt] = await db.insert(paymentAttempts).values(data).returning();
    return attempt;
  }

  async updatePaymentAttempt(id: string, data: Partial<InsertPaymentAttempt>): Promise<PaymentAttempt | undefined> {
    const [attempt] = await db.update(paymentAttempts).set(data).where(eq(paymentAttempts.id, id)).returning();
    return attempt;
  }

  // Closeout/Reconciliation (FRD-B-REQ-005)
  async getCloseoutSummary(tenantId: string, locationId?: string, date?: string): Promise<{
    totalCharges: number;
    totalRefunds: number;
    totalAdjustments: number;
    paidAmount: number;
    unpaidAmount: number;
    payLaterCount: number;
    compCount: number;
  }> {
    let chargesQuery = db.select().from(charges).where(eq(charges.tenantId, tenantId));
    
    if (locationId) {
      chargesQuery = db.select().from(charges).where(and(eq(charges.tenantId, tenantId), eq(charges.locationId, locationId)));
    }
    
    const allCharges = await chargesQuery;
    const filteredCharges = date 
      ? allCharges.filter(c => c.committedAt && c.committedAt.toISOString().split('T')[0] === date)
      : allCharges;
    
    const committedCharges = filteredCharges.filter(c => c.status !== 'quoted');
    
    let totalRefunds = 0;
    let totalAdjustments = 0;
    
    for (const charge of committedCharges) {
      const chargeRefunds = await this.getRefunds(charge.id);
      const chargeAdjustments = await this.getAdjustments(charge.id);
      totalRefunds += chargeRefunds.reduce((sum, r) => sum + parseFloat(r.amount), 0);
      totalAdjustments += chargeAdjustments.reduce((sum, a) => sum + parseFloat(a.amount), 0);
    }
    
    return {
      totalCharges: committedCharges.reduce((sum, c) => sum + parseFloat(c.total), 0),
      totalRefunds,
      totalAdjustments,
      paidAmount: committedCharges.reduce((sum, c) => sum + parseFloat(c.paidAmount), 0),
      unpaidAmount: committedCharges.filter(c => c.status === 'unpaid' || c.isPayLater).reduce((sum, c) => sum + parseFloat(c.total) - parseFloat(c.paidAmount), 0),
      payLaterCount: committedCharges.filter(c => c.isPayLater).length,
      compCount: committedCharges.filter(c => c.isComp).length,
    };
  }

  // Epic C: Leads (FRD-C-REQ-006)
  async getLeads(tenantId: string): Promise<Lead[]> {
    return db.select().from(leads).where(eq(leads.tenantId, tenantId)).orderBy(desc(leads.createdAt));
  }

  async getLead(id: string): Promise<Lead | undefined> {
    const [lead] = await db.select().from(leads).where(eq(leads.id, id));
    return lead;
  }

  async createLead(data: InsertLead): Promise<Lead> {
    const [lead] = await db.insert(leads).values(data).returning();
    return lead;
  }

  async updateLead(id: string, data: Partial<InsertLead>): Promise<Lead | undefined> {
    const [lead] = await db.update(leads).set({ ...data, updatedAt: new Date() }).where(eq(leads.id, id)).returning();
    return lead;
  }

  // Epic C: Lead Tasks
  async getLeadTasks(leadId: string): Promise<LeadTask[]> {
    return db.select().from(leadTasks).where(eq(leadTasks.leadId, leadId)).orderBy(desc(leadTasks.createdAt));
  }

  async createLeadTask(data: InsertLeadTask): Promise<LeadTask> {
    const [task] = await db.insert(leadTasks).values(data).returning();
    return task;
  }

  async updateLeadTask(id: string, data: Partial<InsertLeadTask>): Promise<LeadTask | undefined> {
    const [task] = await db.update(leadTasks).set(data).where(eq(leadTasks.id, id)).returning();
    return task;
  }

  // Epic C: Consent Entries (FRD-C-REQ-005)
  async getConsentEntries(tenantId: string, userId?: string): Promise<ConsentEntry[]> {
    if (userId) {
      return db.select().from(consentEntries).where(and(eq(consentEntries.tenantId, tenantId), eq(consentEntries.userId, userId)));
    }
    return db.select().from(consentEntries).where(eq(consentEntries.tenantId, tenantId));
  }

  async createConsentEntry(data: InsertConsentEntry): Promise<ConsentEntry> {
    const [entry] = await db.insert(consentEntries).values(data).returning();
    return entry;
  }

  async updateConsentEntry(id: string, data: Partial<InsertConsentEntry>): Promise<ConsentEntry | undefined> {
    const [entry] = await db.update(consentEntries).set({ ...data, updatedAt: new Date() }).where(eq(consentEntries.id, id)).returning();
    return entry;
  }

  // Epic C: Notification Events
  async getNotificationEvents(tenantId: string, limit?: number): Promise<NotificationEvent[]> {
    const query = db.select().from(notificationEvents).where(eq(notificationEvents.tenantId, tenantId)).orderBy(desc(notificationEvents.createdAt));
    if (limit) {
      return query.limit(limit);
    }
    return query;
  }

  async createNotificationEvent(data: InsertNotificationEvent): Promise<NotificationEvent> {
    const [event] = await db.insert(notificationEvents).values(data).returning();
    return event;
  }

  // Epic C: Delegations (EC-REQ-003)
  async getDelegations(tenantId: string, guardianId?: string): Promise<Delegation[]> {
    if (guardianId) {
      return db.select().from(delegations).where(and(eq(delegations.tenantId, tenantId), eq(delegations.guardianId, guardianId)));
    }
    return db.select().from(delegations).where(eq(delegations.tenantId, tenantId));
  }

  async createDelegation(data: InsertDelegation): Promise<Delegation> {
    const [delegation] = await db.insert(delegations).values(data).returning();
    return delegation;
  }

  async updateDelegation(id: string, data: Partial<InsertDelegation>): Promise<Delegation | undefined> {
    const [delegation] = await db.update(delegations).set(data).where(eq(delegations.id, id)).returning();
    return delegation;
  }

  // Epic C: Bookings with cancel support
  async getBooking(id: string): Promise<Booking | undefined> {
    const [booking] = await db.select().from(bookings).where(eq(bookings.id, id));
    return booking;
  }

  async updateBooking(id: string, data: Partial<InsertBooking>): Promise<Booking | undefined> {
    const [booking] = await db.update(bookings).set(data).where(eq(bookings.id, id)).returning();
    return booking;
  }

  async getBookingsByCustomer(tenantId: string, customerEmail: string): Promise<Booking[]> {
    return db.select().from(bookings).where(and(eq(bookings.tenantId, tenantId), eq(bookings.customerEmail, customerEmail))).orderBy(desc(bookings.scheduledAt));
  }

  // Epic D: Class Schedules (FRD-D-REQ-001)
  async getClassSchedules(tenantId: string, locationId?: string): Promise<ClassSchedule[]> {
    if (locationId) {
      return db.select().from(classSchedules).where(and(eq(classSchedules.tenantId, tenantId), eq(classSchedules.locationId, locationId)));
    }
    return db.select().from(classSchedules).where(eq(classSchedules.tenantId, tenantId));
  }

  async getClassSchedule(id: string): Promise<ClassSchedule | undefined> {
    const [schedule] = await db.select().from(classSchedules).where(eq(classSchedules.id, id));
    return schedule;
  }

  async createClassSchedule(data: InsertClassSchedule): Promise<ClassSchedule> {
    const [schedule] = await db.insert(classSchedules).values(data).returning();
    return schedule;
  }

  async updateClassSchedule(id: string, data: Partial<InsertClassSchedule>): Promise<ClassSchedule | undefined> {
    const [schedule] = await db.update(classSchedules).set({ ...data, updatedAt: new Date() }).where(eq(classSchedules.id, id)).returning();
    return schedule;
  }

  // Epic D: Session Instances
  async getSessionInstances(tenantId: string, scheduleId?: string, startDate?: Date, endDate?: Date): Promise<SessionInstance[]> {
    let conditions = [eq(sessionInstances.tenantId, tenantId)];
    if (scheduleId) conditions.push(eq(sessionInstances.scheduleId, scheduleId));
    if (startDate) conditions.push(gte(sessionInstances.scheduledAt, startDate));
    if (endDate) conditions.push(lte(sessionInstances.scheduledAt, endDate));
    return db.select().from(sessionInstances).where(and(...conditions)).orderBy(sessionInstances.scheduledAt);
  }

  async getSessionInstance(id: string): Promise<SessionInstance | undefined> {
    const [instance] = await db.select().from(sessionInstances).where(eq(sessionInstances.id, id));
    return instance;
  }

  async createSessionInstance(data: InsertSessionInstance): Promise<SessionInstance> {
    const [instance] = await db.insert(sessionInstances).values(data).returning();
    return instance;
  }

  async updateSessionInstance(id: string, data: Partial<InsertSessionInstance>): Promise<SessionInstance | undefined> {
    const [instance] = await db.update(sessionInstances).set(data).where(eq(sessionInstances.id, id)).returning();
    return instance;
  }

  // Epic D: Attendance Records (ED-REQ-004)
  async getAttendanceRecords(sessionInstanceId: string): Promise<AttendanceRecord[]> {
    return db.select().from(attendanceRecords).where(eq(attendanceRecords.sessionInstanceId, sessionInstanceId));
  }

  async getAttendanceRecord(id: string): Promise<AttendanceRecord | undefined> {
    const [record] = await db.select().from(attendanceRecords).where(eq(attendanceRecords.id, id));
    return record;
  }

  async createAttendanceRecord(data: InsertAttendanceRecord): Promise<AttendanceRecord> {
    const [record] = await db.insert(attendanceRecords).values(data).returning();
    return record;
  }

  async updateAttendanceRecord(id: string, data: Partial<InsertAttendanceRecord>): Promise<AttendanceRecord | undefined> {
    const [record] = await db.update(attendanceRecords).set({ ...data, updatedAt: new Date() }).where(eq(attendanceRecords.id, id)).returning();
    return record;
  }

  // Epic D: Staff Availability (ED-REQ-007)
  async getStaffAvailability(tenantId: string, userId?: string): Promise<StaffAvailability[]> {
    if (userId) {
      return db.select().from(staffAvailability).where(and(eq(staffAvailability.tenantId, tenantId), eq(staffAvailability.userId, userId)));
    }
    return db.select().from(staffAvailability).where(eq(staffAvailability.tenantId, tenantId));
  }

  async createStaffAvailability(data: InsertStaffAvailability): Promise<StaffAvailability> {
    const [availability] = await db.insert(staffAvailability).values(data).returning();
    return availability;
  }

  async updateStaffAvailability(id: string, data: Partial<InsertStaffAvailability>): Promise<StaffAvailability | undefined> {
    const [availability] = await db.update(staffAvailability).set({ ...data, updatedAt: new Date() }).where(eq(staffAvailability.id, id)).returning();
    return availability;
  }

  async deleteStaffAvailability(id: string): Promise<void> {
    await db.delete(staffAvailability).where(eq(staffAvailability.id, id));
  }

  // Epic D: Waitlist Entries (ED-REQ-005)
  async getWaitlistEntries(sessionInstanceId: string): Promise<WaitlistEntry[]> {
    return db.select().from(waitlistEntries).where(eq(waitlistEntries.sessionInstanceId, sessionInstanceId)).orderBy(waitlistEntries.position);
  }

  async createWaitlistEntry(data: InsertWaitlistEntry): Promise<WaitlistEntry> {
    const [entry] = await db.insert(waitlistEntries).values(data).returning();
    return entry;
  }

  async updateWaitlistEntry(id: string, data: Partial<InsertWaitlistEntry>): Promise<WaitlistEntry | undefined> {
    const [entry] = await db.update(waitlistEntries).set(data).where(eq(waitlistEntries.id, id)).returning();
    return entry;
  }

  // Epic D: Policy Packs (FRD-D-REQ-003)
  async getPolicyPacks(tenantId: string): Promise<PolicyPack[]> {
    return db.select().from(policyPacks).where(eq(policyPacks.tenantId, tenantId));
  }

  async getPolicyPack(id: string): Promise<PolicyPack | undefined> {
    const [pack] = await db.select().from(policyPacks).where(eq(policyPacks.id, id));
    return pack;
  }

  async createPolicyPack(data: InsertPolicyPack): Promise<PolicyPack> {
    const [pack] = await db.insert(policyPacks).values(data).returning();
    return pack;
  }

  async updatePolicyPack(id: string, data: Partial<InsertPolicyPack>): Promise<PolicyPack | undefined> {
    const [pack] = await db.update(policyPacks).set({ ...data, updatedAt: new Date() }).where(eq(policyPacks.id, id)).returning();
    return pack;
  }

  // Epic D: Policy Rules
  async getPolicyRules(policyPackId: string): Promise<PolicyRule[]> {
    return db.select().from(policyRules).where(eq(policyRules.policyPackId, policyPackId)).orderBy(policyRules.priority);
  }

  async getPolicyRulesByTenant(tenantId: string): Promise<PolicyRule[]> {
    return db.select({ 
      id: policyRules.id,
      policyPackId: policyRules.policyPackId,
      ruleType: policyRules.ruleType,
      name: policyRules.name,
      description: policyRules.description,
      conditionHoursBeforeStart: policyRules.conditionHoursBeforeStart,
      outcomeType: policyRules.outcomeType,
      outcomeAmount: policyRules.outcomeAmount,
      outcomePercentage: policyRules.outcomePercentage,
      outcomeCredits: policyRules.outcomeCredits,
      messageTemplate: policyRules.messageTemplate,
      priority: policyRules.priority,
      isActive: policyRules.isActive,
      createdAt: policyRules.createdAt,
    }).from(policyRules).innerJoin(policyPacks, eq(policyRules.policyPackId, policyPacks.id)).where(eq(policyPacks.tenantId, tenantId)).orderBy(policyRules.priority);
  }

  async createPolicyRule(data: InsertPolicyRule): Promise<PolicyRule> {
    const [rule] = await db.insert(policyRules).values(data).returning();
    return rule;
  }

  async updatePolicyRule(id: string, data: Partial<InsertPolicyRule>): Promise<PolicyRule | undefined> {
    const [rule] = await db.update(policyRules).set(data).where(eq(policyRules.id, id)).returning();
    return rule;
  }

  async deletePolicyRule(id: string): Promise<void> {
    await db.delete(policyRules).where(eq(policyRules.id, id));
  }

  // Epic D: Policy Attachments
  async getPolicyAttachments(tenantId: string, scopeType?: string, scopeId?: string): Promise<PolicyAttachment[]> {
    let conditions = [eq(policyAttachments.tenantId, tenantId)];
    if (scopeType) conditions.push(eq(policyAttachments.scopeType, scopeType));
    if (scopeId) conditions.push(eq(policyAttachments.scopeId, scopeId));
    return db.select().from(policyAttachments).where(and(...conditions)).orderBy(desc(policyAttachments.priority));
  }

  async createPolicyAttachment(data: InsertPolicyAttachment): Promise<PolicyAttachment> {
    const [attachment] = await db.insert(policyAttachments).values(data).returning();
    return attachment;
  }

  async updatePolicyAttachment(id: string, data: Partial<InsertPolicyAttachment>): Promise<PolicyAttachment | undefined> {
    const [attachment] = await db.update(policyAttachments).set(data).where(eq(policyAttachments.id, id)).returning();
    return attachment;
  }

  async deletePolicyAttachment(id: string): Promise<void> {
    await db.delete(policyAttachments).where(eq(policyAttachments.id, id));
  }

  // Epic D: Policy Outcomes (FRD-D-REQ-004)
  async getPolicyOutcomes(tenantId: string, bookingId?: string): Promise<PolicyOutcome[]> {
    if (bookingId) {
      return db.select().from(policyOutcomes).where(and(eq(policyOutcomes.tenantId, tenantId), eq(policyOutcomes.bookingId, bookingId)));
    }
    return db.select().from(policyOutcomes).where(eq(policyOutcomes.tenantId, tenantId)).orderBy(desc(policyOutcomes.appliedAt));
  }

  async createPolicyOutcome(data: InsertPolicyOutcome): Promise<PolicyOutcome> {
    const [outcome] = await db.insert(policyOutcomes).values(data).returning();
    return outcome;
  }

  async updatePolicyOutcome(id: string, data: Partial<InsertPolicyOutcome>): Promise<PolicyOutcome | undefined> {
    const [outcome] = await db.update(policyOutcomes).set(data).where(eq(policyOutcomes.id, id)).returning();
    return outcome;
  }

  // Epic D: Policy Exceptions (FRD-D-REQ-005)
  async getPolicyExceptions(tenantId: string): Promise<PolicyException[]> {
    return db.select().from(policyExceptions).where(eq(policyExceptions.tenantId, tenantId)).orderBy(desc(policyExceptions.requestedAt));
  }

  async getPolicyException(id: string): Promise<PolicyException | undefined> {
    const [exception] = await db.select().from(policyExceptions).where(eq(policyExceptions.id, id));
    return exception;
  }

  async createPolicyException(data: InsertPolicyException): Promise<PolicyException> {
    const [exception] = await db.insert(policyExceptions).values(data).returning();
    return exception;
  }

  async updatePolicyException(id: string, data: Partial<InsertPolicyException>): Promise<PolicyException | undefined> {
    const [exception] = await db.update(policyExceptions).set(data).where(eq(policyExceptions.id, id)).returning();
    return exception;
  }
}

export const storage = new DatabaseStorage();
