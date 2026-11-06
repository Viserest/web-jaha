
import * as d from "drizzle-orm";
import { defineForm, hashPassword, isEmail, reply, Uuid, verifyPassword } from "webutils";

import { handler, RequestDb, routerApi, setAdmin, setDb } from "./context";
import * as schema from "./schema";
import { adminOnly, checkRole } from "./utils";
import { X_OPTIONS } from "./index";

export const adminsHandler = handler(routerApi, "/api/v1/admins", {
  table: schema.admins,
  list: {
    before: [setAdmin, adminOnly],
    message: "Found admins",
  },
  create: {},
  read: {},
  update: {},
  delete: {},
});

export const sessionsHandler = handler(routerApi, "/api/v1/sessions", {
  table: schema.sessions,
  list: {
    before: [setAdmin, adminOnly],
    message: "Found sessions",
  },
  // login is alias of create
  create: null,
  read: {
    before: [setAdmin, adminOnly],
    message: "Found session",
  },
  update: null,
  delete: {
    before: [setAdmin, adminOnly],
    soft: false,
    message: "Deleted session",
  },
});
// create
export const loginForm = defineForm({
  href: "/api/v1/sessions",
  method: "POST",
  fields: {
    email: { type: "email", placeholder: "Email" },
    password: { type: "password", placeholder: "Password" },
  },
});
routerApi.post<RequestDb>(loginForm.href, setDb, async (req, env, ctx) => {
	const result2 = await loginForm.parseRequest(req);
	if (!result2.ok) return reply(result2.error, 400);

	const { email, password } = result2.value;

	const normalizedEmail = email.trim().toLowerCase();
	if (!isEmail(normalizedEmail)) {
		return reply("Invalid email", 400);
	}

	// Bound hashing work and avoid silently truncating passwords.
	if (new TextEncoder().encode(password).byteLength > 1024) {
		return reply("Password is too long", 400);
	}

	// get admin
	const admin = await req.db
		.select({ ...d.getTableColumns(schema.admins) })
		.from(schema.admins)
		.where(d.and(
			d.eq(schema.admins.email, normalizedEmail),
			d.isNull(schema.admins.deletedAt),
		))
		.limit(1)
		.get();
	if (!admin) return reply("Invalid email or password", 401);

	const DUMMY_HASH = await hashPassword("dummy-password-for-timing");

	const result = await verifyPassword(password, admin?.password ?? DUMMY_HASH);
	if (!admin?.password || !result) return reply("Invalid email or password", 401);

	// create session
	const session = await req.db
		.insert(schema.sessions)
		.values({
			id: Buffer.from(Uuid.randomv4().toBytes()),
			adminId: admin.id,
			expiresAt: new Date(Date.now() + X_OPTIONS.SESSION_COOKIE_EXPIRE * 1000),
		})
		.returning()
		.get();

	const res = reply("Logging in...", 200, {
		location: "/admin",
	});
	res.headers.append("Set-Cookie",
		X_OPTIONS.SESSION_COOKIE_NAME + "=" +
		Uuid.fromBytes(session.id).toString() +
		"; Path=/; HttpOnly; Secure; SameSite=Lax");
	return res;
});

export const albumsHandler = handler(routerApi, "/api/v1/albums", {
  table: schema.albums,
  list: {},
  create: {},
  read: {},
  update: {},
  delete: {},
});
// read by code
export const albumForm = defineForm({
  href: "/api/v1/albums",
  method: "GET",
  fields: {
    code: { type: "text", placeholder: "Album Code" }
  },
});
routerApi.get(albumForm.href, async (req, env, ctx) => {
  const result = await albumForm.parseRequest(req);
  if (!result.ok) return reply(result.error, 400);

  const { code } = result.value;

  if (code.length !== 6) return reply("Invalid required field, code. Too long or too short.", 400);
});

export const imagesHandler = handler(routerApi, "/api/v1/images", {
  table: schema.images,
  list: {},
  create: {
    before: [setAdmin, adminOnly],
		handler: async (req, env, ctx) => {
			if (!checkRole(req.user, schema.Role.SuperAdmin)) {
				return reply("Unauthorized", 403);
			}

			// Content type
			const contentTypeHeader = req.headers.get("content-type");
			const contentType = contentTypeHeader?.split(";", 1)[0].trim().toLowerCase();

			if (!contentType || !/^image\/[a-z0-9.+-]+$/.test(contentType)) {
				return reply("Content-Type must be an image MIME type", 415);
			}

			// Content length
			const lengthHeader = req.headers.get("content-length");
			if (!lengthHeader || !/^\d+$/.test(lengthHeader)) {
				return reply("A valid Content-Length header is required", 400);
			}

			const expectedSize = Number(lengthHeader);
			const maxSize = 4 * 1024 * 1024;

			if (!Number.isSafeInteger(expectedSize)) {
				return reply("Invalid Content-Length", 400);
			}
			if (expectedSize === 0) {
				return reply("File must not be empty", 400);
			}
			if (expectedSize >= maxSize) {
				return reply("File must be less than 4 MB", 413);
			}
			if (!req.body) {
				return reply("Request body is required", 400);
			}

			// Read with a limit so a body larger than the declared size can't consume
			// unbounded memory.
			const reader = req.body.getReader();
			const chunks: Uint8Array[] = [];
			let size = 0;

			try {
				while (true) {
					const { done, value } = await reader.read();
					if (done) break;
					if (!value) continue;

					size += value.byteLength;
					if (size >= maxSize) {
						await reader.cancel();
						return reply("File must be less than 4 MB", 413);
					}
					if (size > expectedSize) {
						await reader.cancel();
						return reply("Content-Length does not match the request body", 400);
					}

					chunks.push(value);
				}
			} finally {
				reader.releaseLock();
			}

			if (size === 0) {
				return reply("File must not be empty", 400);
			}
			if (size !== expectedSize) {
				return reply("Content-Length does not match the request body", 400);
			}

			const bytes = new Uint8Array(size);
			let offset = 0;
			for (const chunk of chunks) {
				bytes.set(chunk, offset);
				offset += chunk.byteLength;
			}

			// hash
			const digest = await crypto.subtle.digest("SHA-256", bytes);
			const hash = Array.from(new Uint8Array(digest), byte =>
				byte.toString(16).padStart(2, "0"),
			).join("");

			// scope, can be null
			const scope = Array.isArray(req.query["scope"])
				? req.query["scope"].join(" ")
				: req.query["scope"];

			// add to r2 bucket
			const id = Uuid.randomv4();
			await env.IMAGES.put(id.toString(), bytes, {
				httpMetadata: { contentType },
			});

			// add to d1 table
			const result = await req.db
				.insert(schema.images)
				.values({
					id: id.toBytes(),
					userId: Uuid.fromBytes(req.user.id).toBytes(),
					size,
					hash,
					scope,
				})
				.run();
			if (!result.success) return reply("Error uploading file", 500);

			return reply("Uploaded file", 201);
		},
	},
	read: {
		before: [setAdmin, adminOnly],
		message: "Found file",
	},
	update: null,
	delete: {
		before: [setAdmin, adminOnly],
		handler: async (req, env, ctx) => {
			if (!checkRole(req.user, schema.Role.SuperAdmin)) {
				return reply("Unauthorized", 403);
			}

			let id;
			try {
				id = Uuid.fromString(req.params["id"]);
			} catch {
				return reply("Invalid required param, id", 400);
			}

			// delete from r2
			await env.IMAGES.delete(id.toString());

			// delete from d1
			const result = await req.db
				.delete(schema.images)
				.where(d.eq(
					schema.images.id,
					Buffer.from(id.toBytes()),
				))
				.run();
			if (!result.success) return reply("Error deleting file", 500);

			return reply("Deleted file", 200);
		},
	},
});

export const bookingsHandler = handler(routerApi, "/api/v1/bookings", {
  table: schema.bookings,
  list: {},
  create: {},
  read: {},
  update: {},
  delete: {},
});
