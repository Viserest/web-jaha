
import * as d from "drizzle-orm";

import * as schema from "./schema";
import { Db, RequestAdmin } from "./context";

export const checkRole = (admin: schema.Admin, role: schema.Role) =>
	admin && admin.role === role;

export const adminOnly = (req: RequestAdmin) =>
	checkRole(req.user, schema.Role.SuperAdmin);

// cron job stuff
export async function purgeExpiredSessions(db: Db) {
	await db.delete(schema.sessions)
		.where(d.lt(schema.sessions.expiresAt, d.sql`unixepoch()`));
}
