# CodeConvert.net

CodeConvert publishes an English directory of browser-based conversion, formatting and text tools. Python and Jinja render a complete HTML file for every page. Navigation links, instructions, examples, metadata and structured data are present in the first response. TypeScript and React provide the interactive workspaces, pins, theme and analytics preferences.

## Development

Use Python 3.10+ and Node 24.11+ (24.x). From the repository root:

```sh
python3 -m venv .venv
. .venv/bin/activate
python3 -m pip install -r requirements.txt
npm ci
npm run build:verified
npm start
```

The local preview serves `dist/` at http://127.0.0.1:3000. Repeat `npm run build` after editing. Netlify publishes that same directory. Page requests go directly to the CDN. A small edge handler maintains permanent redirects for legacy paths, mixed case, trailing slashes and HTML extensions.

## Project structure

- `sitegen/build.py` and `sitegen/templates/` generate documents, metadata, robots.txt, sitemap.xml and routing rules.
- `sitegen/catalog.tsx` exports the existing registry, operation data and server-rendered interactive controls during the build.
- `sitegen/browser.tsx` attaches behavior to those controls. Workspace and heavy processor bundles load separately.
- `lib/`, `components/` and `data/` contain the processors, interactive components, editorial content and accepted examples.
- `public/` contains static assets, example documents and fonts.

The canonical origin defaults to `https://codeconvert.net`. The optional build variables `SITE_URL` and `GA_MEASUREMENT_ID` override the public configuration. Previous public environment variable names remain supported. Analytics requires visitor opt-in.

## Adding Programmatic SEO Content

Public tools use an entry in `data/compact-tool-guides.json` or a longer guide in `data/tools/<slug>.json`. Keep one source per slug. Compact guides have a description, instructions, a specific question and answer, and the date of the last substantive change.

1. Register the workspace in the tool catalog.
2. Verify the tool with executable examples or browser fixtures and add its guide.
3. For an equivalent workspace, specify its preferred URL in `lib/tool-capabilities.ts`. The sitemap includes the preferred page.
4. Run `npm run build:verified` to check the guides, metadata, canonical links and sitemap together.


See [operations and recovery](docs/operations.md) for deployment and rollback.
