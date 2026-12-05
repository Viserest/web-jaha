
import { sql } from "drizzle-orm";
import * as s from "drizzle-orm/sqlite-core";

/*
 * Admin system
 */

export enum Role {
  Writer = 10,
	SuperAdmin = 6340,
}

const roleIds = Object.values(Role).filter(
  (value): value is number => typeof value === "number",
);

export const admins = s.sqliteTable(
	"admins",
	{
		// ids
		id: s.blob("id", { mode: "buffer" })
			.primaryKey()
			.notNull(),

		// details
		email: s.text("email").notNull(),
		password: s.text("password").notNull(),
		role: s.int("role").$type<Role>().notNull(),

		// timestamps
		createdAt: s.int("created_at", { mode: "timestamp" })
			.notNull()
			.default(sql`(unixepoch())`),
		accessedAt: s.int("accessed_at", { mode: "timestamp" }),
		updatedAt: s.int("updated_at", { mode: "timestamp" }),
		deletedAt: s.int("deleted_at", { mode: "timestamp" }),
	},
	(t) => [
		// indexes
		s.uniqueIndex("admins_email_unique")
			.on(t.email)
			.where(sql`${t.deletedAt} IS NULL`),
		// length check
		s.check("admins_id_length", sql`length(${t.id}) = 16`),
		// insert check
		s.check("admins_role_check",
			sql`${t.role} IN (${sql.raw(roleIds.join(", "))})`),
		s.check("admins_email_lowercase", sql`${t.email} = lower(${t.email})`),
	]
);
export type Admin = typeof admins.$inferSelect;

export const sessions = s.sqliteTable(
	"sessions",
	{
		// ids
		id: s.blob("id", { mode: "buffer" })
			.primaryKey()
			.notNull(),
		adminId: s.blob("user_id", { mode: "buffer" })
			.notNull()
			.references(() => admins.id, { onDelete: "cascade" }),
		ipAddress: s.text("ip_addr"),

		// timestamps
		createdAt: s.int("created_at", { mode: "timestamp" })
			.notNull()
			.default(sql`(unixepoch())`),
		expiresAt: s.int("expires_at", { mode: "timestamp" })
			.notNull(),
	},
	(t) => [
		// indexes
		s.index("sessions_admin_id_idx").on(t.adminId),
		s.index("sessions_expires_at_idx").on(t.expiresAt),
		// length check
		s.check("sessions_id_length", sql`length(${t.id}) = 16`),
		s.check("sessions_admin_id_length", sql`length(${t.adminId}) = 16`),
	],
);
export type Session = typeof sessions.$inferSelect;

/*
 * Album system
 */

export const albums = s.sqliteTable(
  "albums",
  {
    // ids
    id: s.blob("id", { mode: "buffer" })
      .primaryKey()
      .notNull(),

    // details
    code: s.text("code").notNull(),
    name: s.text("name").notNull(),

    // timestamps
    createdAt: s.int("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    accessedAt: s.int("accessed_at", { mode: "timestamp" }),
    updatedAt: s.int("updated_at", { mode: "timestamp" }),
    deletedAt: s.int("deleted_at", { mode: "timestamp" }),
  },
  (t) => [
    // length check
    s.check("albums_id_length", sql`length(${t.id}) = 16`),
    s.check("albums_code_length", sql`length(${t.code}) = 6`),
  ],
);
export type Album = typeof albums.$inferSelect;

// this table should match all entries in r2 bucket
export const images = s.sqliteTable(
	"images",
	{
		// ids
		id: s.blob("id", { mode: "buffer" })
			.primaryKey()
			.notNull(),
    albumId: s.blob("album_id", { mode: "buffer" })
			.references(() => albums.id, { onDelete: "set null" }),

		// details
		size: s.int("size").notNull(),
		hash: s.text("hash").notNull(),

		// timestamps
		createdAt: s.int("created_at", { mode: "timestamp" })
			.notNull()
			.default(sql`(unixepoch())`),
		accessedAt: s.int("accessed_at", { mode: "timestamp" }),
		updatedAt: s.int("updated_at", { mode: "timestamp" }),
		deletedAt: s.int("deleted_at", { mode: "timestamp" }),
	},
	(t) => [
		// indexes
		s.index("images_album_id_idx").on(t.albumId),
		s.unique("images_hash_idx").on(t.hash),
		// length check
		s.check("images_id_length", sql`length(${t.id}) = 16`),
		s.check("images_album_id_length", sql`length(${t.albumId}) = 16`),
		// insert check
		s.check("images_size_check", sql`${t.size} >= 0`),
		// TODO: validate hash length
	],
);
export type Image = typeof images.$inferSelect;

/*
 * Booking system
 */

export enum SessionType {
  Regular = 0, // regular
  Ultimate = 1, // ultimate
  Events = 2, // events
  Families = 3, // families
  Seniors = 4, // seniors
}
const sessionTypes = Object.values(SessionType).filter(
  (value): value is number => typeof value === "number",
);

export const bookings = s.sqliteTable(
  "bookings",
  {
    // ids
    id: s.blob("id", { mode: "buffer" })
      .primaryKey()
      .notNull(),

    // details
    sessionType: s.text("session_type")
      .$type<SessionType>()
      .notNull(),
    sessionDate: s.int("session_date", { mode: "timestamp" })
      .notNull(),
    name: s.text("name").notNull(),
    phone: s.text("phone").notNull(),
    email: s.text("email").notNull(),
    comment: s.text("comment").notNull(),

    // timestamps
    createdAt: s.int("created_at", { mode: "timestamp" })
      .notNull()
      .default(sql`(unixepoch())`),
    accessedAt: s.int("accessed_at", { mode: "timestamp" }),
    updatedAt: s.int("updated_at", { mode: "timestamp" }),
    deletedAt: s.int("deleted_at", { mode: "timestamp" }),
  },
  (t) => [
    // length check
    s.check("bookings_id_length", sql`length(${t.id}) = 16`),
    // insert check
		s.check("bookings_session_type_check",
			sql`${t.sessionType} IN (${sql.raw(sessionTypes.join(", "))})`),
  ],
);
export type Booking = typeof bookings.$inferSelect;
