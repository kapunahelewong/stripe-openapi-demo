# Stripe API Explorer

A statically generated API reference site built by parsing Stripe's public [OpenAPI spec](https://github.com/stripe/openapi) at build time. There is no backend and no Stripe SDK involved. The site downloads Stripe's real `spec3.json`, walks the raw JSON (paths, parameters, `$ref` schemas, unions), and renders it as plain static HTML deployed to GitHub Pages.

This project exists as a portfolio piece to demonstrate parsing and rendering a real, large, heavily cross-referenced OpenAPI spec from scratch, without relying on a viewer library like Swagger UI or Redoc.

## How it works

### 1. Fetching the spec

[`scripts/fetch-spec.mjs`](scripts/fetch-spec.mjs) downloads Stripe's public OpenAPI spec from GitHub into `data/spec.json` (gitignored, regenerated on every build). It skips the download if the file already exists, so local development does not re-fetch an 8MB file on every run. This script runs automatically before `dev` and `build` via the `predev`/`prebuild` npm scripts.

### 2. Parsing the spec

[`lib/spec.ts`](lib/spec.ts) is the core parser:

- Reads `data/spec.json` from disk. This only works at build time, never in the browser.
- Filters Stripe's 400+ paths down to a curated set of resources (`customers`, `payment_intents`, `charges`, `invoices`, `products`) so the generated site stays small.
- Flattens each path's HTTP methods into normalized `Endpoint` objects (method, path, summary, parameters, request schema, response schema).
- `resolveSchema()` resolves Stripe's `$ref` chains into a plain tree for rendering. Stripe's schemas reference each other constantly (a Customer links to a Card, which links back to a Customer, and so on), so recursion depth is capped to keep the build from hanging on circular references.

[`lib/markdown.ts`](lib/markdown.ts) handles a quirk in Stripe's spec: operation-level descriptions are real HTML, but individual field and parameter descriptions use a small hand-written markdown subset (`` `code` `` spans and `[text](url)` links). This module converts that subset to safe HTML.

### 3. Rendering the pages

Built with the Next.js App Router, entirely statically generated via `generateStaticParams`:

- [`app/page.tsx`](app/page.tsx): home page, lists the curated resources with endpoint counts.
- [`app/resources/[resource]/page.tsx`](app/resources/%5Bresource%5D/page.tsx): lists every endpoint in a resource, e.g. `/resources/customers`.
- [`app/resources/[resource]/[operationId]/page.tsx`](app/resources/%5Bresource%5D/%5BoperationId%5D/page.tsx): one page per endpoint, showing path and query parameters, request body schema, and response schema.

Because every resource and operation ID is enumerated ahead of time, Next.js pre-renders all of these routes as static HTML at build time. Nothing is fetched or computed in the visitor's browser.

Shared components:

- [`components/MethodBadge.tsx`](components/MethodBadge.tsx): the colored GET/POST/DELETE badge.
- [`components/SchemaTree.tsx`](components/SchemaTree.tsx): recursively renders a resolved schema as a table, including nested objects, arrays, and `anyOf`/`oneOf` unions.

### 4. Static export and deployment

[`next.config.ts`](next.config.ts) sets `output: "export"`, so `next build` emits plain files into `out/` instead of requiring a Node server. It also computes a `basePath` automatically from the `GITHUB_REPOSITORY` environment variable, so the site works correctly whether it is deployed as a GitHub Pages project site or a user site.

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds and publishes the site to GitHub Pages on every push to `main`, using the official `actions/deploy-pages` action.

## Getting started

```bash
npm install
npm run dev
```

This runs `fetch-spec` automatically (downloading Stripe's spec on first run) and starts the dev server at [http://localhost:3000](http://localhost:3000).

To produce the static site locally:

```bash
npm run build
```

The output goes to `out/`.

## Deploying to GitHub Pages

1. Push this repository to GitHub.
2. In the repository settings, under Pages, set the source to "GitHub Actions."
3. Push to `main`. The workflow in `.github/workflows/deploy.yml` builds and deploys automatically.

If the repository is a project site (anything other than `<username>.github.io`), the site will be served from `https://<username>.github.io/<repo-name>/`. The `basePath` in `next.config.ts` handles this automatically during CI builds.
