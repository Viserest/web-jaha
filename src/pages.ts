
import { html } from "itty-router";
import { getTableColumns } from "drizzle-orm";
import * as d from "drizzle-orm";
import { Element, form, Node, tag, Uuid } from "webutils";
import { createRouterHtml } from "webutils/router";

import * as schema from "./schema";
import { albumForm, loginForm } from "./apis";
import { AnyArgs, Db, RequestBase, setAdmin, setDb, X_OPTIONS } from "./index";

export const router = createRouterHtml<RequestBase, AnyArgs>();

function Page(...children: Node[]): Response {
  return html("<!DOCTYPE html>" + tag("html", { "lang": "en-us" },
    tag("head", {},
      // page config
      tag("meta", { "charset": "utf-8" }),
      tag("link", { "name": "viewport", "content": "width=device-width, initial-scale=1" }),
      tag("link", { "rel": "canonical", "href": X_OPTIONS.BASE_URL }),
      tag("link", {
				"rel": "icon",
				"type": "image/png",
				"sizes": "32x32",
				"href": X_OPTIONS.PHOTO_FAVICON,
			}),
			tag("link", {
				"rel": "apple-touch-icon",
				"sizes": "180x180",
				"href": X_OPTIONS.PHOTO_FAVICON_APPLE,
			}),
			// social sharing
      tag("title", {}, X_OPTIONS.TITLE),
      tag("meta", { "name": "description", "content": X_OPTIONS.DESCRIPTION }),
			tag("meta", { "property": "og:title", "content": X_OPTIONS.TITLE }),
      tag("meta", { "property": "og:description", "content": X_OPTIONS.DESCRIPTION }),
      tag("meta", { "property": "og:url", "content": X_OPTIONS.BASE_URL }),
			tag("meta", { "property": "og:type", "content": "website" }),
      // stylesheets
			tag("link", { "rel": "stylesheet", "href": "/css/normalize.css" }),
			tag("link", { "rel": "stylesheet", "href": "/css/skeleton.css" }),
			tag("link", { "rel": "stylesheet", "href": "/css/style.css" }),
			tag("link", { "rel": "stylesheet", "href": "https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400&display=swap" }),
		),
    tag("body", {},
			// Navbar
			tag("div", { "id": "navbar" },
				tag("a", { "href": "/" }, "HOME"),
        tag("a", { "href": "/portfolio" }, "PORTFOLIO"),
        tag("h1", {}, "JCB Photography"),
        tag("a", { "href": "/contact" }, "CONTACT"),
				tag("a", { "href": "/album" }, "VIEW ALBUM"),
      ),
			// Main content
      tag("div", { "id": "entry_wrapper" },
        tag("div", { "id": "entry" },
          ...children,
        ),
      ),
			// Footer
			tag("div", { "id": "footer" },
        tag("h3", {}, "JCB Photography"),
        tag("p", {},
					"&copy; ",
          tag("script", {}, "document.write(new Date().getFullYear())"),
					" : JCB Photography",
				),
        tag("p", {}, "Website built by Seth Cooper"),
			),
		),
	));
}

async function getImages(db: Db, name: string): Promise<Element> {
  const images = await db
    .select({ ...getTableColumns(schema.images) })
    .from(schema.images)
    .innerJoin(
      schema.albums,
      d.eq(schema.images.albumId, schema.albums.id),
    )
    .where(d.eq(schema.albums.name, name))
    .all();

  return tag("div", { "class": "row" },
    (images.length === 0)
      ? tag("div", { "class": "photos" },
        ...images.map((image) => {
          const id = Uuid.fromBytes(image.id).toString();
          return tag("img", { "src": X_OPTIONS.S3_BUCKET_URL + id });
        }))
      : tag("p", {}, "Nothing found"),
  );
}

router.get("/", setDb(), async (req, env, ctx) => {
  return Page(
    await getImages(req.db, "homepage"),
		tag("div", { "class": "row" },
			tag("div", { "class": "five columns offset-by-one" },
        tag("img", { "class": "u-full-width", "src": X_OPTIONS.PHOTO_JAHA }),
			),
      tag("div", { "class": "five columns u-text-center" },
        tag("h3", {}, "Hello, I'm Jarah Byron"),
        tag("p", {}, X_OPTIONS.DESCRIPTION),
        tag("p", {}, "Email Me! " + X_OPTIONS.EMAIL),
        tag("p", {}, "Call Me! " + X_OPTIONS.PHONE),
			),
    ),
    tag("hr", {}),
		tag("div", { "class": "row u-text-center" },
			tag("div", { "class": "one-half column" },
        tag("img", { "src": X_OPTIONS.PHOTO_HOMEPAGE }),
			),
			tag("div", { "class": "one-half column" },
				tag("h5", {}, "VIEW MORE OF MY PORTFOLIO HERE"),
				tag("a", { "class": "button", "href": "/portfolio" }, "PORTFOLIO"),
			),
		),
    tag("hr", {}),
		tag("div", { "class": "row u-text-center" },
			tag("div", { "class": "one-half column" },
				tag("h5", {}, "LIKE WHAT YOU SEE?"),
				tag("a", { "class": "button", "href": "/contact" }, "BOOK NEW"),
			),
			tag("div", { "class": "one-half column" },
        tag("h5", {}, "HAVE SOME QUESTIONS?"),
        tag("a", { "class": "button", "href": "/contact" }, "CONTACT ME"),
			),
		),
	);
});

router.get("/portfolio", setDb(), async (req, env, ctx) => {
  return Page(
    await getImages(req.db, "portfolio"),
	);
});

router.get("/contact", async (req, env, ctx) => {
	return Page(
	  tag("div", { "class": "row" },
		  tag("div", { "class": "five columns offset-by-one" },
          tag("img", { "class": "u-full-width", "src": X_OPTIONS.PHOTO_JAHA }),
		  ),
      tag("div", { "class": "five columns u-text-center" },
        tag("h3", {}, "Hello, I'm Jarah Byron"),
        tag("p", {}, X_OPTIONS.DESCRIPTION),
        tag("p", {}, "Email Me! " + X_OPTIONS.EMAIL),
        tag("p", {}, "Call Me! " + X_OPTIONS.PHONE),
      ),
    ),
    tag("hr", {}),
		tag("div", { "id": "contact_form", "class": "row eight offset-by-two columns" },
			tag("h4", {}, "Book Now"),
			form({
				script_src: X_OPTIONS.FORM_SCRIPT_URL,
				href: "/api/v1/bookings",
				method: "POST",
				submit: { text: "Book" },
			},
        tag("div", { "class": "row" },
					tag("p", {}, "* Choose Session Type"),
					((a) => tag("table", { "class": "u-full-width" },
            ...a.map((b) => tag("tr", {},
							tag("td", {}, b[0]),
							tag("td", {}, b[1]),
							tag("td", {}, b[2]),
							tag("td", {}, b[3]),
              tag("td", {}, tag("input", {
								"type": "radio",
								"name": "sessionType",
								"value": b[4],
							})),
						)),
					))([
						["Families", "1 hour", "20 edited photos", "$200", "family"],
						["HS Seniors", "30 minutes", "10 edited photos", "$100", "seniors"],
						["Regular", "1 hour", "20 edited photos", "$200", "regular"],
						["Ultimate", "2 hours", "50 edited photos", "$500", "ultimate"],
						["Events", "1 hour", "20 edited photos", "$200", "events"],
					]),
				),
				tag("div", { "class": "row" },
					tag("div", { "class": "one-half column" },
						tag("span", {}, "* Name"),
            tag("input", {
              "type": "text",
              "class": "u-full-width",
              "name": "name",
              "placeholder": "John Handcock",
            }),
					),
					tag("div", { "class": "one-half column" },
						tag("span", {}, "* Phone Number"),
            tag("input", {
              "type": "tel",
              "class": "u-full-width",
              "name": "phone",
              "placeholder": "123-456-7890",
            }),
					),
				),
				tag("div", { "class": "row" },
					tag("div", { "class": "one-half column" },
						tag("span", {}, "* Email Address"),
            tag("input", {
              "type": "email",
              "class": "u-full-width",
              "name": "email",
              "placeholder": "john@example.com",
            }),
					),
					tag("div", { "class": "one-half column" },
						tag("span", {}, "* Date of Session"),
            tag("input", {
              "type": "date",
              "class": "u-full-width",
							"name": "sessionDate",
              "value": new Date().getFullYear() + "-" +
                (new Date().getMonth() + 1).toString().padStart(2, "0") + "-" +
                (new Date().getDate()).toString().padStart(2, "0"),
						}),
					),
				),
				tag("div", { "class": "row" },
					tag("div", { "class": "one-half column" },
						tag("span", {}, "* Send a Comment"),
            tag("textarea", {
              "class": "u-full-width",
              "style": "height: 200px; resize: none;",
              "name": "comment",
            }),
					),
				),
			),
		),
	);
});

router.get("/album", setDb(), async (req, env, ctx) => {
	const r = (message_text?: string) => Page(
    tag("h3", { "class": "u-text-center" }, "Open Album"),
    tag("p", { "class": "u-text-center" }, "Use the album code given to you to open up your photos!"),
		albumForm.render(X_OPTIONS.FORM_SCRIPT_URL, {})
      .attributeAppend({ "class": "one-half offset-by-three column" }),
	);

	// Get id
	const idRaw = req.query.id;
  if (!idRaw) return r();
	if (Array.isArray(idRaw)) return r("Can only open one album at a time");

	let idUuid = Uuid.fromString(id);
	if (!idUuid.d.ok) return r();
  const idBuf = Buffer.from(idUuid.d.value.toBytes());

  const album = await req.db
    .select({ ...getTableColumns(schema.albums) })
    .from(schema.albums)
    .where(d.eq(
      schema.albums.id,
      idBuf,
    ))
    .limit(1)
    .get();
  if (!album) return r("Invalid album code");

  const images = await req.db
    .select({ ...getTableColumns(schema.images) })
    .from(schema.images)
    .where(d.eq(
      schema.images.albumId,
      idBuf,
    ))
    .all();
  if (!images || images.length === 0) return r("No images found");

  return Page(
    tag("h4", {}, album.name),
    ...images.map(key => tag("img", { "src": X_OPTIONS.S3_BUCKET_URL + key })),
	);
});

router.get(
  "/admin",
  setAdmin((req, env, ctx) => Page(
     tag("div", { "class": "row" },
       loginForm
				 .render(X_OPTIONS.FORM_SCRIPT_URL, {})
         .attributeAppend({ "class": "one-half column offset-by-three" }),
		),
	)),
  async (req, env, ctx) => {
    return Page(
      tag("div", { "class": "row" },
        tag("p", {}, "Logged in as: " + req.admin.email),
      ),
    );
  }
);
