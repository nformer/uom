import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { z } from "zod";
import { 
  publishValidationSchema, 
  type OfferingVersion,
  membershipStatusEnum,
  insertMembershipSchema,
  insertCreditBalanceSchema,
  insertCreditRedemptionSchema,
  insertLeadSchema,
  insertLeadTaskSchema,
  insertConsentEntrySchema,
  insertBookingSchema,
  leadStageEnum,
  insertClassScheduleSchema,
  insertSessionInstanceSchema,
  insertAttendanceRecordSchema,
  insertStaffAvailabilitySchema,
  insertWaitlistEntrySchema,
  insertPolicyPackSchema,
  insertPolicyRuleSchema,
  insertPolicyAttachmentSchema,
  insertPolicyExceptionSchema,
  sessionInstanceStatusEnum,
  attendanceStatusEnum,
  availabilityTypeEnum,
  waitlistStatusEnum,
  policyRuleTypeEnum,
  policyOutcomeTypeEnum,
  policyScopeTypeEnum,
  exceptionStatusEnum,
} from "@shared/schema";

// Validation schemas derived from createInsertSchema (Epic B routes)
// Membership create: extend insertMembershipSchema, require customerName & offeringVersionId
const membershipCreateSchema = insertMembershipSchema
  .pick({ customerName: true, customerEmail: true, customerId: true, offeringVersionId: true, chargeId: true })
  .extend({
    customerName: z.string().min(1, "Customer name is required"),
    offeringVersionId: z.string().min(1, "Offering version ID is required"),
  });

// Membership status update schema using shared enum
const membershipUpdateSchema = z.object({
  status: z.enum(membershipStatusEnum, { errorMap: () => ({ message: "Status must be one of: active, past_due, frozen, cancelled" }) }),
  reason: z.string().optional(),
  actorId: z.string().optional(),
}).refine((data) => {
  if (["frozen", "cancelled", "past_due"].includes(data.status) && !data.reason) {
    return false;
  }
  return true;
}, { message: "Reason is required for frozen, cancelled, or past_due status" });

// Credit balance create: derived from insertCreditBalanceSchema
const creditBalanceCreateSchema = insertCreditBalanceSchema
  .pick({ customerName: true, customerEmail: true, customerId: true, offeringVersionId: true, chargeId: true, initialCredits: true, expiresAt: true })
  .extend({
    customerName: z.string().min(1, "Customer name is required"),
    offeringVersionId: z.string().min(1, "Offering version ID is required"),
    initialCredits: z.number().int().min(0, "Initial credits must be a non-negative integer"),
  });

// Credit redemption: derived from insertCreditRedemptionSchema
// chargeLineItemId and redeemedOfferingVersionId are required for proper linkage (EB-REQ-004)
const creditRedemptionSchema = insertCreditRedemptionSchema
  .pick({ creditsUsed: true, chargeId: true, chargeLineItemId: true, redeemedOfferingVersionId: true })
  .extend({
    creditsUsed: z.number().int().positive("Credits used must be a positive integer"),
    chargeId: z.string().min(1, "Charge ID is required"),
    chargeLineItemId: z.string().min(1, "Charge line item ID is required for credit redemption"),
    redeemedOfferingVersionId: z.string().min(1, "Redeemed offering version ID is required for credit redemption"),
  });

// Epic C: Lead validation schemas (FRD-C-REQ-006)
const leadCreateSchema = insertLeadSchema
  .pick({ name: true, email: true, phone: true, interestType: true, source: true, notes: true, assignedTo: true })
  .extend({
    name: z.string().min(1, "Lead name is required"),
    locationId: z.string().min(1, "Location ID is required"),
  });

const leadUpdateSchema = z.object({
  stage: z.enum(leadStageEnum).optional(),
  name: z.string().optional(),
  email: z.string().optional(),
  phone: z.string().optional(),
  interestType: z.string().optional(),
  notes: z.string().optional(),
  assignedTo: z.string().optional(),
});

const leadTaskCreateSchema = insertLeadTaskSchema
  .pick({ type: true, description: true, dueDate: true, createdBy: true })
  .extend({
    type: z.string().min(1, "Task type is required"),
  });

const consentCreateSchema = insertConsentEntrySchema
  .pick({ channel: true, optedIn: true, source: true, userId: true, leadId: true })
  .extend({
    channel: z.enum(["email", "sms"]),
  });

const bookingCancelSchema = z.object({
  cancelOutcome: z.enum(["none", "fee", "credit", "refund"]).optional(),
  cancelOutcomeReason: z.string().optional(),
  policySourceId: z.string().optional(),
  policySourceLabel: z.string().optional(),
});

// Epic D: Class Schedule validation schema (FRD-D-REQ-001)
const classScheduleCreateSchema = z.object({
  offeringVersionId: z.string().min(1, "Offering version is required"),
  locationId: z.string().min(1, "Location is required"),
  instructorId: z.string().optional(),
  name: z.string().min(1, "Schedule name is required"),
  description: z.string().optional(),
  recurrenceType: z.string().default("weekly"),
  daysOfWeek: z.array(z.number().int()).optional(),
  startTime: z.string().min(1, "Start time is required"),
  durationMinutes: z.number().int().min(1).default(60),
  capacity: z.number().int().min(1).default(20),
  roomResource: z.string().optional(),
  startDate: z.string().min(1, "Start date is required"),
  endDate: z.string().optional(),
  isActive: z.boolean().default(true),
});

// Epic D: Session Instance validation schema
const sessionInstanceCreateSchema = z.object({
  scheduleId: z.string().min(1, "Schedule ID is required"),
  locationId: z.string().min(1, "Location ID is required"),
  offeringVersionId: z.string().min(1, "Offering version ID is required"),
  scheduledAt: z.string().min(1, "Scheduled time is required"),
  endAt: z.string().min(1, "End time is required"),
  capacity: z.number().int().min(1),
  status: z.enum(sessionInstanceStatusEnum).default("scheduled"),
  instructorId: z.string().optional(),
  notes: z.string().optional(),
});

// Epic D: Attendance Record validation schema (ED-REQ-004)
const attendanceRecordCreateSchema = z.object({
  sessionInstanceId: z.string().min(1, "Session instance ID is required"),
  bookingId: z.string().min(1, "Booking ID is required"),
  customerName: z.string().min(1, "Customer name is required"),
  customerId: z.string().optional(),
  customerEmail: z.string().email().optional(),
  status: z.enum(attendanceStatusEnum).default("booked"),
});

// Epic D: Staff Availability validation schema (ED-REQ-007)
const staffAvailabilityCreateSchema = z.object({
  userId: z.string().min(1, "User ID is required"),
  locationId: z.string().optional(),
  availabilityType: z.enum(availabilityTypeEnum),
  dayOfWeek: z.number().int().min(0).max(6).optional(),
  startTime: z.string().optional(),
  endTime: z.string().optional(),
  specificDate: z.string().optional(),
  notes: z.string().optional(),
});

// Epic D: Waitlist Entry validation schema (ED-REQ-005)
const waitlistEntryCreateSchema = z.object({
  sessionInstanceId: z.string().min(1, "Session instance ID is required"),
  customerId: z.string().optional(),
  customerEmail: z.string().email().optional(),
  customerName: z.string().min(1, "Customer name is required"),
  position: z.number().int().min(1),
});

// Epic D: Policy Pack validation schema (FRD-D-REQ-003)
const policyPackCreateSchema = z.object({
  name: z.string().min(1, "Policy pack name is required"),
  description: z.string().optional(),
  isActive: z.boolean().default(true),
});

// Epic D: Policy Rule validation schema
const policyRuleCreateSchema = z.object({
  policyPackId: z.string().min(1, "Policy pack ID is required"),
  ruleType: z.enum(policyRuleTypeEnum),
  name: z.string().min(1, "Rule name is required"),
  description: z.string().optional(),
  conditionHoursBeforeStart: z.number().int().optional(),
  outcomeType: z.enum(policyOutcomeTypeEnum),
  outcomeAmount: z.string().optional(),
  outcomePercentage: z.string().optional(),
  outcomeCredits: z.number().int().optional(),
  messageTemplate: z.string().optional(),
  priority: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

// Epic D: Policy Attachment validation schema
const policyAttachmentCreateSchema = z.object({
  policyPackId: z.string().min(1, "Policy pack ID is required"),
  scopeType: z.enum(policyScopeTypeEnum),
  scopeId: z.string().optional(),
  priority: z.number().int().default(0),
});

// Epic D: Policy Exception validation schema (FRD-D-REQ-005)
const policyExceptionCreateSchema = z.object({
  bookingId: z.string().optional(),
  policyOutcomeId: z.string().optional(),
  exceptionType: z.string().min(1, "Exception type is required"),
  reasonCode: z.string().min(1, "Reason code is required"),
  reasonDescription: z.string().optional(),
  requestedBy: z.string().min(1, "Requested by is required"),
  status: z.enum(exceptionStatusEnum).default("pending"),
});

// Shared helper function for computing publish warnings (EA-REQ-009)
async function computePublishWarnings(version: OfferingVersion): Promise<{ field: string; message: string }[]> {
  const warnings: { field: string; message: string }[] = [];
  const versions = await storage.getOfferingVersions(version.offeringId);
  const lastPublished = versions.find(v => v.isImmutable && v.id !== version.id);
  
  if (lastPublished) {
    if (version.revenueCategoryId !== lastPublished.revenueCategoryId && version.revenueCategoryId) {
      warnings.push({
        field: "revenueCategoryId",
        message: "Revenue category changed from previous version. This may affect reporting. Please acknowledge this change.",
      });
    }
    if (version.taxCategoryId !== lastPublished.taxCategoryId && version.taxCategoryId) {
      warnings.push({
        field: "taxCategoryId",
        message: "Tax category changed from previous version. This may affect pricing calculations.",
      });
    }
    if (version.price !== lastPublished.price) {
      warnings.push({
        field: "price",
        message: `Price changed from $${lastPublished.price} to $${version.price}.`,
      });
    }
  }
  
  return warnings;
}

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // ============================================================================
  // TENANTS
  // ============================================================================
  
  app.get("/api/tenants", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      res.json(tenants);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tenants" });
    }
  });

  app.get("/api/tenants/:id", async (req, res) => {
    try {
      const tenant = await storage.getTenant(req.params.id);
      if (!tenant) return res.status(404).json({ error: "Tenant not found" });
      res.json(tenant);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tenant" });
    }
  });

  // ============================================================================
  // BUSINESS ENTITIES
  // ============================================================================

  app.get("/api/tenants/:tenantId/business-entities", async (req, res) => {
    try {
      const entities = await storage.getBusinessEntities(req.params.tenantId);
      res.json(entities);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch business entities" });
    }
  });

  // ============================================================================
  // LOCATIONS
  // ============================================================================

  app.get("/api/tenants/:tenantId/locations", async (req, res) => {
    try {
      const locations = await storage.getLocations(req.params.tenantId);
      res.json(locations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch locations" });
    }
  });

  // ============================================================================
  // USERS (UM-REQ-001 to UM-REQ-006: User Management)
  // ============================================================================

  app.get("/api/tenants/:tenantId/users", async (req, res) => {
    try {
      const users = await storage.getUsers(req.params.tenantId);
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch users" });
    }
  });

  // UM-REQ-001: Search users by email, phone, name, role
  app.get("/api/tenants/:tenantId/users/search", async (req, res) => {
    try {
      const query = req.query.q as string || "";
      const users = await storage.searchUsers(req.params.tenantId, query);
      res.json(users);
    } catch (error) {
      res.status(500).json({ error: "Failed to search users" });
    }
  });

  app.get("/api/users/:userId", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.userId);
      if (!user) return res.status(404).json({ error: "User not found" });
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user" });
    }
  });

  app.post("/api/tenants/:tenantId/users", async (req, res) => {
    try {
      const user = await storage.createUser({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "user.created",
        entityType: "user",
        entityId: user.id,
        afterSnapshot: user,
        reason: "User created"
      });
      res.status(201).json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to create user" });
    }
  });

  app.put("/api/users/:userId", async (req, res) => {
    try {
      const beforeUser = await storage.getUser(req.params.userId);
      const user = await storage.updateUser(req.params.userId, req.body);
      if (!user) return res.status(404).json({ error: "User not found" });
      await storage.createAuditEvent({
        tenantId: user.tenantId,
        eventType: "user.updated",
        entityType: "user",
        entityId: user.id,
        beforeSnapshot: beforeUser,
        afterSnapshot: user,
        reason: "User updated"
      });
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  // UM-REQ-003: Deactivation revokes access while preserving audit trail
  app.post("/api/users/:userId/deactivate", async (req, res) => {
    try {
      const { deactivatedBy, reason } = req.body;
      const beforeUser = await storage.getUser(req.params.userId);
      const user = await storage.deactivateUser(req.params.userId, deactivatedBy, reason);
      if (!user) return res.status(404).json({ error: "User not found" });
      await storage.createAuditEvent({
        tenantId: user.tenantId,
        eventType: "user.deactivated",
        entityType: "user",
        entityId: user.id,
        actorId: deactivatedBy,
        beforeSnapshot: beforeUser,
        afterSnapshot: user,
        reason: reason || "User deactivated"
      });
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to deactivate user" });
    }
  });

  // ============================================================================
  // STAFF INVITATIONS (UM-REQ-002: Invite-only onboarding)
  // ============================================================================

  app.get("/api/tenants/:tenantId/staff-invitations", async (req, res) => {
    try {
      const invitations = await storage.getStaffInvitations(req.params.tenantId);
      res.json(invitations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch invitations" });
    }
  });

  app.post("/api/tenants/:tenantId/staff-invitations", async (req, res) => {
    try {
      const token = crypto.randomUUID();
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + 7); // 7-day expiration
      
      const invitation = await storage.createStaffInvitation({
        ...req.body,
        tenantId: req.params.tenantId,
        token,
        expiresAt,
        status: "pending"
      });
      
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "staff_invitation.created",
        entityType: "staff_invitation",
        entityId: invitation.id,
        actorId: req.body.invitedBy,
        afterSnapshot: invitation,
        reason: `Staff invitation sent to ${req.body.email}`
      });
      
      res.status(201).json(invitation);
    } catch (error) {
      res.status(500).json({ error: "Failed to create invitation" });
    }
  });

  app.post("/api/staff-invitations/:invitationId/accept", async (req, res) => {
    try {
      const invitation = await storage.getStaffInvitation(req.params.invitationId);
      if (!invitation) return res.status(404).json({ error: "Invitation not found" });
      if (invitation.status !== "pending") return res.status(400).json({ error: "Invitation already processed" });
      if (new Date() > invitation.expiresAt) {
        await storage.updateStaffInvitation(invitation.id, { status: "expired" });
        return res.status(400).json({ error: "Invitation expired" });
      }
      
      // Create user from invitation
      const user = await storage.createUser({
        tenantId: invitation.tenantId,
        email: invitation.email,
        name: invitation.name || invitation.email,
        role: invitation.role,
        scopeType: invitation.scopeType,
        scopeId: invitation.scopeId,
        status: "active"
      });
      
      // Update invitation as accepted
      const updatedInvitation = await storage.updateStaffInvitation(invitation.id, {
        status: "accepted",
        acceptedAt: new Date(),
        acceptedUserId: user.id
      });
      
      await storage.createAuditEvent({
        tenantId: invitation.tenantId,
        eventType: "staff_invitation.accepted",
        entityType: "staff_invitation",
        entityId: invitation.id,
        afterSnapshot: updatedInvitation,
        reason: `Staff invitation accepted by ${invitation.email}`
      });
      
      res.json({ invitation: updatedInvitation, user });
    } catch (error) {
      res.status(500).json({ error: "Failed to accept invitation" });
    }
  });

  app.post("/api/staff-invitations/:invitationId/revoke", async (req, res) => {
    try {
      const { revokedBy } = req.body;
      const invitation = await storage.getStaffInvitation(req.params.invitationId);
      if (!invitation) return res.status(404).json({ error: "Invitation not found" });
      
      const updatedInvitation = await storage.updateStaffInvitation(invitation.id, {
        status: "revoked",
        revokedAt: new Date(),
        revokedBy
      });
      
      await storage.createAuditEvent({
        tenantId: invitation.tenantId,
        eventType: "staff_invitation.revoked",
        entityType: "staff_invitation",
        entityId: invitation.id,
        actorId: revokedBy,
        afterSnapshot: updatedInvitation,
        reason: `Staff invitation revoked for ${invitation.email}`
      });
      
      res.json(updatedInvitation);
    } catch (error) {
      res.status(500).json({ error: "Failed to revoke invitation" });
    }
  });

  // ============================================================================
  // ROLE ASSIGNMENTS (UM-REQ-004, UM-REQ-005: Scoped role assignments with audit)
  // ============================================================================

  app.get("/api/tenants/:tenantId/role-assignments", async (req, res) => {
    try {
      const assignments = await storage.getRoleAssignments(req.params.tenantId);
      res.json(assignments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch role assignments" });
    }
  });

  app.get("/api/users/:userId/role-assignments", async (req, res) => {
    try {
      const assignments = await storage.getUserRoleAssignments(req.params.userId);
      res.json(assignments);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch user role assignments" });
    }
  });

  app.post("/api/tenants/:tenantId/role-assignments", async (req, res) => {
    try {
      const assignment = await storage.createRoleAssignment({
        ...req.body,
        tenantId: req.params.tenantId
      });
      
      // UM-REQ-005: Every role grant emits audit event with actor, scope, reason, timestamp
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "role_assignment.granted",
        entityType: "role_assignment",
        entityId: assignment.id,
        actorId: req.body.grantedBy,
        afterSnapshot: assignment,
        reason: req.body.reason || `Role ${req.body.role} granted to user`
      });
      
      res.status(201).json(assignment);
    } catch (error) {
      res.status(500).json({ error: "Failed to create role assignment" });
    }
  });

  app.post("/api/role-assignments/:assignmentId/revoke", async (req, res) => {
    try {
      const { revokedBy, reason } = req.body;
      const beforeAssignment = await storage.getRoleAssignments(req.params.assignmentId);
      const assignment = await storage.revokeRoleAssignment(req.params.assignmentId, revokedBy);
      if (!assignment) return res.status(404).json({ error: "Role assignment not found" });
      
      await storage.createAuditEvent({
        tenantId: assignment.tenantId,
        eventType: "role_assignment.revoked",
        entityType: "role_assignment",
        entityId: assignment.id,
        actorId: revokedBy,
        afterSnapshot: assignment,
        reason: reason || `Role ${assignment.role} revoked from user`
      });
      
      res.json(assignment);
    } catch (error) {
      res.status(500).json({ error: "Failed to revoke role assignment" });
    }
  });

  // UM-REQ-006: Access review evidence export
  app.get("/api/tenants/:tenantId/access-review-export", async (req, res) => {
    try {
      const [users, roleAssignments] = await Promise.all([
        storage.getUsers(req.params.tenantId),
        storage.getRoleAssignments(req.params.tenantId)
      ]);
      
      // Build access review report
      const report = {
        generatedAt: new Date().toISOString(),
        tenantId: req.params.tenantId,
        summary: {
          totalUsers: users.length,
          activeUsers: users.filter(u => u.status === "active").length,
          deactivatedUsers: users.filter(u => u.status === "deactivated").length,
          privilegedRoles: roleAssignments.filter(r => 
            ["company_admin", "finance_admin", "security_admin"].includes(r.role)
          ).length
        },
        users: users.map(u => ({
          id: u.id,
          email: u.email,
          name: u.name,
          role: u.role,
          scopeType: u.scopeType,
          scopeId: u.scopeId,
          status: u.status,
          lastActivityAt: u.lastActivityAt,
          deactivatedAt: u.deactivatedAt,
          deactivationReason: u.deactivationReason
        })),
        roleAssignments: roleAssignments.map(r => ({
          id: r.id,
          userId: r.userId,
          role: r.role,
          scopeType: r.scopeType,
          scopeId: r.scopeId,
          grantedBy: r.grantedBy,
          grantedAt: r.grantedAt,
          expiresAt: r.expiresAt,
          isActive: r.isActive
        }))
      };
      
      // Audit the export generation
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "access_review.exported",
        entityType: "access_review",
        entityId: req.params.tenantId,
        afterSnapshot: { generatedAt: report.generatedAt, summary: report.summary },
        reason: "Access review evidence exported"
      });
      
      res.json(report);
    } catch (error) {
      res.status(500).json({ error: "Failed to generate access review export" });
    }
  });

  // ============================================================================
  // PERMISSIONS (UM-REQ-007: Role-Permission Configuration)
  // ============================================================================

  app.get("/api/tenants/:tenantId/permissions", async (req, res) => {
    try {
      const permissions = await storage.getPermissions(req.params.tenantId);
      res.json(permissions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch permissions" });
    }
  });

  app.post("/api/tenants/:tenantId/permissions", async (req, res) => {
    try {
      const permission = await storage.createPermission({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "permission.created",
        entityType: "permission",
        entityId: permission.id,
        actorId: req.body.createdBy,
        afterSnapshot: permission,
        reason: `Permission ${permission.code} created`
      });
      res.json(permission);
    } catch (error) {
      res.status(500).json({ error: "Failed to create permission" });
    }
  });

  app.put("/api/permissions/:permissionId", async (req, res) => {
    try {
      const permission = await storage.updatePermission(req.params.permissionId, req.body);
      if (!permission) return res.status(404).json({ error: "Permission not found" });
      await storage.createAuditEvent({
        tenantId: permission.tenantId,
        eventType: "permission.updated",
        entityType: "permission",
        entityId: permission.id,
        afterSnapshot: permission,
        reason: `Permission ${permission.code} updated`
      });
      res.json(permission);
    } catch (error) {
      res.status(500).json({ error: "Failed to update permission" });
    }
  });

  app.delete("/api/permissions/:permissionId", async (req, res) => {
    try {
      await storage.deletePermission(req.params.permissionId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete permission" });
    }
  });

  // Role-Permission Assignments
  app.get("/api/tenants/:tenantId/role-permissions", async (req, res) => {
    try {
      const role = req.query.role as string | undefined;
      const rolePermissions = await storage.getRolePermissions(req.params.tenantId, role);
      res.json(rolePermissions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch role permissions" });
    }
  });

  app.get("/api/tenants/:tenantId/roles-with-permissions", async (req, res) => {
    try {
      const rolesWithPermissions = await storage.getRolesWithPermissions(req.params.tenantId);
      res.json(rolesWithPermissions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch roles with permissions" });
    }
  });

  app.post("/api/tenants/:tenantId/role-permissions", async (req, res) => {
    try {
      const rolePermission = await storage.createRolePermission({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "role_permission.granted",
        entityType: "role_permission",
        entityId: rolePermission.id,
        actorId: req.body.grantedBy,
        afterSnapshot: rolePermission,
        reason: `Permission granted to role ${rolePermission.role}`
      });
      res.json(rolePermission);
    } catch (error) {
      res.status(500).json({ error: "Failed to create role permission" });
    }
  });

  app.delete("/api/role-permissions/:rolePermissionId", async (req, res) => {
    try {
      await storage.deleteRolePermission(req.params.rolePermissionId);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete role permission" });
    }
  });

  // ============================================================================
  // CATEGORIES (Dimension Stewardship)
  // ============================================================================

  app.get("/api/tenants/:tenantId/categories", async (req, res) => {
    try {
      const categories = await storage.getCategories(req.params.tenantId);
      res.json(categories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch categories" });
    }
  });

  app.post("/api/tenants/:tenantId/categories", async (req, res) => {
    try {
      const category = await storage.createCategory({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "category.created",
        entityType: "category",
        entityId: category.id,
        afterSnapshot: category,
        reason: "Category created",
      });
      res.json(category);
    } catch (error) {
      res.status(500).json({ error: "Failed to create category" });
    }
  });

  app.patch("/api/categories/:id", async (req, res) => {
    try {
      const category = await storage.updateCategory(req.params.id, req.body);
      if (!category) return res.status(404).json({ error: "Category not found" });
      res.json(category);
    } catch (error) {
      res.status(500).json({ error: "Failed to update category" });
    }
  });

  // ============================================================================
  // TAX CATEGORIES
  // ============================================================================

  app.get("/api/tenants/:tenantId/tax-categories", async (req, res) => {
    try {
      const taxCategories = await storage.getTaxCategories(req.params.tenantId);
      res.json(taxCategories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tax categories" });
    }
  });

  app.post("/api/tenants/:tenantId/tax-categories", async (req, res) => {
    try {
      const taxCategory = await storage.createTaxCategory({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "tax_category.created",
        entityType: "tax_category",
        entityId: taxCategory.id,
        afterSnapshot: taxCategory,
        reason: "Tax category created",
      });
      res.json(taxCategory);
    } catch (error) {
      res.status(500).json({ error: "Failed to create tax category" });
    }
  });

  app.patch("/api/tax-categories/:id", async (req, res) => {
    try {
      const taxCategory = await storage.updateTaxCategory(req.params.id, req.body);
      if (!taxCategory) return res.status(404).json({ error: "Tax category not found" });
      res.json(taxCategory);
    } catch (error) {
      res.status(500).json({ error: "Failed to update tax category" });
    }
  });

  // ============================================================================
  // REVENUE CATEGORIES
  // ============================================================================

  app.get("/api/tenants/:tenantId/revenue-categories", async (req, res) => {
    try {
      const revenueCategories = await storage.getRevenueCategories(req.params.tenantId);
      res.json(revenueCategories);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch revenue categories" });
    }
  });

  app.post("/api/tenants/:tenantId/revenue-categories", async (req, res) => {
    try {
      const revenueCategory = await storage.createRevenueCategory({ ...req.body, tenantId: req.params.tenantId });
      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "revenue_category.created",
        entityType: "revenue_category",
        entityId: revenueCategory.id,
        afterSnapshot: revenueCategory,
        reason: "Revenue category created",
      });
      res.json(revenueCategory);
    } catch (error) {
      res.status(500).json({ error: "Failed to create revenue category" });
    }
  });

  app.patch("/api/revenue-categories/:id", async (req, res) => {
    try {
      const revenueCategory = await storage.updateRevenueCategory(req.params.id, req.body);
      if (!revenueCategory) return res.status(404).json({ error: "Revenue category not found" });
      res.json(revenueCategory);
    } catch (error) {
      res.status(500).json({ error: "Failed to update revenue category" });
    }
  });

  // ============================================================================
  // OFFERINGS (Unified Offering Model)
  // ============================================================================

  app.get("/api/tenants/:tenantId/offerings", async (req, res) => {
    try {
      const offerings = await storage.getOfferings(req.params.tenantId);
      res.json(offerings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch offerings" });
    }
  });

  app.get("/api/offerings/:id", async (req, res) => {
    try {
      const offering = await storage.getOffering(req.params.id);
      if (!offering) return res.status(404).json({ error: "Offering not found" });
      res.json(offering);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch offering" });
    }
  });

  app.post("/api/tenants/:tenantId/offerings", async (req, res) => {
    try {
      const offering = await storage.createOffering({
        ...req.body,
        tenantId: req.params.tenantId,
        status: "draft",
      });
      
      // Create initial draft version
      const version = await storage.createOfferingVersion({
        offeringId: offering.id,
        versionNumber: 1,
        name: offering.name,
        description: offering.description || "",
        type: offering.type,
        price: req.body.price || "0",
        channelsEnabled: ["web", "pos", "admin"],
        locationIds: [],
      });

      await storage.updateOffering(offering.id, { currentVersionId: version.id });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "offering.created",
        entityType: "offering",
        entityId: offering.id,
        afterSnapshot: offering,
        reason: "Offering created",
      });

      res.json({ ...offering, currentVersionId: version.id });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create offering" });
    }
  });

  app.patch("/api/offerings/:id", async (req, res) => {
    try {
      const before = await storage.getOffering(req.params.id);
      const offering = await storage.updateOffering(req.params.id, req.body);
      if (!offering) return res.status(404).json({ error: "Offering not found" });
      
      await storage.createAuditEvent({
        tenantId: offering.tenantId,
        eventType: "offering.updated",
        entityType: "offering",
        entityId: offering.id,
        beforeSnapshot: before,
        afterSnapshot: offering,
        reason: "Offering updated",
      });

      res.json(offering);
    } catch (error) {
      res.status(500).json({ error: "Failed to update offering" });
    }
  });

  // ============================================================================
  // OFFERING VERSIONS
  // ============================================================================

  app.get("/api/offerings/:offeringId/versions", async (req, res) => {
    try {
      const versions = await storage.getOfferingVersions(req.params.offeringId);
      res.json(versions);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch offering versions" });
    }
  });

  app.get("/api/offering-versions/:id", async (req, res) => {
    try {
      const version = await storage.getOfferingVersion(req.params.id);
      if (!version) return res.status(404).json({ error: "Offering version not found" });
      res.json(version);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch offering version" });
    }
  });

  app.patch("/api/offering-versions/:id", async (req, res) => {
    try {
      const existingVersion = await storage.getOfferingVersion(req.params.id);
      if (!existingVersion) return res.status(404).json({ error: "Version not found" });
      
      // Check immutability - published versions cannot be edited
      if (existingVersion.isImmutable) {
        return res.status(400).json({ error: "Cannot edit an immutable (published) version. Create a new draft instead." });
      }

      const version = await storage.updateOfferingVersion(req.params.id, req.body);
      res.json(version);
    } catch (error) {
      res.status(500).json({ error: "Failed to update offering version" });
    }
  });

  // Validate offering for publish (BR-0004: Publish governance)
  // Returns blockers (hard stops) and warnings (risky changes requiring acknowledgement)
  app.post("/api/offering-versions/:id/validate", async (req, res) => {
    try {
      const version = await storage.getOfferingVersion(req.params.id);
      if (!version) return res.status(404).json({ error: "Version not found" });

      const validationData = {
        categoryId: version.categoryId || "",
        taxCategoryId: version.taxCategoryId || "",
        revenueCategoryId: version.revenueCategoryId || "",
        locationIds: version.locationIds || [],
        channelsEnabled: version.channelsEnabled || [],
        price: version.price || "0",
      };

      const result = publishValidationSchema.safeParse(validationData);
      const blockers: { field: string; message: string; type: "blocker" }[] = [];
      
      if (!result.success) {
        result.error.errors.forEach(e => {
          blockers.push({
            field: e.path.join("."),
            message: e.message,
            type: "blocker",
          });
        });
      }

      // Use shared warning computation (EA-REQ-009)
      const warningsRaw = await computePublishWarnings(version);
      const warnings = warningsRaw.map(w => ({ ...w, type: "warning" as const }));

      const valid = blockers.length === 0;
      res.json({ valid, blockers, warnings, hasWarnings: warnings.length > 0 });
    } catch (error) {
      res.status(500).json({ error: "Validation failed" });
    }
  });

  // Publish offering (creates immutable version)
  // EA-REQ-008: Requires reason; EA-REQ-009: Records warnings acknowledged
  app.post("/api/offering-versions/:id/publish", async (req, res) => {
    try {
      const version = await storage.getOfferingVersion(req.params.id);
      if (!version) return res.status(404).json({ error: "Version not found" });

      // Require publish reason
      if (!req.body.reason || req.body.reason.trim() === "") {
        return res.status(400).json({ error: "Publish reason is required" });
      }

      // Validate before publish
      const validationData = {
        categoryId: version.categoryId || "",
        taxCategoryId: version.taxCategoryId || "",
        revenueCategoryId: version.revenueCategoryId || "",
        locationIds: version.locationIds || [],
        channelsEnabled: version.channelsEnabled || [],
        price: version.price || "0",
      };

      const result = publishValidationSchema.safeParse(validationData);
      if (!result.success) {
        return res.status(400).json({ 
          error: "Validation failed - cannot publish",
          blockers: result.error.errors.map(e => ({ field: e.path.join("."), message: e.message }))
        });
      }

      // Use shared warning computation (EA-REQ-009)
      const warnings = await computePublishWarnings(version);

      // If warnings exist, require acknowledgement
      if (warnings.length > 0) {
        const acknowledgedFields = req.body.warningsAcknowledged || [];
        const unacknowledged = warnings.filter(w => !acknowledgedFields.includes(w.field));
        if (unacknowledged.length > 0) {
          return res.status(400).json({
            error: "Warnings must be acknowledged before publish",
            warnings: unacknowledged,
          });
        }
      }

      // Mark version as immutable and published
      const updatedVersion = await storage.updateOfferingVersion(req.params.id, {
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: req.body.actorId || "system",
        publishReason: req.body.reason,
      });

      // Update offering status
      const offering = await storage.getOffering(version.offeringId);
      if (offering) {
        await storage.updateOffering(offering.id, { 
          status: "published",
          currentVersionId: version.id 
        });

        // Create audit event with offeringId included for proper lookup (BR-0010)
        await storage.createAuditEvent({
          tenantId: offering.tenantId,
          eventType: "offering.version_published",
          entityType: "offering",
          entityId: offering.id,
          afterSnapshot: { 
            offeringId: offering.id,
            versionId: version.id, 
            versionNumber: version.versionNumber, 
            name: updatedVersion?.name,
            price: updatedVersion?.price,
            channels: version.channelsEnabled,
            locations: version.locationIds,
          },
          reason: req.body.reason,
          actorId: req.body.actorId,
          beforeSnapshot: {
            warningsAcknowledged: warnings.length > 0 ? req.body.warningsAcknowledged : [],
            warningsPresent: warnings.map(w => w.field),
          },
        });
      }

      res.json(updatedVersion);
    } catch (error) {
      res.status(500).json({ error: "Failed to publish offering" });
    }
  });

  // Create new draft from published version
  app.post("/api/offerings/:id/new-draft", async (req, res) => {
    try {
      const offering = await storage.getOffering(req.params.id);
      if (!offering) return res.status(404).json({ error: "Offering not found" });

      const versions = await storage.getOfferingVersions(req.params.id);
      const latestVersion = versions[0];
      const newVersionNumber = latestVersion ? latestVersion.versionNumber + 1 : 1;

      const newVersion = await storage.createOfferingVersion({
        offeringId: offering.id,
        versionNumber: newVersionNumber,
        name: latestVersion?.name || offering.name,
        description: latestVersion?.description || offering.description || "",
        type: latestVersion?.type || offering.type,
        price: latestVersion?.price || "0",
        categoryId: latestVersion?.categoryId,
        taxCategoryId: latestVersion?.taxCategoryId,
        revenueCategoryId: latestVersion?.revenueCategoryId,
        channelsEnabled: latestVersion?.channelsEnabled || ["web", "pos", "admin"],
        locationIds: latestVersion?.locationIds || [],
        moduleConfig: latestVersion?.moduleConfig || {},
      });

      await storage.updateOffering(offering.id, { 
        status: "draft",
        currentVersionId: newVersion.id 
      });

      await storage.createAuditEvent({
        tenantId: offering.tenantId,
        eventType: "offering.draft_created",
        entityType: "offering",
        entityId: offering.id,
        afterSnapshot: { 
          offeringId: offering.id,
          versionId: newVersion.id, 
          versionNumber: newVersion.versionNumber,
          name: newVersion.name,
        },
        reason: "New draft version created",
      });

      res.json(newVersion);
    } catch (error) {
      res.status(500).json({ error: "Failed to create new draft" });
    }
  });

  // Duplicate an offering (EA-REQ-003)
  app.post("/api/offerings/:id/duplicate", async (req, res) => {
    try {
      const sourceOffering = await storage.getOffering(req.params.id);
      if (!sourceOffering) return res.status(404).json({ error: "Offering not found" });

      const versions = await storage.getOfferingVersions(req.params.id);
      const latestVersion = versions[0];

      // Create new offering as a copy
      const newOffering = await storage.createOffering({
        tenantId: sourceOffering.tenantId,
        name: `${sourceOffering.name} (Copy)`,
        description: sourceOffering.description,
        type: sourceOffering.type,
        status: "draft",
      });

      // Create initial draft version from source
      const newVersion = await storage.createOfferingVersion({
        offeringId: newOffering.id,
        versionNumber: 1,
        name: latestVersion ? `${latestVersion.name} (Copy)` : `${sourceOffering.name} (Copy)`,
        description: latestVersion?.description || sourceOffering.description || "",
        type: sourceOffering.type,
        price: latestVersion?.price || "0",
        categoryId: latestVersion?.categoryId,
        taxCategoryId: latestVersion?.taxCategoryId,
        revenueCategoryId: latestVersion?.revenueCategoryId,
        channelsEnabled: latestVersion?.channelsEnabled || ["web", "pos", "admin"],
        locationIds: latestVersion?.locationIds || [],
        moduleConfig: latestVersion?.moduleConfig || {},
      });

      await storage.updateOffering(newOffering.id, { currentVersionId: newVersion.id });

      await storage.createAuditEvent({
        tenantId: sourceOffering.tenantId,
        eventType: "offering.duplicated",
        entityType: "offering",
        entityId: newOffering.id,
        beforeSnapshot: { sourceOfferingId: sourceOffering.id, sourceVersionId: latestVersion?.id },
        afterSnapshot: newOffering,
        reason: req.body.reason || `Duplicated from ${sourceOffering.name}`,
      });

      res.json({ ...newOffering, currentVersionId: newVersion.id });
    } catch (error) {
      res.status(500).json({ error: "Failed to duplicate offering" });
    }
  });

  // Retire/archive an offering
  app.post("/api/offerings/:id/retire", async (req, res) => {
    try {
      const offering = await storage.getOffering(req.params.id);
      if (!offering) return res.status(404).json({ error: "Offering not found" });

      const before = { ...offering };
      const updated = await storage.updateOffering(req.params.id, { status: "retired" });

      await storage.createAuditEvent({
        tenantId: offering.tenantId,
        eventType: "offering.retired",
        entityType: "offering",
        entityId: offering.id,
        beforeSnapshot: before,
        afterSnapshot: updated,
        reason: req.body.reason || "Offering retired",
        actorId: req.body.actorId,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to retire offering" });
    }
  });

  // Restore a retired offering to draft
  app.post("/api/offerings/:id/restore", async (req, res) => {
    try {
      const offering = await storage.getOffering(req.params.id);
      if (!offering) return res.status(404).json({ error: "Offering not found" });

      const before = { ...offering };
      const updated = await storage.updateOffering(req.params.id, { status: "draft" });

      await storage.createAuditEvent({
        tenantId: offering.tenantId,
        eventType: "offering.restored",
        entityType: "offering",
        entityId: offering.id,
        beforeSnapshot: before,
        afterSnapshot: updated,
        reason: req.body.reason || "Offering restored from retired",
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to restore offering" });
    }
  });

  // Get audit events for a specific entity (offering-specific audit history)
  app.get("/api/audit-events/:entityType/:entityId", async (req, res) => {
    try {
      const events = await storage.getAuditEventsByEntity(req.params.entityType, req.params.entityId);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch audit events" });
    }
  });

  // Get version usage counts (EA-REQ-014: "Used by" visibility)
  app.get("/api/offering-versions/:id/usage", async (req, res) => {
    try {
      const usage = await storage.getVersionUsageCount(req.params.id);
      res.json(usage);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch version usage" });
    }
  });

  // Get published offerings for catalog (channel/location gated)
  app.get("/api/tenants/:tenantId/catalog", async (req, res) => {
    try {
      const { channel, locationId } = req.query;
      const versions = await storage.getPublishedOfferingVersions(req.params.tenantId);
      
      // Filter by channel and location
      const filtered = versions.filter(v => {
        const channelMatch = !channel || v.channelsEnabled.includes(channel as string);
        const locationMatch = !locationId || v.locationIds.includes(locationId as string);
        return channelMatch && locationMatch;
      });

      res.json(filtered);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch catalog" });
    }
  });

  // ============================================================================
  // AUDIT EVENTS
  // ============================================================================

  app.get("/api/tenants/:tenantId/audit-events", async (req, res) => {
    try {
      const limit = parseInt(req.query.limit as string) || 100;
      const events = await storage.getAuditEvents(req.params.tenantId, limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch audit events" });
    }
  });

  // ============================================================================
  // UCE: CHARGES (Quote/Commit/Adjust/Refund)
  // ============================================================================

  app.get("/api/tenants/:tenantId/charges", async (req, res) => {
    try {
      const charges = await storage.getCharges(req.params.tenantId);
      res.json(charges);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch charges" });
    }
  });

  app.get("/api/charges/:id", async (req, res) => {
    try {
      const charge = await storage.getCharge(req.params.id);
      if (!charge) return res.status(404).json({ error: "Charge not found" });
      
      const lineItems = await storage.getChargeLineItems(charge.id);
      const adjustments = await storage.getAdjustments(charge.id);
      const refunds = await storage.getRefunds(charge.id);
      
      res.json({ ...charge, lineItems, adjustments, refunds });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch charge" });
    }
  });
  
  // Get line items for a charge (for credit redemption lookup)
  app.get("/api/charges/:id/line-items", async (req, res) => {
    try {
      const charge = await storage.getCharge(req.params.id);
      if (!charge) return res.status(404).json({ error: "Charge not found" });
      
      const lineItems = await storage.getChargeLineItems(charge.id);
      res.json(lineItems);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch line items" });
    }
  });

  // Quote - create a quoted charge (deterministic line items)
  app.post("/api/tenants/:tenantId/charges/quote", async (req, res) => {
    try {
      const { items, businessEntityId, locationId, customerId, customerName, customerEmail, channel } = req.body;
      
      // Calculate totals
      let subtotal = 0;
      let taxTotal = 0;
      const lineItemsData = [];

      for (const item of items) {
        const version = await storage.getOfferingVersion(item.offeringVersionId);
        if (!version) {
          return res.status(400).json({ error: `Offering version ${item.offeringVersionId} not found` });
        }

        const quantity = item.quantity || 1;
        const unitPrice = parseFloat(version.price);
        const itemSubtotal = unitPrice * quantity;
        
        // Get tax rate from tax category
        let taxRate = 0;
        if (version.taxCategoryId) {
          const taxCategories = await storage.getTaxCategories(req.params.tenantId);
          const taxCat = taxCategories.find(t => t.id === version.taxCategoryId);
          if (taxCat) taxRate = parseFloat(taxCat.rate);
        }

        const taxAmount = itemSubtotal * taxRate;
        const itemTotal = itemSubtotal + taxAmount;

        subtotal += itemSubtotal;
        taxTotal += taxAmount;

        lineItemsData.push({
          offeringVersionId: version.id,
          offeringName: version.name,
          quantity,
          unitPrice: unitPrice.toFixed(2),
          subtotal: itemSubtotal.toFixed(2),
          taxRate: taxRate.toFixed(4),
          taxAmount: taxAmount.toFixed(2),
          total: itemTotal.toFixed(2),
          categoryId: version.categoryId,
          taxCategoryId: version.taxCategoryId,
          revenueCategoryId: version.revenueCategoryId,
        });
      }

      const total = subtotal + taxTotal;

      // Create quoted charge
      const charge = await storage.createCharge({
        tenantId: req.params.tenantId,
        businessEntityId,
        locationId,
        customerId,
        customerName,
        customerEmail,
        channel: channel || "pos",
        status: "quoted",
        subtotal: subtotal.toFixed(2),
        taxTotal: taxTotal.toFixed(2),
        total: total.toFixed(2),
      });

      // Create line items
      const lineItems = [];
      for (const itemData of lineItemsData) {
        const lineItem = await storage.createChargeLineItem({
          chargeId: charge.id,
          ...itemData,
        });
        lineItems.push(lineItem);
      }

      res.json({ ...charge, lineItems });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create quote" });
    }
  });

  // Commit - finalize charge with idempotency
  app.post("/api/charges/:id/commit", async (req, res) => {
    try {
      const { idempotencyKey, paymentMethod, isPayLater, isComp, compReason } = req.body;

      // Check idempotency
      if (idempotencyKey) {
        const existing = await storage.getChargeByIdempotencyKey(idempotencyKey);
        if (existing) {
          const lineItems = await storage.getChargeLineItems(existing.id);
          return res.json({ ...existing, lineItems, duplicate: true });
        }
      }

      const charge = await storage.getCharge(req.params.id);
      if (!charge) return res.status(404).json({ error: "Charge not found" });
      if (charge.status !== "quoted") {
        return res.status(400).json({ error: "Can only commit a quoted charge" });
      }

      const updatedCharge = await storage.updateCharge(req.params.id, {
        status: isComp ? "paid" : (isPayLater ? "unpaid" : "committed"),
        idempotencyKey,
        paymentMethod,
        isPayLater: isPayLater || false,
        isComp: isComp || false,
        compReason,
        paidAmount: isComp ? charge.total : (isPayLater ? "0" : charge.total),
        committedAt: new Date(),
      });

      await storage.createAuditEvent({
        tenantId: charge.tenantId,
        eventType: "charge.committed",
        entityType: "charge",
        entityId: charge.id,
        afterSnapshot: updatedCharge,
        reason: isComp ? `Comp: ${compReason}` : (isPayLater ? "Pay later" : "Committed"),
      });

      const lineItems = await storage.getChargeLineItems(charge.id);
      res.json({ ...updatedCharge, lineItems });
    } catch (error) {
      res.status(500).json({ error: "Failed to commit charge" });
    }
  });

  // Apply adjustment
  app.post("/api/charges/:id/adjust", async (req, res) => {
    try {
      const charge = await storage.getCharge(req.params.id);
      if (!charge) return res.status(404).json({ error: "Charge not found" });

      const { type, amount, reason, lineItemId, actorId, actorEmail } = req.body;

      if (!reason) {
        return res.status(400).json({ error: "Reason is required for adjustments" });
      }

      const adjustment = await storage.createAdjustment({
        chargeId: charge.id,
        type,
        amount,
        reason,
        lineItemId,
        actorId,
        actorEmail,
      });

      await storage.createAuditEvent({
        tenantId: charge.tenantId,
        eventType: "adjustment.applied",
        entityType: "adjustment",
        entityId: adjustment.id,
        afterSnapshot: adjustment,
        reason,
        actorId,
        actorEmail,
      });

      res.json(adjustment);
    } catch (error) {
      res.status(500).json({ error: "Failed to apply adjustment" });
    }
  });

  // Issue refund
  app.post("/api/charges/:id/refund", async (req, res) => {
    try {
      const charge = await storage.getCharge(req.params.id);
      if (!charge) return res.status(404).json({ error: "Charge not found" });

      const { amount, reason, lineItemId, actorId, actorEmail } = req.body;

      if (!reason) {
        return res.status(400).json({ error: "Reason is required for refunds" });
      }

      // Prevent over-refund
      const existingRefunds = await storage.getRefunds(charge.id);
      const totalRefunded = existingRefunds.reduce((sum, r) => sum + parseFloat(r.amount), 0);
      const newTotal = totalRefunded + parseFloat(amount);
      
      if (newTotal > parseFloat(charge.total)) {
        return res.status(400).json({ error: "Refund amount exceeds charge total" });
      }

      const refund = await storage.createRefund({
        chargeId: charge.id,
        amount,
        reason,
        lineItemId,
        actorId,
        actorEmail,
      });

      // Update charge status if fully refunded
      if (newTotal >= parseFloat(charge.total)) {
        await storage.updateCharge(charge.id, { status: "refunded" });
      }

      await storage.createAuditEvent({
        tenantId: charge.tenantId,
        eventType: "refund.issued",
        entityType: "refund",
        entityId: refund.id,
        afterSnapshot: refund,
        reason,
        actorId,
        actorEmail,
      });

      res.json(refund);
    } catch (error) {
      res.status(500).json({ error: "Failed to issue refund" });
    }
  });

  // ============================================================================
  // BOOKINGS
  // ============================================================================

  app.get("/api/tenants/:tenantId/bookings", async (req, res) => {
    try {
      const bookings = await storage.getBookings(req.params.tenantId);
      res.json(bookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch bookings" });
    }
  });

  app.post("/api/tenants/:tenantId/bookings", async (req, res) => {
    try {
      const booking = await storage.createBooking({
        ...req.body,
        tenantId: req.params.tenantId,
      });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "booking.created",
        entityType: "booking",
        entityId: booking.id,
        afterSnapshot: booking,
        reason: "Booking created",
      });

      res.json(booking);
    } catch (error) {
      res.status(500).json({ error: "Failed to create booking" });
    }
  });

  // ============================================================================
  // MEMBERSHIPS (EB-REQ-001, EB-REQ-002)
  // ============================================================================

  // Get memberships for tenant
  app.get("/api/tenants/:tenantId/memberships", async (req, res) => {
    try {
      const memberships = await storage.getMemberships(req.params.tenantId);
      res.json(memberships);
    } catch (error) {
      res.status(500).json({ error: "Failed to get memberships" });
    }
  });

  // Get single membership
  app.get("/api/memberships/:id", async (req, res) => {
    try {
      const membership = await storage.getMembership(req.params.id);
      if (!membership) return res.status(404).json({ error: "Membership not found" });
      res.json(membership);
    } catch (error) {
      res.status(500).json({ error: "Failed to get membership" });
    }
  });

  // Create membership (when selling a membership offering)
  app.post("/api/tenants/:tenantId/memberships", async (req, res) => {
    try {
      // Zod validation
      const parseResult = membershipCreateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: parseResult.error.errors[0].message });
      }
      const { customerName, customerEmail, offeringVersionId, chargeId, customerId } = parseResult.data;
      
      const membership = await storage.createMembership({
        tenantId: req.params.tenantId,
        customerName,
        customerEmail,
        customerId,
        offeringVersionId,
        chargeId,
        status: "active",
        startDate: new Date(),
      });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "membership.created",
        entityType: "membership",
        entityId: membership.id,
        afterSnapshot: membership,
        reason: "Membership sold",
      });

      res.json(membership);
    } catch (error) {
      res.status(500).json({ error: "Failed to create membership" });
    }
  });

  // Update membership status (freeze, cancel, etc.)
  app.patch("/api/memberships/:id", async (req, res) => {
    try {
      const membership = await storage.getMembership(req.params.id);
      if (!membership) return res.status(404).json({ error: "Membership not found" });

      // Zod validation
      const parseResult = membershipUpdateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: parseResult.error.errors[0].message });
      }
      const { status, reason, actorId } = parseResult.data;
      
      const updates: any = { status };
      
      if (status === "frozen") {
        updates.frozenAt = new Date();
        updates.frozenReason = reason;
      } else if (status === "cancelled") {
        updates.cancelledAt = new Date();
        updates.cancelReason = reason;
      } else if (status === "past_due") {
        updates.pastDueAt = new Date();
        updates.pastDueReason = reason;
      }

      const updated = await storage.updateMembership(req.params.id, updates);

      await storage.createAuditEvent({
        tenantId: membership.tenantId,
        eventType: `membership.${status}`,
        entityType: "membership",
        entityId: membership.id,
        beforeSnapshot: { status: membership.status },
        afterSnapshot: updated,
        reason,
        actorId,
      });

      res.json(updated);
    } catch (error) {
      res.status(500).json({ error: "Failed to update membership" });
    }
  });

  // ============================================================================
  // CREDIT BALANCES / PACKS (EB-REQ-003, EB-REQ-004)
  // ============================================================================

  // Get credit balances for tenant
  app.get("/api/tenants/:tenantId/credit-balances", async (req, res) => {
    try {
      const balances = await storage.getCreditBalances(req.params.tenantId);
      res.json(balances);
    } catch (error) {
      res.status(500).json({ error: "Failed to get credit balances" });
    }
  });

  // Get customer's credit balances
  app.get("/api/tenants/:tenantId/credit-balances/customer/:email", async (req, res) => {
    try {
      const balances = await storage.getCreditBalancesByCustomer(req.params.tenantId, req.params.email);
      res.json(balances);
    } catch (error) {
      res.status(500).json({ error: "Failed to get customer credit balances" });
    }
  });

  // Get single credit balance
  app.get("/api/credit-balances/:id", async (req, res) => {
    try {
      const balance = await storage.getCreditBalance(req.params.id);
      if (!balance) return res.status(404).json({ error: "Credit balance not found" });
      
      const redemptions = await storage.getCreditRedemptions(balance.id);
      res.json({ ...balance, redemptions });
    } catch (error) {
      res.status(500).json({ error: "Failed to get credit balance" });
    }
  });

  // Create credit balance (when selling a package/credit pack)
  app.post("/api/tenants/:tenantId/credit-balances", async (req, res) => {
    try {
      // Zod validation
      const parseResult = creditBalanceCreateSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: parseResult.error.errors[0].message });
      }
      const { customerName, customerEmail, customerId, offeringVersionId, chargeId, initialCredits, expiresAt } = parseResult.data;
      
      const balance = await storage.createCreditBalance({
        tenantId: req.params.tenantId,
        customerName,
        customerEmail,
        customerId,
        offeringVersionId,
        chargeId,
        initialCredits,
        remainingCredits: initialCredits,
        expiresAt: expiresAt ? new Date(expiresAt) : undefined,
      });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        eventType: "credit_balance.created",
        entityType: "credit_balance",
        entityId: balance.id,
        afterSnapshot: balance,
        reason: "Credit pack sold",
      });

      res.json(balance);
    } catch (error) {
      res.status(500).json({ error: "Failed to create credit balance" });
    }
  });

  // Redeem credits (EB-REQ-004: overdraft prevention)
  app.post("/api/credit-balances/:id/redeem", async (req, res) => {
    try {
      const balance = await storage.getCreditBalance(req.params.id);
      if (!balance) return res.status(404).json({ error: "Credit balance not found" });

      // Zod validation
      const parseResult = creditRedemptionSchema.safeParse(req.body);
      if (!parseResult.success) {
        return res.status(400).json({ error: parseResult.error.errors[0].message });
      }
      const { creditsUsed, chargeId, chargeLineItemId, redeemedOfferingVersionId } = parseResult.data;
      
      // Server-side validation: verify charge exists
      const charge = await storage.getCharge(chargeId);
      if (!charge) {
        return res.status(400).json({ error: "Charge not found" });
      }
      
      // Server-side validation: verify line item exists and is credit-eligible (EB-REQ-004)
      // Both chargeLineItemId and redeemedOfferingVersionId are now required by schema
      const lineItems = await storage.getChargeLineItems(chargeId);
      const lineItem = lineItems.find(li => li.id === chargeLineItemId);
      if (!lineItem) {
        return res.status(400).json({ error: "Charge line item not found on this charge" });
      }
      
      // Verify line item's offering version matches the provided redeemedOfferingVersionId
      if (lineItem.offeringVersionId !== redeemedOfferingVersionId) {
        return res.status(400).json({ 
          error: "Redeemed offering version does not match the charge line item's offering" 
        });
      }
      
      // Verify offering type is credit-eligible (class, appointment)
      const version = await storage.getOfferingVersion(redeemedOfferingVersionId);
      if (!version) {
        return res.status(400).json({ error: "Offering version not found" });
      }
      
      const creditEligibleTypes = ["class", "appointment"];
      if (!creditEligibleTypes.includes(version.type)) {
        return res.status(400).json({ 
          error: `Credits cannot be applied to ${version.type} offerings. Only classes and appointments are eligible.` 
        });
      }
      
      // Ensure credits don't exceed line item quantity
      if (creditsUsed > lineItem.quantity) {
        return res.status(400).json({ 
          error: `Credits used (${creditsUsed}) cannot exceed line item quantity (${lineItem.quantity})` 
        });
      }

      // Overdraft prevention
      if (creditsUsed > balance.remainingCredits) {
        return res.status(400).json({ 
          error: "Insufficient credits",
          available: balance.remainingCredits,
          requested: creditsUsed
        });
      }

      // Create redemption record
      const redemption = await storage.createCreditRedemption({
        creditBalanceId: balance.id,
        chargeId,
        chargeLineItemId,
        creditsUsed,
        redeemedOfferingVersionId,
      });

      // Update remaining balance
      const newRemaining = balance.remainingCredits - creditsUsed;
      await storage.updateCreditBalance(balance.id, {
        remainingCredits: newRemaining,
        isActive: newRemaining > 0,
      });

      await storage.createAuditEvent({
        tenantId: balance.tenantId,
        eventType: "credit_balance.redeemed",
        entityType: "credit_balance",
        entityId: balance.id,
        beforeSnapshot: { remainingCredits: balance.remainingCredits },
        afterSnapshot: { remainingCredits: newRemaining, redemption },
        reason: `Redeemed ${creditsUsed} credits`,
      });

      res.json({ ...redemption, remainingCredits: newRemaining });
    } catch (error) {
      res.status(500).json({ error: "Failed to redeem credits" });
    }
  });

  // ============================================================================
  // PAYMENT ATTEMPTS (FRD-B-REQ-002: Tokenization-only)
  // ============================================================================

  // Get payment attempts for charge
  app.get("/api/charges/:chargeId/payment-attempts", async (req, res) => {
    try {
      const attempts = await storage.getPaymentAttempts(req.params.chargeId);
      res.json(attempts);
    } catch (error) {
      res.status(500).json({ error: "Failed to get payment attempts" });
    }
  });

  // Record payment attempt (no raw card data - tokenization only)
  app.post("/api/charges/:chargeId/payment-attempts", async (req, res) => {
    try {
      const charge = await storage.getCharge(req.params.chargeId);
      if (!charge) return res.status(404).json({ error: "Charge not found" });

      const { amount, paymentMethod, providerRef, status, attemptedBy } = req.body;

      // PCI compliance: ensure no raw card data
      if (req.body.cardNumber || req.body.cvv || req.body.pan) {
        return res.status(400).json({ 
          error: "Raw card data not permitted. Use tokenized payment references only.",
          pciViolation: true
        });
      }

      const attempt = await storage.createPaymentAttempt({
        chargeId: charge.id,
        amount,
        paymentMethod,
        providerRef,
        status: status || "pending",
        attemptedBy,
      });

      await storage.createAuditEvent({
        tenantId: charge.tenantId,
        eventType: `payment.${status || "attempted"}`,
        entityType: "payment_attempt",
        entityId: attempt.id,
        afterSnapshot: { chargeId: charge.id, amount, paymentMethod, providerRef, status },
        reason: `Payment ${status || "attempted"}`,
        actorId: attemptedBy,
      });

      // Update charge payment status if successful
      if (status === "succeeded") {
        const newPaidAmount = parseFloat(charge.paidAmount) + parseFloat(amount);
        const chargeTotal = parseFloat(charge.total);
        
        await storage.updateCharge(charge.id, {
          paidAmount: newPaidAmount.toString(),
          status: newPaidAmount >= chargeTotal ? "paid" : "partial",
        });
      }

      res.json(attempt);
    } catch (error) {
      res.status(500).json({ error: "Failed to record payment attempt" });
    }
  });

  // ============================================================================
  // CLOSEOUT / RECONCILIATION (FRD-B-REQ-005)
  // ============================================================================

  // Get closeout summary
  app.get("/api/tenants/:tenantId/closeout", async (req, res) => {
    try {
      const { locationId, date } = req.query;
      const summary = await storage.getCloseoutSummary(
        req.params.tenantId,
        locationId as string | undefined,
        date as string | undefined
      );
      res.json(summary);
    } catch (error) {
      res.status(500).json({ error: "Failed to get closeout summary" });
    }
  });

  // Get detailed closeout with charges breakdown
  app.get("/api/tenants/:tenantId/closeout/details", async (req, res) => {
    try {
      const { locationId, date } = req.query;
      
      // Get all charges for the tenant/location
      let allCharges = await storage.getCharges(req.params.tenantId);
      
      if (locationId) {
        allCharges = allCharges.filter(c => c.locationId === locationId);
      }
      
      if (date) {
        allCharges = allCharges.filter(c => 
          c.committedAt && c.committedAt.toISOString().split('T')[0] === date
        );
      }
      
      const committedCharges = allCharges.filter(c => c.status !== 'quoted');
      
      // Get refunds and adjustments for each charge
      const chargesWithDetails = await Promise.all(committedCharges.map(async (charge) => {
        const refunds = await storage.getRefunds(charge.id);
        const adjustments = await storage.getAdjustments(charge.id);
        const paymentAttempts = await storage.getPaymentAttempts(charge.id);
        return {
          ...charge,
          refunds,
          adjustments,
          paymentAttempts,
          totalRefunded: refunds.reduce((sum, r) => sum + parseFloat(r.amount), 0),
          totalAdjusted: adjustments.reduce((sum, a) => sum + parseFloat(a.amount), 0),
        };
      }));

      const summary = await storage.getCloseoutSummary(
        req.params.tenantId,
        locationId as string | undefined,
        date as string | undefined
      );

      res.json({
        summary,
        charges: chargesWithDetails,
        generatedAt: new Date().toISOString(),
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get closeout details" });
    }
  });

  // ============================================================================
  // EPIC C: MEMBER EXPERIENCE + BASIC CRM ROUTES
  // ============================================================================

  // Leads (FRD-C-REQ-006)
  app.get("/api/tenants/:tenantId/leads", async (req, res) => {
    try {
      const leads = await storage.getLeads(req.params.tenantId);
      res.json(leads);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch leads" });
    }
  });

  app.get("/api/leads/:id", async (req, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ error: "Lead not found" });
      
      const tasks = await storage.getLeadTasks(lead.id);
      res.json({ ...lead, tasks });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch lead" });
    }
  });

  app.post("/api/tenants/:tenantId/leads", async (req, res) => {
    try {
      const parsed = leadCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const lead = await storage.createLead({
        tenantId: req.params.tenantId,
        ...parsed.data,
      });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        entityType: "lead",
        entityId: lead.id,
        eventType: "lead.created",
        actorId: "system",
        metadata: { channel: "admin", locationId: lead.locationId, source: lead.source },
      });

      res.status(201).json(lead);
    } catch (error) {
      res.status(500).json({ error: "Failed to create lead" });
    }
  });

  app.put("/api/leads/:id", async (req, res) => {
    try {
      const parsed = leadUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const existingLead = await storage.getLead(req.params.id);
      if (!existingLead) return res.status(404).json({ error: "Lead not found" });

      const previousStage = existingLead.stage || "new";
      const newStage = parsed.data.stage;

      if (newStage && newStage !== previousStage) {
        const allowedTransitions: Record<string, string[]> = {
          new: ["contacted", "lost"],
          contacted: ["qualified", "lost"],
          qualified: ["converted", "lost"],
          converted: [],
          lost: [],
        };
        
        const allowed = allowedTransitions[previousStage] || [];
        if (!allowed.includes(newStage)) {
          return res.status(400).json({ 
            error: `Invalid stage transition from '${previousStage}' to '${newStage}'. Allowed: ${allowed.join(", ") || "none"}` 
          });
        }
      }

      const lead = await storage.updateLead(req.params.id, parsed.data);

      if (parsed.data.stage && parsed.data.stage !== previousStage) {
        await storage.createAuditEvent({
          tenantId: existingLead.tenantId,
          entityType: "lead",
          entityId: lead!.id,
          eventType: "lead.stage_changed",
          actorId: req.body.actorId || "system",
          metadata: { channel: "admin", previousStage, newStage: parsed.data.stage },
        });
      }

      res.json(lead);
    } catch (error) {
      res.status(500).json({ error: "Failed to update lead" });
    }
  });

  // Lead conversion (FRD-C-REQ-006)
  app.post("/api/leads/:id/convert", async (req, res) => {
    try {
      const lead = await storage.getLead(req.params.id);
      if (!lead) return res.status(404).json({ error: "Lead not found" });

      if (lead.stage === "converted") {
        return res.status(400).json({ error: "Lead is already converted" });
      }

      const user = await storage.createUser({
        tenantId: lead.tenantId,
        email: lead.email || `${lead.id}@converted.local`,
        name: lead.name,
        role: "front_desk",
        scopeType: "location",
        scopeId: lead.locationId,
      });

      const updatedLead = await storage.updateLead(req.params.id, {
        stage: "converted",
        convertedUserId: user.id,
        convertedAt: new Date(),
      });

      await storage.createAuditEvent({
        tenantId: lead.tenantId,
        entityType: "lead",
        entityId: lead.id,
        eventType: "lead.converted",
        actorId: req.body.actorId || "system",
        metadata: { channel: "admin", convertedUserId: user.id },
      });

      res.json({ lead: updatedLead, user });
    } catch (error) {
      res.status(500).json({ error: "Failed to convert lead" });
    }
  });

  // Lead Tasks
  app.get("/api/leads/:leadId/tasks", async (req, res) => {
    try {
      const tasks = await storage.getLeadTasks(req.params.leadId);
      res.json(tasks);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch tasks" });
    }
  });

  app.post("/api/leads/:leadId/tasks", async (req, res) => {
    try {
      const lead = await storage.getLead(req.params.leadId);
      if (!lead) return res.status(404).json({ error: "Lead not found" });

      const parsed = leadTaskCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const task = await storage.createLeadTask({
        leadId: lead.id,
        tenantId: lead.tenantId,
        ...parsed.data,
      });

      res.status(201).json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to create task" });
    }
  });

  app.put("/api/lead-tasks/:id", async (req, res) => {
    try {
      const { status, completedBy } = req.body;
      const updateData: any = { status };
      
      if (status === "completed") {
        updateData.completedAt = new Date();
        updateData.completedBy = completedBy;
      }

      const task = await storage.updateLeadTask(req.params.id, updateData);
      if (!task) return res.status(404).json({ error: "Task not found" });
      res.json(task);
    } catch (error) {
      res.status(500).json({ error: "Failed to update task" });
    }
  });

  // Consent Entries (FRD-C-REQ-005)
  app.get("/api/tenants/:tenantId/consent-entries", async (req, res) => {
    try {
      const { userId } = req.query;
      const entries = await storage.getConsentEntries(req.params.tenantId, userId as string | undefined);
      res.json(entries);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch consent entries" });
    }
  });

  app.post("/api/tenants/:tenantId/consent-entries", async (req, res) => {
    try {
      const parsed = consentCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const entry = await storage.createConsentEntry({
        tenantId: req.params.tenantId,
        ...parsed.data,
        optedInAt: parsed.data.optedIn ? new Date() : undefined,
      });

      res.status(201).json(entry);
    } catch (error) {
      res.status(500).json({ error: "Failed to create consent entry" });
    }
  });

  app.put("/api/consent-entries/:id", async (req, res) => {
    try {
      const { optedIn } = req.body;
      const updateData: any = { optedIn };
      
      if (optedIn) {
        updateData.optedInAt = new Date();
        updateData.optedOutAt = null;
      } else {
        updateData.optedOutAt = new Date();
      }

      const entry = await storage.updateConsentEntry(req.params.id, updateData);
      if (!entry) return res.status(404).json({ error: "Consent entry not found" });
      res.json(entry);
    } catch (error) {
      res.status(500).json({ error: "Failed to update consent entry" });
    }
  });

  // Notification Events (PHI-safe)
  app.get("/api/tenants/:tenantId/notification-events", async (req, res) => {
    try {
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 100;
      const events = await storage.getNotificationEvents(req.params.tenantId, limit);
      res.json(events);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch notification events" });
    }
  });

  app.post("/api/tenants/:tenantId/notification-events", async (req, res) => {
    try {
      const { recipientId, recipientType, channel, notificationType, relatedEntityType, relatedEntityId } = req.body;

      const event = await storage.createNotificationEvent({
        tenantId: req.params.tenantId,
        recipientId,
        recipientType,
        channel,
        notificationType,
        status: "pending",
        relatedEntityType,
        relatedEntityId,
      });

      res.status(201).json(event);
    } catch (error) {
      res.status(500).json({ error: "Failed to create notification event" });
    }
  });

  // Delegations (EC-REQ-003)
  app.get("/api/tenants/:tenantId/delegations", async (req, res) => {
    try {
      const { guardianId } = req.query;
      const delegations = await storage.getDelegations(req.params.tenantId, guardianId as string | undefined);
      res.json(delegations);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch delegations" });
    }
  });

  app.post("/api/tenants/:tenantId/delegations", async (req, res) => {
    try {
      const { guardianId, dependentId, canBook, canPay, canViewReceipts, grantedBy } = req.body;

      if (!guardianId || !dependentId) {
        return res.status(400).json({ error: "Guardian ID and dependent ID are required" });
      }

      const delegation = await storage.createDelegation({
        tenantId: req.params.tenantId,
        guardianId,
        dependentId,
        canBook: canBook ?? true,
        canPay: canPay ?? true,
        canViewReceipts: canViewReceipts ?? true,
        grantedBy,
      });

      await storage.createAuditEvent({
        tenantId: req.params.tenantId,
        entityType: "delegation",
        entityId: delegation.id,
        eventType: "user.delegation_granted",
        actorId: grantedBy || "system",
        metadata: { channel: "admin", guardianId, dependentId },
      });

      res.status(201).json(delegation);
    } catch (error) {
      res.status(500).json({ error: "Failed to create delegation" });
    }
  });

  app.put("/api/delegations/:id/revoke", async (req, res) => {
    try {
      const delegation = await storage.updateDelegation(req.params.id, {
        revokedAt: new Date(),
      });

      if (!delegation) return res.status(404).json({ error: "Delegation not found" });

      await storage.createAuditEvent({
        tenantId: delegation.tenantId,
        entityType: "delegation",
        entityId: delegation.id,
        eventType: "user.delegation_revoked",
        actorId: req.body.actorId || "system",
        metadata: { channel: "admin", guardianId: delegation.guardianId, dependentId: delegation.dependentId },
      });

      res.json(delegation);
    } catch (error) {
      res.status(500).json({ error: "Failed to revoke delegation" });
    }
  });

  // Booking cancel with policy transparency (FRD-C-REQ-004)
  app.get("/api/bookings/:id", async (req, res) => {
    try {
      const booking = await storage.getBooking(req.params.id);
      if (!booking) return res.status(404).json({ error: "Booking not found" });

      const version = await storage.getOfferingVersion(booking.offeringVersionId);
      res.json({ ...booking, offeringVersion: version });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch booking" });
    }
  });

  app.post("/api/bookings/:id/cancel", async (req, res) => {
    try {
      const booking = await storage.getBooking(req.params.id);
      if (!booking) return res.status(404).json({ error: "Booking not found" });

      if (booking.status === "cancelled") {
        return res.status(400).json({ error: "Booking is already cancelled" });
      }

      const parsed = bookingCancelSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0].message });
      }

      const updatedBooking = await storage.updateBooking(req.params.id, {
        status: "cancelled",
        cancelledAt: new Date(),
        cancelOutcome: parsed.data.cancelOutcome || "none",
        cancelOutcomeReason: parsed.data.cancelOutcomeReason,
        policySourceId: parsed.data.policySourceId,
        policySourceLabel: parsed.data.policySourceLabel || "Site policy",
      });

      await storage.createAuditEvent({
        tenantId: booking.tenantId,
        entityType: "booking",
        entityId: booking.id,
        eventType: "booking.cancelled",
        actorId: req.body.actorId || "system",
        metadata: {
          channel: req.body.channel || "member",
          cancelOutcome: parsed.data.cancelOutcome || "none",
          policySourceLabel: parsed.data.policySourceLabel || "Site policy",
        },
      });

      res.json(updatedBooking);
    } catch (error) {
      res.status(500).json({ error: "Failed to cancel booking" });
    }
  });

  // Member Portal: Get bookings by customer email (FRD-C-REQ-002)
  app.get("/api/tenants/:tenantId/member/bookings", async (req, res) => {
    try {
      const { email } = req.query;
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const bookings = await storage.getBookingsByCustomer(req.params.tenantId, email as string);
      
      const enrichedBookings = await Promise.all(bookings.map(async (booking) => {
        const version = await storage.getOfferingVersion(booking.offeringVersionId);
        return { ...booking, offeringVersion: version };
      }));

      res.json(enrichedBookings);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member bookings" });
    }
  });

  // Member Portal: Get charges/receipts by customer email (FRD-C-REQ-003)
  app.get("/api/tenants/:tenantId/member/receipts", async (req, res) => {
    try {
      const { email } = req.query;
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const allCharges = await storage.getCharges(req.params.tenantId);
      const memberCharges = allCharges.filter(c => c.customerEmail === email && c.status !== "quoted");

      const receipts = await Promise.all(memberCharges.map(async (charge) => {
        const lineItems = await storage.getChargeLineItems(charge.id);
        const adjustments = await storage.getAdjustments(charge.id);
        const refunds = await storage.getRefunds(charge.id);
        return { ...charge, lineItems, adjustments, refunds };
      }));

      res.json(receipts);
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member receipts" });
    }
  });

  // Member Portal: Get memberships and credit balances by customer email (EC-REQ-008)
  // FRD-C-REQ-007: Membership hold/freeze visibility and deterministic eligibility messaging
  app.get("/api/tenants/:tenantId/member/account", async (req, res) => {
    try {
      const { email } = req.query;
      if (!email) {
        return res.status(400).json({ error: "Email is required" });
      }

      const allMemberships = await storage.getMemberships(req.params.tenantId);
      const memberMemberships = allMemberships.filter(m => m.customerEmail === email);

      const creditBalances = await storage.getCreditBalancesByCustomer(req.params.tenantId, email as string);

      const enrichedMemberships = await Promise.all(memberMemberships.map(async (membership) => {
        const version = await storage.getOfferingVersion(membership.offeringVersionId);
        return { ...membership, offeringVersion: version };
      }));

      // FRD-C-REQ-007: Compute canonical eligibility status and message server-side
      // Deterministic messaging - no UI-invented logic allowed
      const eligibility = computeBookingEligibility(enrichedMemberships);

      res.json({ memberships: enrichedMemberships, creditBalances, eligibility });
    } catch (error) {
      res.status(500).json({ error: "Failed to fetch member account" });
    }
  });

  // FRD-C-REQ-007: Compute deterministic eligibility for booking actions
  // Returns canonical status and message derived from membership state
  // Includes all blocking statuses: frozen, past_due, cancelled
  interface EligibilityDetail {
    membershipName: string;
    status: string;
    reasonCode: string;
    message: string;
  }
  
  function computeBookingEligibility(memberships: Array<{ status: string; frozenAt?: Date | null; unfreezeDate?: Date | null; frozenReason?: string | null; pastDueAt?: Date | null; pastDueReason?: string | null; cancelledAt?: Date | null; cancelReason?: string | null; offeringVersion?: { displayName?: string | null; [key: string]: unknown } | null }>) {
    // All blocking statuses that may affect booking eligibility
    const blockedMemberships = memberships.filter(m => 
      m.status === "frozen" || m.status === "past_due" || m.status === "cancelled"
    );
    
    if (blockedMemberships.length === 0) {
      return { eligible: true, message: null, details: [] as EligibilityDetail[] };
    }

    const details: EligibilityDetail[] = blockedMemberships.map(m => {
      const name = m.offeringVersion?.displayName || "Membership";
      
      if (m.status === "frozen") {
        // Only include dates if we have them - safe fallback per FRD
        if (m.frozenAt && m.unfreezeDate) {
          return {
            membershipName: name,
            status: "frozen",
            reasonCode: "MEMBERSHIP_ON_HOLD",
            message: `${name}: On hold from ${new Date(m.frozenAt).toLocaleDateString()} until ${new Date(m.unfreezeDate).toLocaleDateString()}. Booking may be restricted.`,
          };
        } else if (m.frozenAt) {
          return {
            membershipName: name,
            status: "frozen",
            reasonCode: "MEMBERSHIP_ON_HOLD",
            message: `${name}: On hold since ${new Date(m.frozenAt).toLocaleDateString()}. Contact your location for details.`,
          };
        } else {
          // Safe generic fallback when metadata is missing
          return {
            membershipName: name,
            status: "frozen",
            reasonCode: "MEMBERSHIP_STATUS_UNKNOWN",
            message: `${name}: Your membership status may affect booking eligibility. Contact your location for assistance.`,
          };
        }
      }
      
      if (m.status === "past_due") {
        if (m.pastDueAt) {
          return {
            membershipName: name,
            status: "past_due",
            reasonCode: "PAYMENT_PAST_DUE",
            message: `${name}: Payment past due since ${new Date(m.pastDueAt).toLocaleDateString()}. Please update your payment method.`,
          };
        } else {
          // Safe generic fallback when metadata is missing
          return {
            membershipName: name,
            status: "past_due",
            reasonCode: "PAYMENT_STATUS_UNKNOWN",
            message: `${name}: Your account status may affect booking eligibility. Contact your location for assistance.`,
          };
        }
      }

      if (m.status === "cancelled") {
        return {
          membershipName: name,
          status: "cancelled",
          reasonCode: "MEMBERSHIP_CANCELLED",
          message: `${name}: This membership has been cancelled. Booking is not available.`,
        };
      }

      // Fallback for any unknown blocking status
      return {
        membershipName: name,
        status: m.status,
        reasonCode: "MEMBERSHIP_STATUS_UNKNOWN",
        message: `${name}: Your membership status may affect booking eligibility. Contact your location for assistance.`,
      };
    }).filter((d): d is EligibilityDetail => d !== null);

    return {
      eligible: false,
      message: "Your membership status may affect your ability to book. See details below.",
      details,
    };
  }

  // ============================================================================
  // SEED DATA
  // ============================================================================

  app.post("/api/seed", async (req, res) => {
    try {
      // Check if already seeded
      const existingTenants = await storage.getTenants();
      if (existingTenants.length > 0) {
        return res.json({ message: "Data already seeded", tenants: existingTenants });
      }

      // Create two tenants
      const tenant1 = await storage.createTenant({ name: "FitLife Fitness", slug: "fitlife" });
      const tenant2 = await storage.createTenant({ name: "PowerGym Chain", slug: "powergym" });

      // Create business entities
      const entity1 = await storage.createBusinessEntity({ 
        tenantId: tenant1.id, 
        name: "FitLife East Region",
        legalName: "FitLife East LLC",
        taxId: "12-3456789"
      });
      const entity2 = await storage.createBusinessEntity({ 
        tenantId: tenant2.id, 
        name: "PowerGym Metro",
        legalName: "PowerGym Metro Inc",
        taxId: "98-7654321"
      });

      // Create locations
      const loc1 = await storage.createLocation({
        tenantId: tenant1.id,
        businessEntityId: entity1.id,
        name: "Downtown Studio",
        timezone: "America/New_York",
        address: "123 Main St, New York, NY 10001",
      });
      const loc2 = await storage.createLocation({
        tenantId: tenant1.id,
        businessEntityId: entity1.id,
        name: "Uptown Gym",
        timezone: "America/New_York",
        address: "456 Park Ave, New York, NY 10022",
      });
      const loc3 = await storage.createLocation({
        tenantId: tenant2.id,
        businessEntityId: entity2.id,
        name: "Central Branch",
        timezone: "America/Chicago",
        address: "789 Michigan Ave, Chicago, IL 60601",
      });

      // Create users
      await storage.createUser({
        tenantId: tenant1.id,
        email: "admin@fitlife.com",
        name: "Alex Admin",
        role: "company_admin",
        scopeType: "company",
        scopeId: tenant1.id,
      });
      await storage.createUser({
        tenantId: tenant1.id,
        email: "manager@fitlife.com",
        name: "Morgan Manager",
        role: "location_manager",
        scopeType: "location",
        scopeId: loc1.id,
      });
      await storage.createUser({
        tenantId: tenant2.id,
        email: "admin@powergym.com",
        name: "Pat PowerAdmin",
        role: "company_admin",
        scopeType: "company",
        scopeId: tenant2.id,
      });

      // Create categories
      const cat1 = await storage.createCategory({ tenantId: tenant1.id, name: "Group Fitness", description: "Group classes and activities" });
      const cat2 = await storage.createCategory({ tenantId: tenant1.id, name: "Personal Training", description: "One-on-one training sessions" });
      const cat3 = await storage.createCategory({ tenantId: tenant1.id, name: "Memberships", description: "Recurring memberships" });
      const cat4 = await storage.createCategory({ tenantId: tenant1.id, name: "Retail", description: "Products and merchandise" });

      // Create tax categories
      const tax1 = await storage.createTaxCategory({ tenantId: tenant1.id, name: "Standard Rate", rate: "0.0875", description: "Standard sales tax" });
      const tax2 = await storage.createTaxCategory({ tenantId: tenant1.id, name: "Services Tax", rate: "0.0625", description: "Services tax rate" });
      const tax3 = await storage.createTaxCategory({ tenantId: tenant1.id, name: "Tax Exempt", rate: "0", description: "No tax applicable" });

      // Create revenue categories
      const rev1 = await storage.createRevenueCategory({ tenantId: tenant1.id, name: "Class Revenue", glCode: "4100", description: "Revenue from classes" });
      const rev2 = await storage.createRevenueCategory({ tenantId: tenant1.id, name: "Membership Revenue", glCode: "4200", description: "Recurring membership revenue" });
      const rev3 = await storage.createRevenueCategory({ tenantId: tenant1.id, name: "Retail Revenue", glCode: "4300", description: "Product sales" });
      const rev4 = await storage.createRevenueCategory({ tenantId: tenant1.id, name: "Training Revenue", glCode: "4400", description: "Personal training sessions" });

      // Create sample offerings with published versions
      const offering1 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "Yoga Flow",
        description: "Relaxing 60-minute yoga class",
        type: "class",
        status: "draft",
      });
      const version1 = await storage.createOfferingVersion({
        offeringId: offering1.id,
        versionNumber: 1,
        name: "Yoga Flow",
        description: "Relaxing 60-minute yoga class",
        type: "class",
        price: "25.00",
        categoryId: cat1.id,
        taxCategoryId: tax2.id,
        revenueCategoryId: rev1.id,
        channelsEnabled: ["web", "pos", "admin"],
        locationIds: [loc1.id, loc2.id],
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: "seed",
        publishReason: "Initial publish",
      });
      await storage.updateOffering(offering1.id, { status: "published", currentVersionId: version1.id });

      const offering2 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "HIIT Blast",
        description: "High-intensity interval training",
        type: "class",
        status: "draft",
      });
      const version2 = await storage.createOfferingVersion({
        offeringId: offering2.id,
        versionNumber: 1,
        name: "HIIT Blast",
        description: "High-intensity interval training",
        type: "class",
        price: "30.00",
        categoryId: cat1.id,
        taxCategoryId: tax2.id,
        revenueCategoryId: rev1.id,
        channelsEnabled: ["web", "pos", "admin"],
        locationIds: [loc1.id],
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: "seed",
        publishReason: "Initial publish",
      });
      await storage.updateOffering(offering2.id, { status: "published", currentVersionId: version2.id });

      const offering3 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "Personal Training Session",
        description: "One-on-one training with certified trainer",
        type: "appointment",
        status: "draft",
      });
      const version3 = await storage.createOfferingVersion({
        offeringId: offering3.id,
        versionNumber: 1,
        name: "Personal Training Session",
        description: "One-on-one training with certified trainer",
        type: "appointment",
        price: "75.00",
        categoryId: cat2.id,
        taxCategoryId: tax2.id,
        revenueCategoryId: rev4.id,
        channelsEnabled: ["pos", "admin"],
        locationIds: [loc1.id, loc2.id],
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: "seed",
        publishReason: "Initial publish",
      });
      await storage.updateOffering(offering3.id, { status: "published", currentVersionId: version3.id });

      const offering4 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "Monthly Unlimited",
        description: "Unlimited access to all classes",
        type: "membership",
        status: "draft",
      });
      const version4 = await storage.createOfferingVersion({
        offeringId: offering4.id,
        versionNumber: 1,
        name: "Monthly Unlimited",
        description: "Unlimited access to all classes",
        type: "membership",
        price: "149.00",
        categoryId: cat3.id,
        taxCategoryId: tax3.id,
        revenueCategoryId: rev2.id,
        channelsEnabled: ["web", "pos", "admin"],
        locationIds: [loc1.id, loc2.id],
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: "seed",
        publishReason: "Initial publish",
      });
      await storage.updateOffering(offering4.id, { status: "published", currentVersionId: version4.id });

      const offering5 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "10-Class Pack",
        description: "Package of 10 drop-in classes",
        type: "package",
        status: "draft",
      });
      const version5 = await storage.createOfferingVersion({
        offeringId: offering5.id,
        versionNumber: 1,
        name: "10-Class Pack",
        description: "Package of 10 drop-in classes",
        type: "package",
        price: "200.00",
        categoryId: cat1.id,
        taxCategoryId: tax2.id,
        revenueCategoryId: rev1.id,
        channelsEnabled: ["web", "pos", "admin"],
        locationIds: [loc1.id, loc2.id],
        isImmutable: true,
        publishedAt: new Date(),
        publishedBy: "seed",
        publishReason: "Initial publish",
      });
      await storage.updateOffering(offering5.id, { status: "published", currentVersionId: version5.id });

      // Draft offering (not published)
      const offering6 = await storage.createOffering({
        tenantId: tenant1.id,
        name: "Spin Class",
        description: "Indoor cycling class",
        type: "class",
        status: "draft",
      });
      await storage.createOfferingVersion({
        offeringId: offering6.id,
        versionNumber: 1,
        name: "Spin Class",
        description: "Indoor cycling class",
        type: "class",
        price: "28.00",
        channelsEnabled: ["web", "pos"],
        locationIds: [],
      });

      res.json({ 
        message: "Seed data created successfully",
        tenants: [tenant1, tenant2],
        locations: [loc1, loc2, loc3],
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to seed data" });
    }
  });

  // ============ EPIC D SEED DATA ============
  app.post("/api/seed/epic-d", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      if (tenants.length === 0) {
        return res.status(400).json({ error: "Please run main seed first (/api/seed)" });
      }
      
      const tenant1 = tenants[0];
      const locations = await storage.getLocations(tenant1.id);
      const loc1 = locations[0];
      
      // Get a published class offering version for schedules
      const offerings = await storage.getOfferings(tenant1.id);
      const classOffering = offerings.find(o => o.type === "class" && o.status === "published");
      
      if (!classOffering || !classOffering.currentVersionId) {
        return res.status(400).json({ error: "No published class offering found" });
      }
      
      // Create a class schedule
      const schedule1 = await storage.createClassSchedule({
        tenantId: tenant1.id,
        locationId: loc1.id,
        offeringVersionId: classOffering.currentVersionId,
        name: "Morning Yoga",
        description: "Start your day with energizing yoga",
        recurrenceType: "weekly",
        daysOfWeek: [1, 3, 5], // Mon, Wed, Fri
        startTime: "07:00",
        durationMinutes: 60,
        capacity: 20,
        startDate: new Date(),
      });
      
      // Create session instances
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(7, 0, 0, 0);
      const tomorrowEnd = new Date(tomorrow);
      tomorrowEnd.setHours(8, 0, 0, 0);
      
      const instance1 = await storage.createSessionInstance({
        tenantId: tenant1.id,
        scheduleId: schedule1.id,
        locationId: loc1.id,
        offeringVersionId: classOffering.currentVersionId,
        scheduledAt: tomorrow,
        endAt: tomorrowEnd,
        capacity: 20,
        bookedCount: 3,
        status: "scheduled",
      });
      
      // Create bookings first (required for attendance records)
      const booking1 = await storage.createBooking({
        tenantId: tenant1.id,
        locationId: loc1.id,
        offeringVersionId: classOffering.currentVersionId,
        customerEmail: "jane@example.com",
        customerName: "Jane Smith",
        scheduledAt: tomorrow,
        status: "confirmed",
      });
      const booking2 = await storage.createBooking({
        tenantId: tenant1.id,
        locationId: loc1.id,
        offeringVersionId: classOffering.currentVersionId,
        customerEmail: "bob@example.com",
        customerName: "Bob Johnson",
        scheduledAt: tomorrow,
        status: "confirmed",
      });
      const booking3 = await storage.createBooking({
        tenantId: tenant1.id,
        locationId: loc1.id,
        offeringVersionId: classOffering.currentVersionId,
        customerEmail: "alice@example.com",
        customerName: "Alice Williams",
        scheduledAt: tomorrow,
        status: "confirmed",
      });
      
      // Create attendance records
      await storage.createAttendanceRecord({
        tenantId: tenant1.id,
        sessionInstanceId: instance1.id,
        bookingId: booking1.id,
        customerName: "Jane Smith",
        customerEmail: "jane@example.com",
        status: "booked",
      });
      await storage.createAttendanceRecord({
        tenantId: tenant1.id,
        sessionInstanceId: instance1.id,
        bookingId: booking2.id,
        customerName: "Bob Johnson",
        customerEmail: "bob@example.com",
        status: "booked",
      });
      await storage.createAttendanceRecord({
        tenantId: tenant1.id,
        sessionInstanceId: instance1.id,
        bookingId: booking3.id,
        customerName: "Alice Williams",
        customerEmail: "alice@example.com",
        status: "booked",
      });
      
      // Create waitlist entry
      await storage.createWaitlistEntry({
        tenantId: tenant1.id,
        sessionInstanceId: instance1.id,
        customerName: "Charlie Brown",
        customerEmail: "charlie@example.com",
        position: 1,
        status: "waiting",
      });
      
      // Create policy pack
      const policyPack1 = await storage.createPolicyPack({
        tenantId: tenant1.id,
        name: "Standard Cancellation Policy",
        description: "Default cancellation and no-show rules",
        isDefault: true,
      });
      
      // Create policy rules
      await storage.createPolicyRule({
        policyPackId: policyPack1.id,
        ruleType: "late_cancel",
        name: "24-Hour Late Cancel Fee",
        description: "50% fee for cancellations within 24 hours",
        conditionHoursBeforeStart: 24,
        outcomeType: "fee",
        outcomePercentage: "50.00",
        priority: 10,
      });
      await storage.createPolicyRule({
        policyPackId: policyPack1.id,
        ruleType: "no_show",
        name: "No-Show Fee",
        description: "Full charge for no-shows",
        conditionHoursBeforeStart: 0,
        outcomeType: "fee",
        outcomePercentage: "100.00",
        priority: 20,
      });
      
      res.json({
        message: "Epic D seed data created successfully",
        schedule: schedule1,
        instance: instance1,
        policyPack: policyPack1,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to seed Epic D data" });
    }
  });

  // Seed permissions data
  app.post("/api/seed-permissions", async (req, res) => {
    try {
      const tenants = await storage.getTenants();
      if (tenants.length === 0) {
        return res.status(400).json({ error: "No tenants found. Run /api/seed first." });
      }
      
      const tenant = tenants[0];
      const existingPermissions = await storage.getPermissions(tenant.id);
      if (existingPermissions.length > 0) {
        return res.json({ message: "Permissions already seeded", permissions: existingPermissions });
      }
      
      const permissionDefs = [
        { code: "offerings:view", name: "View Offerings", category: "offerings", description: "View offerings catalog" },
        { code: "offerings:create", name: "Create Offerings", category: "offerings", description: "Create new offerings" },
        { code: "offerings:edit", name: "Edit Offerings", category: "offerings", description: "Edit existing offerings" },
        { code: "offerings:publish", name: "Publish Offerings", category: "offerings", description: "Publish offerings to catalog" },
        { code: "offerings:retire", name: "Retire Offerings", category: "offerings", description: "Retire offerings from catalog" },
        { code: "commerce:pos", name: "Access POS", category: "commerce", description: "Access point of sale" },
        { code: "commerce:checkout", name: "Process Checkout", category: "commerce", description: "Process customer checkout" },
        { code: "commerce:refund", name: "Issue Refunds", category: "commerce", description: "Issue refunds to customers" },
        { code: "commerce:closeout", name: "Run Closeout", category: "commerce", description: "Run daily closeout" },
        { code: "members:view", name: "View Members", category: "members", description: "View member profiles" },
        { code: "members:edit", name: "Edit Members", category: "members", description: "Edit member profiles" },
        { code: "members:membership", name: "Manage Memberships", category: "members", description: "Manage member subscriptions" },
        { code: "members:credits", name: "Manage Credits", category: "members", description: "Manage credit packs" },
        { code: "classes:view", name: "View Classes", category: "classes", description: "View class schedules" },
        { code: "classes:schedule", name: "Schedule Classes", category: "classes", description: "Create and edit class schedules" },
        { code: "classes:attendance", name: "Take Attendance", category: "classes", description: "Mark attendance for classes" },
        { code: "classes:roster", name: "Manage Roster", category: "classes", description: "Manage class rosters" },
        { code: "users:view", name: "View Users", category: "users", description: "View staff directory" },
        { code: "users:invite", name: "Invite Users", category: "users", description: "Invite new staff members" },
        { code: "users:roles", name: "Assign Roles", category: "users", description: "Assign roles to users" },
        { code: "users:deactivate", name: "Deactivate Users", category: "users", description: "Deactivate user accounts" },
        { code: "settings:view", name: "View Settings", category: "settings", description: "View system settings" },
        { code: "settings:edit", name: "Edit Settings", category: "settings", description: "Edit system settings" },
        { code: "reports:view", name: "View Reports", category: "reports", description: "View reports and analytics" },
        { code: "reports:export", name: "Export Reports", category: "reports", description: "Export reports to file" },
        { code: "audit:view", name: "View Audit Log", category: "audit", description: "View audit trail" },
        { code: "audit:export", name: "Export Audit Log", category: "audit", description: "Export audit log" },
      ];
      
      const createdPermissions = [];
      for (const perm of permissionDefs) {
        const created = await storage.createPermission({
          tenantId: tenant.id,
          ...perm,
        });
        createdPermissions.push(created);
      }
      
      // Assign default permissions to roles
      const users = await storage.getUsers(tenant.id);
      const adminUser = users.find(u => u.role === "company_admin");
      
      const roleDefaultPermissions: Record<string, string[]> = {
        company_admin: permissionDefs.map(p => p.code),
        location_manager: ["offerings:view", "commerce:pos", "commerce:checkout", "members:view", "members:edit", "classes:view", "classes:schedule", "classes:attendance", "classes:roster", "users:view", "reports:view"],
        finance_admin: ["offerings:view", "commerce:pos", "commerce:checkout", "commerce:refund", "commerce:closeout", "members:view", "reports:view", "reports:export", "audit:view", "audit:export"],
        front_desk: ["offerings:view", "commerce:pos", "commerce:checkout", "members:view", "classes:view", "classes:attendance"],
        instructor: ["offerings:view", "classes:view", "classes:attendance", "classes:roster", "members:view"],
        auditor: ["offerings:view", "members:view", "classes:view", "reports:view", "reports:export", "audit:view", "audit:export"],
      };
      
      for (const [role, permCodes] of Object.entries(roleDefaultPermissions)) {
        for (const code of permCodes) {
          const perm = createdPermissions.find(p => p.code === code);
          if (perm) {
            await storage.createRolePermission({
              tenantId: tenant.id,
              role,
              permissionId: perm.id,
              grantedBy: adminUser?.id,
            });
          }
        }
      }
      
      res.json({
        message: "Permissions seeded successfully",
        permissionsCount: createdPermissions.length,
        rolesConfigured: Object.keys(roleDefaultPermissions).length,
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to seed permissions" });
    }
  });

  // ============ EPIC D: CLASS SCHEDULES (FRD-D-REQ-001) ============
  
  // Get class schedules for a tenant
  app.get("/api/tenants/:tenantId/class-schedules", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const { locationId } = req.query;
      const schedules = await storage.getClassSchedules(tenantId, locationId as string | undefined);
      res.json(schedules);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch class schedules" });
    }
  });

  // Get a specific class schedule
  app.get("/api/class-schedules/:id", async (req, res) => {
    try {
      const schedule = await storage.getClassSchedule(req.params.id);
      if (!schedule) return res.status(404).json({ error: "Class schedule not found" });
      res.json(schedule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch class schedule" });
    }
  });

  // Create a new class schedule
  app.post("/api/tenants/:tenantId/class-schedules", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = classScheduleCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const schedule = await storage.createClassSchedule({ 
        ...parsed.data, 
        tenantId,
        startDate: new Date(parsed.data.startDate),
        endDate: parsed.data.endDate ? new Date(parsed.data.endDate) : undefined,
      });
      res.status(201).json(schedule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create class schedule" });
    }
  });

  // Update a class schedule
  app.put("/api/class-schedules/:id", async (req, res) => {
    try {
      const schedule = await storage.updateClassSchedule(req.params.id, req.body);
      if (!schedule) return res.status(404).json({ error: "Class schedule not found" });
      res.json(schedule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update class schedule" });
    }
  });

  // ============ EPIC D: SESSION INSTANCES ============
  
  // Get session instances for a tenant
  app.get("/api/tenants/:tenantId/session-instances", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const { scheduleId, startDate, endDate } = req.query;
      const instances = await storage.getSessionInstances(
        tenantId,
        scheduleId as string | undefined,
        startDate ? new Date(startDate as string) : undefined,
        endDate ? new Date(endDate as string) : undefined
      );
      res.json(instances);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch session instances" });
    }
  });

  // Get a specific session instance
  app.get("/api/session-instances/:id", async (req, res) => {
    try {
      const instance = await storage.getSessionInstance(req.params.id);
      if (!instance) return res.status(404).json({ error: "Session instance not found" });
      res.json(instance);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch session instance" });
    }
  });

  // Create a session instance
  app.post("/api/tenants/:tenantId/session-instances", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = sessionInstanceCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const instance = await storage.createSessionInstance({ 
        ...parsed.data, 
        tenantId, 
        scheduledAt: new Date(parsed.data.scheduledAt),
        endAt: new Date(parsed.data.endAt),
      });
      res.status(201).json(instance);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create session instance" });
    }
  });

  // Update a session instance
  app.put("/api/session-instances/:id", async (req, res) => {
    try {
      const instance = await storage.updateSessionInstance(req.params.id, req.body);
      if (!instance) return res.status(404).json({ error: "Session instance not found" });
      res.json(instance);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update session instance" });
    }
  });

  // ============ EPIC D: ATTENDANCE RECORDS (ED-REQ-004) ============
  
  // Get attendance records for a session
  app.get("/api/session-instances/:sessionInstanceId/attendance", async (req, res) => {
    try {
      const records = await storage.getAttendanceRecords(req.params.sessionInstanceId);
      res.json(records);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch attendance records" });
    }
  });

  // Create attendance record
  app.post("/api/tenants/:tenantId/session-instances/:sessionInstanceId/attendance", async (req, res) => {
    try {
      const { tenantId, sessionInstanceId } = req.params;
      const parsed = attendanceRecordCreateSchema.safeParse({ ...req.body, sessionInstanceId });
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const record = await storage.createAttendanceRecord({ ...parsed.data, tenantId });
      res.status(201).json(record);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create attendance record" });
    }
  });

  // Update attendance record (check-in, mark no-show)
  app.put("/api/attendance-records/:id", async (req, res) => {
    try {
      const data: any = { ...req.body };
      if (data.checkedInAt) data.checkedInAt = new Date(data.checkedInAt);
      if (data.markedNoShowAt) data.markedNoShowAt = new Date(data.markedNoShowAt);
      const record = await storage.updateAttendanceRecord(req.params.id, data);
      if (!record) return res.status(404).json({ error: "Attendance record not found" });
      res.json(record);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update attendance record" });
    }
  });

  // ============ EPIC D: STAFF AVAILABILITY (ED-REQ-007) ============
  
  // Get staff availability for a tenant
  app.get("/api/tenants/:tenantId/staff-availability", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const { userId } = req.query;
      const availability = await storage.getStaffAvailability(tenantId, userId as string | undefined);
      res.json(availability);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch staff availability" });
    }
  });

  // Create staff availability
  app.post("/api/tenants/:tenantId/staff-availability", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = staffAvailabilityCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const availability = await storage.createStaffAvailability({ 
        ...parsed.data, 
        tenantId,
        specificDate: parsed.data.specificDate ? new Date(parsed.data.specificDate) : undefined,
      });
      res.status(201).json(availability);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create staff availability" });
    }
  });

  // Update staff availability
  app.put("/api/staff-availability/:id", async (req, res) => {
    try {
      const availability = await storage.updateStaffAvailability(req.params.id, req.body);
      if (!availability) return res.status(404).json({ error: "Staff availability not found" });
      res.json(availability);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update staff availability" });
    }
  });

  // Delete staff availability
  app.delete("/api/staff-availability/:id", async (req, res) => {
    try {
      await storage.deleteStaffAvailability(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to delete staff availability" });
    }
  });

  // ============ EPIC D: WAITLIST ENTRIES (ED-REQ-005) ============
  
  // Get waitlist for a session
  app.get("/api/session-instances/:sessionInstanceId/waitlist", async (req, res) => {
    try {
      const entries = await storage.getWaitlistEntries(req.params.sessionInstanceId);
      res.json(entries);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch waitlist entries" });
    }
  });

  // Add to waitlist
  app.post("/api/tenants/:tenantId/session-instances/:sessionInstanceId/waitlist", async (req, res) => {
    try {
      const { tenantId, sessionInstanceId } = req.params;
      const parsed = waitlistEntryCreateSchema.safeParse({ ...req.body, sessionInstanceId });
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const entry = await storage.createWaitlistEntry({ ...parsed.data, tenantId });
      res.status(201).json(entry);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to add to waitlist" });
    }
  });

  // Update waitlist entry
  app.put("/api/waitlist-entries/:id", async (req, res) => {
    try {
      const entry = await storage.updateWaitlistEntry(req.params.id, req.body);
      if (!entry) return res.status(404).json({ error: "Waitlist entry not found" });
      res.json(entry);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update waitlist entry" });
    }
  });

  // ============ EPIC D: POLICY PACKS (FRD-D-REQ-003) ============
  
  // Get policy packs for a tenant
  app.get("/api/tenants/:tenantId/policy-packs", async (req, res) => {
    try {
      const packs = await storage.getPolicyPacks(req.params.tenantId);
      res.json(packs);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy packs" });
    }
  });

  // Get a specific policy pack
  app.get("/api/policy-packs/:id", async (req, res) => {
    try {
      const pack = await storage.getPolicyPack(req.params.id);
      if (!pack) return res.status(404).json({ error: "Policy pack not found" });
      res.json(pack);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy pack" });
    }
  });

  // Create a policy pack
  app.post("/api/tenants/:tenantId/policy-packs", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = policyPackCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const pack = await storage.createPolicyPack({ ...parsed.data, tenantId });
      res.status(201).json(pack);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create policy pack" });
    }
  });

  // Update a policy pack
  app.put("/api/policy-packs/:id", async (req, res) => {
    try {
      const pack = await storage.updatePolicyPack(req.params.id, req.body);
      if (!pack) return res.status(404).json({ error: "Policy pack not found" });
      res.json(pack);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update policy pack" });
    }
  });

  // ============ EPIC D: POLICY RULES ============
  
  // Get all policy rules for a tenant
  app.get("/api/tenants/:tenantId/policy-rules", async (req, res) => {
    try {
      const rules = await storage.getPolicyRulesByTenant(req.params.tenantId);
      res.json(rules);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy rules" });
    }
  });

  // Create policy rule for tenant
  app.post("/api/tenants/:tenantId/policy-rules", async (req, res) => {
    try {
      const parsed = policyRuleCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const rule = await storage.createPolicyRule(parsed.data);
      res.status(201).json(rule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create policy rule" });
    }
  });

  // Get rules for a policy pack
  app.get("/api/policy-packs/:policyPackId/rules", async (req, res) => {
    try {
      const rules = await storage.getPolicyRules(req.params.policyPackId);
      res.json(rules);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy rules" });
    }
  });

  // Create a policy rule
  app.post("/api/policy-packs/:policyPackId/rules", async (req, res) => {
    try {
      const parsed = policyRuleCreateSchema.safeParse({ ...req.body, policyPackId: req.params.policyPackId });
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const rule = await storage.createPolicyRule(parsed.data);
      res.status(201).json(rule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create policy rule" });
    }
  });

  // Update a policy rule
  app.put("/api/policy-rules/:id", async (req, res) => {
    try {
      const rule = await storage.updatePolicyRule(req.params.id, req.body);
      if (!rule) return res.status(404).json({ error: "Policy rule not found" });
      res.json(rule);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update policy rule" });
    }
  });

  // Delete a policy rule
  app.delete("/api/policy-rules/:id", async (req, res) => {
    try {
      await storage.deletePolicyRule(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to delete policy rule" });
    }
  });

  // ============ EPIC D: POLICY ATTACHMENTS ============
  
  // Get policy attachments for a tenant
  app.get("/api/tenants/:tenantId/policy-attachments", async (req, res) => {
    try {
      const { scopeType, scopeId } = req.query;
      const attachments = await storage.getPolicyAttachments(req.params.tenantId, scopeType as string | undefined, scopeId as string | undefined);
      res.json(attachments);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy attachments" });
    }
  });

  // Create a policy attachment
  app.post("/api/tenants/:tenantId/policy-attachments", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = policyAttachmentCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const attachment = await storage.createPolicyAttachment({ ...parsed.data, tenantId });
      res.status(201).json(attachment);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create policy attachment" });
    }
  });

  // Delete a policy attachment
  app.delete("/api/policy-attachments/:id", async (req, res) => {
    try {
      await storage.deletePolicyAttachment(req.params.id);
      res.status(204).send();
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to delete policy attachment" });
    }
  });

  // ============ EPIC D: POLICY OUTCOMES (FRD-D-REQ-004) ============
  
  // Get policy outcomes for a tenant
  app.get("/api/tenants/:tenantId/policy-outcomes", async (req, res) => {
    try {
      const { bookingId } = req.query;
      const outcomes = await storage.getPolicyOutcomes(req.params.tenantId, bookingId as string | undefined);
      res.json(outcomes);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy outcomes" });
    }
  });

  // ============ EPIC D: POLICY EXCEPTIONS (FRD-D-REQ-005) ============
  
  // Get policy exceptions for a tenant
  app.get("/api/tenants/:tenantId/policy-exceptions", async (req, res) => {
    try {
      const exceptions = await storage.getPolicyExceptions(req.params.tenantId);
      res.json(exceptions);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy exceptions" });
    }
  });

  // Get a specific policy exception
  app.get("/api/policy-exceptions/:id", async (req, res) => {
    try {
      const exception = await storage.getPolicyException(req.params.id);
      if (!exception) return res.status(404).json({ error: "Policy exception not found" });
      res.json(exception);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to fetch policy exception" });
    }
  });

  // Create a policy exception request
  app.post("/api/tenants/:tenantId/policy-exceptions", async (req, res) => {
    try {
      const { tenantId } = req.params;
      const parsed = policyExceptionCreateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Validation failed", issues: parsed.error.issues });
      }
      const exception = await storage.createPolicyException({ ...parsed.data, tenantId });
      res.status(201).json(exception);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to create policy exception" });
    }
  });

  // Approve/deny a policy exception
  app.put("/api/policy-exceptions/:id", async (req, res) => {
    try {
      const exception = await storage.updatePolicyException(req.params.id, req.body);
      if (!exception) return res.status(404).json({ error: "Policy exception not found" });
      res.json(exception);
    } catch (error) {
      console.error(error);
      res.status(500).json({ error: "Failed to update policy exception" });
    }
  });

  return httpServer;
}
