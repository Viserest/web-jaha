
import { AutoRouter, IRequest, RequestHandler } from "itty-router";
import * as d from "drizzle-orm";
import { drizzle, DrizzleD1Database } from "drizzle-orm/d1";
import { getCookie, reply, Uuid } from "webutils";

import * as schema from "./schema";
import { router as pagesRouter} from "./pages";
import { router as apisRouter } from "./apis";

export const X_OPTIONS = {
  // urls
	BASE_URL: "https://jcbphotograph.com/",
	BASE_WWW_URL: "https://www.jcbphotograph.com/",
	S3_BUCKET_URL: "https://s3.jcbphotograph.com/",
  FORM_SCRIPT_URL: "/js/form.browser.mjs",
  // config
	SESSION_COOKIE_NAME: "session_id",
  SESSION_COOKIE_EXPIRE: 6 * 60 * 60, // 6hrs
  // information
  EMAIL: "jarahelizabeth@gmail.com",
  PHONE: "785-342-7777",
  TITLE: "JCB Photography | Seniors, Families, Weddings, Sports, Engagements",
  DESCRIPTION: "I'm a Salina native with 15 years of photography experience. " +
    "I work for the local newspaper and stay busy raising my three young children with my husband, Luke.",
	// photos
  PHOTO_FAVICON: "/images/favicon.png",
  PHOTO_FAVICON_APPLE: "/images/favicon-apple.png",
  PHOTO_JAHA: "/images/jarah.jpeg",
	PHOTO_HOMEPAGE: "/images/homepage.jpeg",
};

export interface Bindings {
	DB: D1Database,
	IMAGES: R2Bucket,
}
export type Args = [Bindings, ExecutionContext];
export type AnyArgs = [...Args, ...rest: any[]];
export type Db = DrizzleD1Database<typeof schema>;

export type RequestBase = IRequest;
/** After setDb: `db` is guaranteed. */
export type RequestDb = RequestBase & {
	db: Db;
}
/** After setAdmin: `db` and `admin` are both guaranteed. */
export type RequestAdmin = RequestDb & {
	admin: schema.Admin;
}

/**  Attaches req.db */
export function setDb<A extends AnyArgs = Args>(): RequestHandler<RequestBase, A> {
	return (req, ...args) => {
		req.db ??= drizzle(args[0].DB);
	};
}

export type OnError<A extends AnyArgs = Args> = (
	req: RequestBase,
	...args: A
) => Response | Promise<Response>;

/**  Attaches req.db and req.admin */
export function setAdmin<A extends AnyArgs = Args>(
	onError: OnError<A> = () => reply("Unauthorized", 401),
): RequestHandler<RequestBase, A> {
	return async (req, ...args) => {
		req.db ??= drizzle(args[0].DB);

		// Get session id
		const cookie = getCookie(req.headers, X_OPTIONS.SESSION_COOKIE_NAME);
		if (!cookie.d.ok) return onError(req, ...args);

		// Convert to uuid
		const idSession = Uuid.fromString(cookie.d.value);
		if (!idSession.d.ok) return onError(req, ...args);

		// Get admin
		const result = await req.db
			.select({ ...d.getTableColumns(schema.admins) })
			.from(schema.admins)
			.innerJoin(schema.sessions, d.eq(schema.admins.id, schema.sessions.adminId))
			.where(d.eq(
				schema.sessions.id,
				Buffer.from(idSession.d.value.toBytes()),
			))
			.limit(1)
			.get();
		if (!result) return onError(req, ...args);

		req.admin = result;
	};
}

const router = AutoRouter<RequestBase, AnyArgs>();
router.all("*", pagesRouter.fetch);
router.all("*", apisRouter.fetch);

export default {
	...router,
} satisfies ExportedHandler<Env>;
