import { eq, and, desc } from "drizzle-orm";
import { db } from "./db";
import {
  tenants, businessEntities, locations, users, categories, taxCategories, revenueCategories,
  offerings, offeringVersions, auditEvents, charges, chargeLineItems, adjustments, refunds, bookings,
  type Tenant, type BusinessEntity, type Location, type User, type Category, type TaxCategory, type RevenueCategory,
  type Offering, type OfferingVersion, type AuditEvent, type Charge, type ChargeLineItem, type Adjustment, type Refund, type Booking,
  type InsertTenant, type InsertBusinessEntity, type InsertLocation, type InsertUser, type InsertCategory, type InsertTaxCategory, type InsertRevenueCategory,
  type InsertOffering, type InsertOfferingVersion, type InsertAuditEvent, type InsertCharge, type InsertChargeLineItem, type InsertAdjustment, type InsertRefund, type InsertBooking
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

  // Users
  getUsers(tenantId: string): Promise<User[]>;
  getUser(id: string): Promise<User | undefined>;
  createUser(data: InsertUser): Promise<User>;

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
    return db.select().from(users).where(eq(users.tenantId, tenantId));
  }

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async createUser(data: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(data).returning();
    return user;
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
}

export const storage = new DatabaseStorage();
