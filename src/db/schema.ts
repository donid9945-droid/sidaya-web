import {
  boolean,
  doublePrecision,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";

export const complaints = pgTable("complaints", {
  id: serial("id").primaryKey(),
  ticketCode: varchar("ticket_code", { length: 32 }).notNull().unique(),
  category: varchar("category", { length: 64 }).notNull(),
  title: varchar("title", { length: 180 }).notNull(),
  description: text("description").notNull(),
  reporterName: varchar("reporter_name", { length: 120 }).notNull(),
  reporterPhone: varchar("reporter_phone", { length: 32 }),
  isAnonymous: boolean("is_anonymous").notNull().default(false),
  locationText: varchar("location_text", { length: 255 }).notNull(),
  latitude: doublePrecision("latitude"),
  longitude: doublePrecision("longitude"),
  photoData: text("photo_data"),
  photoMime: varchar("photo_mime", { length: 32 }),
  status: varchar("status", { length: 32 }).notNull().default("Menunggu"),
  officialResponse: text("official_response"),
  isPublic: boolean("is_public").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const complaintLogs = pgTable("complaint_logs", {
  id: serial("id").primaryKey(),
  complaintId: integer("complaint_id")
    .notNull()
    .references(() => complaints.id, { onDelete: "cascade" }),
  status: varchar("status", { length: 32 }).notNull(),
  note: text("note").notNull(),
  actor: varchar("actor", { length: 100 }).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const emergencyContacts = pgTable("emergency_contacts", {
  id: serial("id").primaryKey(),
  name: varchar("name", { length: 120 }).notNull(),
  roleLabel: varchar("role_label", { length: 120 }).notNull(),
  category: varchar("category", { length: 64 }).notNull(),
  phoneDisplay: varchar("phone_display", { length: 32 }).notNull(),
  whatsappNumber: varchar("whatsapp_number", { length: 32 }).notNull(),
  whatsappTemplate: text("whatsapp_template").notNull(),
  operatingHours: varchar("operating_hours", { length: 80 }).notNull(),
  description: text("description"),
  priorityOrder: integer("priority_order").notNull().default(10),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const admins = pgTable("admins", {
  id: serial("id").primaryKey(),
  username: varchar("username", { length: 64 }).notNull().unique(),
  displayName: varchar("display_name", { length: 120 }).notNull(),
  passwordHash: text("password_hash").notNull(),
  role: varchar("role", { length: 32 }).notNull().default("superadmin"),
  assignedCategory: varchar("assigned_category", { length: 64 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export type Complaint = typeof complaints.$inferSelect;
export type ComplaintLog = typeof complaintLogs.$inferSelect;
export type EmergencyContact = typeof emergencyContacts.$inferSelect;
export type AdminUser = typeof admins.$inferSelect;
