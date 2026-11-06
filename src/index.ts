
import { ownsPath } from "webutils/router";
import { errorPage, reply } from "webutils";

import { routerApi, routerHtml } from "./context";
import "./pages";
import "./apis";

export const X_OPTIONS = {
  // urls
	BASE_URL: "https://jcbphotograph.com/",
	BASE_WWW_URL: "https://www.jcbphotograph.com/",
  S3_BUCKET_URL: "https://s3.jcbphotograph.com/",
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
  PHOTO_JAHA: "/images/jarah.jpeg",
  PHOTO_FAVICON: "/images/favicon.png",
  PHOTO_FAVICON_APPLE: "/images/favicon-apple.png",
	PHOTO_HOMEPAGE: "/images/homepage.jpeg",
};

export default {
	async fetch(req, env, ctx) {
		// First router that has a route for this path wins. Unmatched paths go to the
		// HTML router, so they get the HTML 404 page.
		const api = !ownsPath(routerHtml, req) && ownsPath(routerApi, req);
		try {
			return await (api ? routerApi : routerHtml).fetch(req, env, ctx);
		} catch (err) {
			console.error(err);
			if (api) return reply("Internal server error", 500);
			try {
				return errorPage(500, req);
			} catch (err2) {
				console.error(err2);
				return new Response("Internal server error", { status: 500 });
			}
		}
	},
} satisfies ExportedHandler<Env>;
