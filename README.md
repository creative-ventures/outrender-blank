# Outrender Blank

A Next.js App Router core for a site or slide deck. It starts with an empty placement registry and no catalogue components or demo content. The shared core includes project design tokens, localized routes, light and dark themes, SEO routes, Markdown articles, media preparation and slide PDF export.

## Build with Outrender MCP

Connect your agent to `https://api.outrender.net/v1/mcp` and sign in to [Outrender Kit](https://kit.outrender.net/). Ask it to list projects, select the project for this workspace and read its design revision. For new work, call `get_starter` with that project, revision and either `sites` or `slides`. Write its files into an empty directory. If you cloned this repository, copy the returned project binding, generated title registry, starter marker and brand tools into the clone.

Plan the page or deck structure. Search the catalogue and fetch a component and all its versioned files before placing it. Sites use `sites-header-wide` and `sites-footer-wide` by default, both fetched from MCP. Place the content between the header and footer. Place one layout per slide for a presentation. Apply the project's tokens and translate content and navigation for each selected locale. Use stable placement instance names so retries update the same position.

`npm ci` installs the core dependencies. Add component dependencies as you install each block. Run `npm run build` and verify the site or deck in the browser.

## Local content and publishing

- The default locale is at `/`. Extra locales use their URL prefix, such as `/en` if Russian is the default.
- Put a Markdown article at `content/blog/<BCP-47 tag>/<slug>.md`, for example `content/blog/ru-RU/welcome.md`. Start it with an H1. Language editions use the same slug when they represent the same article. Visit `/blog` or the localized equivalent.
- Generate WebP images with `npm run images -- <source>`. Generate WebM, H.264 MP4 and two poster resolutions with `npm run video -- <source>`. The utilities require WebP tooling and FFmpeg respectively. `ViewportVideo` from `src/components` plays muted, inline video while it is visible and respects reduced motion.
- Use the brand-asset tools returned by MCP to generate icons, a manifest and local Open Graph images. Edit `scripts/og-titles.json` for localized titles and routes.
- To export a running slide deck, install Chromium with `npx playwright-core install chromium` or set `CHROME_PATH` to an existing Chrome executable. Run `npm run pdf -- http://localhost:3000 slides.pdf`.

## Deploy

Use the repository as a Next.js project in Vercel. For Netlify, copy `deploy/netlify/netlify.toml` to the root. For Fly.io, copy `deploy/fly/Dockerfile`, `deploy/fly/fly.toml` and `deploy/fly/dockerignore` to the root and name the last file `.dockerignore`. Set the Fly app name and run `fly deploy --remote-only --ha=false`. The template suspends its machine when idle and starts it on a request.

Set the publishing origin in the selected project's Meta settings or override it with the server environment variable `SITE_URL`. For CI, run `npm ci` and `npm run build` on Node 22. Catalogue components are distributed separately through Outrender MCP under the [Outrender component licence](https://kit.outrender.net/licenses).
