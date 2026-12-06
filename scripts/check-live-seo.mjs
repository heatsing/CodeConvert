import { canonicalToolSlug, getToolCapability } from "../lib/tool-capabilities.ts";
const baseUrl = (process.env.SEO_BASE_URL || "http://127.0.0.1:3000").replace(/\/$/, "");

function values(xml, tag) {
  return [...xml.matchAll(new RegExp(`<${tag}>([^<]+)</${tag}>`, "g"))].map((match) => match[1]);
}

const sitemapResponse = await fetch(`${baseUrl}/sitemap.xml`);
if (!sitemapResponse.ok) throw new Error(`Sitemap returned ${sitemapResponse.status}.`);
const sitemap = await sitemapResponse.text();
const urls = values(sitemap, "loc").filter((url) => !url.match(/\.(png|jpg|jpeg|webp|svg)$/i));
const failures = [];
const titles = new Map();
const descriptions = new Map();

for (const canonicalUrl of urls) {
  const url = new URL(canonicalUrl);
  if (url.pathname !== "/" && !getToolCapability(url.pathname).indexable) failures.push(`${url.pathname}: sitemap lists an unaccepted tool`);
  const response = await fetch(`${baseUrl}${url.pathname}`, { redirect: "manual" });
  const html = await response.text();
  const title = html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "";
  const description = html.match(/<meta name="description" content="([^"]*)"/i)?.[1] ?? "";
  const canonical = html.match(/<link rel="canonical" href="([^"]*)"/i)?.[1] ?? "";
  const h1Count = (html.match(/<h1(?:\s|>)/gi) ?? []).length;
  const robots = html.match(/<meta name="robots" content="([^"]*)"/i)?.[1] ?? "";

  if (response.status !== 200) failures.push(`${url.pathname}: expected 200, received ${response.status}`);
  if (html.includes("/_next/") || !html.includes('type="module" src="/assets/')) failures.push(`${url.pathname}: expected the static build and its browser module`);
  if (url.pathname !== "/" && (!html.includes('id="workspace"') || !html.includes('tool-documentation'))) failures.push(`${url.pathname}: missing prerendered workspace or guide`);
  if (!html.trim()) failures.push(`${url.pathname}: empty HTML`);
  if (h1Count !== 1) failures.push(`${url.pathname}: expected one H1, found ${h1Count}`);
  if (canonical !== canonicalUrl) failures.push(`${url.pathname}: canonical ${canonical || "missing"} does not match sitemap URL`);
  if (robots.toLowerCase().includes("noindex")) failures.push(`${url.pathname}: sitemap page is noindex`);
  const schemaTypes = new Set(
    [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
      .map(([, data]) => JSON.parse(data)["@type"])
  );
  const required = url.pathname === "/" ? ["WebSite", "ItemList"] : ["SoftwareApplication", "BreadcrumbList"];
  for (const type of required) {
    if (!schemaTypes.has(type)) failures.push(`${url.pathname}: ${type} JSON-LD missing`);
  }
  if (!/^ +<nav id="tool-navigation"/m.test(html) || !/^ +<main\b/m.test(html) || !/^ +<footer\b/m.test(html)) {
    failures.push(`${url.pathname}: expected separate, indented navigation, main and footer`);
  }
  if (!title) failures.push(`${url.pathname}: title missing`);
  if (!description) failures.push(`${url.pathname}: description missing`);

  if (titles.has(title)) failures.push(`${url.pathname}: duplicate title also used by ${titles.get(title)}`);
  else titles.set(title, url.pathname);
  if (descriptions.has(description)) failures.push(`${url.pathname}: duplicate description also used by ${descriptions.get(description)}`);
  else descriptions.set(description, url.pathname);
}

const ghostChecks = [
  "/image-to-text-converter",
  "/json-formatter-and-minifier",
  "/html-formatter-minifier-and-beautifier",
  "/constructor",
  "/__proto__",
  "/tools/constructor",
  "/tools/__proto__",
  "/online-tools/constructor",
  "/online-tools/__proto__"
];
for (const pathname of ghostChecks) {
  const response = await fetch(`${baseUrl}${pathname}`, { redirect: "manual" });
  if (response.status !== 404) failures.push(`${pathname}: unknown or retired URL should return 404, received ${response.status}`);
}

const codelf = await fetch(`${baseUrl}/codelf`, { redirect: "manual" });
if (codelf.status !== 200) failures.push(`/codelf: expected 200, received ${codelf.status}`);

const homeResponse = await fetch(baseUrl);
const homepage = await homeResponse.text();
const homepageIds = new Set([...homepage.matchAll(/\bid="([^"]+)"/g)].map((match) => match[1]));
if (!homeResponse.ok) failures.push(`/: expected 200, received ${homeResponse.status}`);

for (const url of urls) {
  const path = new URL(url).pathname;
  const html = path === "/" ? homepage : await (await fetch(new URL(path, baseUrl))).text();
  for (const match of html.matchAll(/<a\b[^>]*href="\/#([^"]+)"/g)) {
    if (!homepageIds.has(match[1])) failures.push(`${path}: broken category link /#${match[1]}`);
  }
}
const homepageLinks = [...homepage.matchAll(/<a\b[^>]*href="(\/[^"#?]+)"/g)].map((match) => match[1]);
for (const path of new Set(homepageLinks)) {
  if (["/privacy-policy", "/terms-of-service", "/sitemap.xml"].includes(path)) continue;
  if (!getToolCapability(path).discoverable) failures.push(`${path}: unaccepted tool appears on homepage`);
  const response = await fetch(new URL(path, baseUrl), { redirect: "manual" });
  if (!response.ok) failures.push(`${path}: homepage link returned ${response.status}`);
  const slug = path.slice(1);
  const preferred = new URL("/" + canonicalToolSlug(slug), "https://codeconvert.net").href;
  if (canonicalToolSlug(slug) !== slug) {
    const html = await response.text();
    if (!html.includes(`rel="canonical" href="${preferred}"`) || !urls.includes(preferred)) failures.push(`${path}: preferred URL must be canonical and in sitemap`);
    if (urls.includes("https://codeconvert.net" + path) || /<meta name="(?:robots|googlebot)" content="[^"]*noindex/.test(html)) failures.push(`${path}: duplicate URL must consolidate on its preferred page`);
  } else {
    if (!urls.includes(preferred)) failures.push(`${path}: public primary tool is missing from sitemap`);
    await response.body?.cancel();
  }
}
const mixedCase = await fetch(new URL("/JSON-Formatter?test=one&test=two", baseUrl), { redirect: "manual" });
if (mixedCase.status !== 308 || new URL(mixedCase.headers.get("location") || "/", baseUrl).href !== baseUrl + "/json-formatter?test=one&test=two") failures.push("Mixed-case tool URLs must redirect permanently and preserve query values.");
const jsonToolRedirect = await fetch(new URL("/json-to-xml", baseUrl), { redirect: "manual" });
if (jsonToolRedirect.status !== 308 || jsonToolRedirect.headers.get("location") !== "/json-to-any?format=xml") failures.push("/json-to-xml: expected a permanent redirect to JSON to Any in XML mode.");
const base64Redirect = await fetch(new URL("/base64-to-json", baseUrl), { redirect: "manual" });
if (base64Redirect.status !== 308 || base64Redirect.headers.get("location") !== "/base64-encode?mode=decode-json") failures.push("/base64-to-json: expected a permanent redirect to the Base64 JSON mode.");
const morseRedirect = await fetch(new URL("/morse-decode", baseUrl), { redirect: "manual" });
if (morseRedirect.status !== 308 || morseRedirect.headers.get("location") !== "/morse-code-decoder") failures.push("/morse-decode: expected a permanent redirect to /morse-code-decoder.");
const directoryRedirect = await fetch(new URL("/all-tools", baseUrl), { redirect: "manual" });
if (directoryRedirect.status !== 308 || directoryRedirect.headers.get("location") !== "/") failures.push("/all-tools: expected a permanent redirect to /.");
for (const path of ["/code-converter", "/code-generator", "/css-minifier", "/sql-formatter", "/regex-generator", "/css-to-inline", "/python-to-rust-converter"]) {
  const response = await fetch(`${baseUrl}${path}`);
  const html = await response.text();
  if (response.status !== 200) failures.push(`${path}: existing URL must remain available`);
  if (!/<meta name="robots" content="[^"]*noindex/.test(html)) failures.push(`${path}: limited/unavailable page must be noindex`);
  if (urls.some((url) => new URL(url).pathname === path)) failures.push(`${path}: limited/unavailable page must not be in sitemap`);
}

if (failures.length) {
  failures.forEach((failure) => console.error(`Error: ${failure}`));
  process.exit(1);
}

console.log(`Validated ${urls.length} sitemap pages.`);
console.log("All sitemap pages return 200 with one H1, self-canonical metadata, indexable robots, unique title/description, and required tool JSON-LD.");
console.log("Ghost URLs return 404 and /codelf returns 200.");
