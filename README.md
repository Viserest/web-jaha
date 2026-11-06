
# JCB Photography

https://jcbphotograph.com

Website using:
- Cloudflare Workers
  - https://developers.cloudflare.com/workers/
- R2 Buckets
  - https://developers.cloudflare.com/r2/
- D1 Database
  - https://developers.cloudflare.com/d1/

## Webpages

| Page       | Link         |
| ---------- | ------------ |
| Home       | `/`          |
| Portfolio  | `/portfolio` |
| Contact    | `/contact`   |
| View Album | `/album`     |
| Admin      | `/admin`     |

### Apis

#### Version 1

|                 | Method | Link                             | Params |
| --------------- | ------ | -------------------------------- | ------ |

## Running

```
npm run dev               Run locally
npm run start             Run locally
npm run deploy            Deploy to Cloudflare
npm run test              Run tests
npm run cf-typegen        Regenerate worker types
npm run drizzle-gen       Regenerate sql migrations
```

## Project Tree

```
src/          Website typescript code
  index.ts    Configurations as X_OPTIONS
  context.ts  Types, variables, and created routers
  pages.ts    All pages, public and private
  apis.ts     All apis, public and private
tests/*       Website tests before publishing
static/*      Static content like css and javascript
migrations/*  Sql statements for Cloudflare D1 Database
```
