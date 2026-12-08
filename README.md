# Outrender Blank

A Next.js App Router core for a site or slide deck. Sites start with the released dropdown header and compact link footer built in. The placement registry starts empty. The shared core includes project design tokens, localized routes, light and dark themes, SEO routes, Markdown articles, media preparation and slide PDF export.

## Build with Outrender MCP

Connect your agent to `https://api.outrender.net/v1/mcp` and sign in to [Outrender Kit](https://kit.outrender.net/). Ask it to list projects, select the project for this workspace and read its design revision. For new work, call `get_starter` with that project, revision and either `sites` or `slides`. Write its files into an empty directory. If you cloned this repository, copy the returned project binding, generated title registry, starter marker and brand tools into the clone.

Plan the page or deck structure. Search the catalogue and fetch a component and all its versioned files before placing it. Sites include `sites-header-compact` and `sites-footer-compact` in the shared layout. Place page content in the registry and pass localized chrome inputs through `componentProps` using the respective component IDs. Place one layout per slide for a presentation. Apply the project's tokens and translate content and navigation for each selected locale. Use stable placement instance names so retries update the same position.

Slides receive a shared upper index and project lockup. The starter derives the number from the placement order on the current route. For backgrounds, use `white` (the default), `black` (neutral dark), `surface` (secondary neutral), `primary`, `accent` or `image`. These use the same project colour roles as site sections. White, surface and image follow the active colour scheme. The black role stays dark and uses the project's neutral ink for that scheme. Primary and accent use their configured foregrounds. Check these brand pairs and real image crops for contrast before exporting.

Custom slide routes can render `SlideFrame` with `background`, `number` (the 1-based rendered position), an optional `className` for layout and export, and `image` for an image background. The frame supplies the field, image scrim, section text colours, index and lockup. Each block keeps its own lower axes. The derived primary tint and shade are design tokens for use inside components.

Catalogue slides use the frame-relative type scale and text spacing in `src/app/slide-type.css`. Supporting text follows the frame palette and keeps the configured foreground on brand and image backgrounds. Existing decks can merge this stylesheet and its `core.css` import through MCP Doctor.

Keep every versioned catalogue file byte-for-byte identical to its release. The placement command verifies the source hashes returned by MCP, and the build verifies them again. Put localized inputs in `src/app/component-props.ts` using the block's documented interface. If the block cannot express the requested content, choose another catalogue block. A user who explicitly asks to change a specific section can authorize a separate project-owned copy. Keep the catalogue release and its placement record intact until the custom copy is ready.

`npm ci` installs the core dependencies. Add component dependencies as you install each block. Run `npm run build` and verify the site or deck in the browser.

## Site review before publication

Keep the complete catalogue structure, including headings, descriptions, media and interactive controls. Use the original first section to introduce the offer and the visitor's next action. Use the requested number of substantive sections. Place the FAQ after the offer, examples and actions unless the user asks for a different order. Choose galleries or sliders where they help visitors make a decision, with named image slots until assets arrive. Choose Fly app and process names using the conventions of existing apps in the same organization.

Run `node scripts/verify-components.mjs`, build the site and run `node scripts/review-site.mjs <candidate-url> <review.json>`. Use separate reviews for header legibility on the actual first section and all header states, complete localization, pixel comparison to the exact release with matching inputs and design settings, and an independent marketing assessment of each section. Include mobile and desktop, both themes, and all configured locales. Withhold publication while any check or its evidence is missing. The Starter's AGENTS.md documents the review manifest.

## Local content and publishing

- The default starter serves English at `/`, Russian at `/ru`, Arabic at `/ar` and Chinese at `/zh`. A project binding can choose its own locales and default route.
- Put a Markdown article at `content/blog/<BCP-47 tag>/<slug>.md`, for example `content/blog/ru-RU/welcome.md`. Start it with an H1. Language editions use the same slug when they represent the same article. Visit `/blog` or the localized equivalent.
- Generate WebP images with `npm run images -- <source>`. Generate WebM, H.264 MP4 and two poster resolutions with `npm run video -- <source>`. The utilities require WebP tooling and FFmpeg respectively. `ViewportVideo` from `src/components` plays muted, inline video while it is visible and respects reduced motion.
- The starter includes Outrender icons, a web manifest and home posters. After syncing the project design, update `scripts/og-titles.json` and run the `scripts/brand-assets.mjs` tool returned by MCP to replace them.
- To export a running slide deck, install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to an existing Chrome executable. Run `npm run pdf -- http://localhost:3000 slides.pdf`.

## Deploy

Use the repository as a Next.js project in Vercel. For Netlify, copy `deploy/netlify/netlify.toml` to the root. For Fly.io, copy `deploy/fly/Dockerfile`, `deploy/fly/fly.toml` and `deploy/fly/dockerignore` to the root and name the last file `.dockerignore`. Set the Fly app name and run `fly deploy --remote-only --ha=false`. The template suspends its machine when idle and starts it on a request.

Set the publishing origin in the selected project's Meta settings or override it with the server environment variable `SITE_URL`. For CI, run `npm ci` and `npm run build` on Node 22. Catalogue components are distributed separately through Outrender MCP under the [Outrender component licence](https://kit.outrender.net/licenses).
