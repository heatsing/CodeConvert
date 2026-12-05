import { renderToString, renderToStaticMarkup } from "react-dom/server";
import { SiteHeader } from "@/components/site-header";
import { ToolNavigation } from "@/components/tool-navigation";
import { SiteFooter } from "@/components/site-footer";
import { HomeDirectory } from "@/components/home-directory";
import { LegalPage } from "@/components/legal-page";
import {
  getCategoryId,
  getCategoryLabel,
  directoryTools,
} from "@/lib/home-tools";
import { toolRoutes } from "@/lib/tool-route-inventory";
import { getToolCapability, isDiscoverableTool } from "@/lib/tool-capabilities";
import { getCompactToolGuide } from "@/lib/compact-tool-guides";
import { getToolPageContent } from "@/lib/tool-content";
import {
  getCoreToolHeader,
  getDirectoryToolHeader,
  getOnlineToolHeader,
} from "@/lib/tool-page-copy";
import {
  buildMetadata,
  buildToolMetadata,
  buildDirectoryToolMetadata,
  buildOnlineToolMetadata,
  buildToolFaqs,
  buildSoftwareApplicationJsonLd,
  buildFaqJsonLd,
  buildBreadcrumbJsonLd,
  buildOrganizationJsonLd,
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { Workspace, type WorkspaceProps } from "./workspace";

function send(record: object) {
  process.stdout.write(JSON.stringify(record) + "\n");
}
const discoverable = directoryTools.filter(isDiscoverableTool);
const organization = buildOrganizationJsonLd();
send({
  kind: "site",
  siteUrl,
  header: renderToString(<SiteHeader />),
  footer: renderToStaticMarkup(<SiteFooter pathname="/tool" />),
  homeFooter: renderToStaticMarkup(<SiteFooter pathname="/" />),
});

const home = buildMetadata({
  title: "Free Online Code Conversion Tool | CodeConvert.net",
  description:
    "Encode and decode text, format code, convert JSON and CSV, and clean source comments with tested local tools.",
  path: "",
  keywords: [
    "online code tools",
    "developer tools",
    "code converter",
    "base64 encode",
    "json formatter",
  ],
});
send({
  path: "/",
  meta: home,
  sitemap: true,
  navigation: renderToString(<ToolNavigation pathname="/" />),
  body: renderToStaticMarkup(<HomeDirectory />),
  schemas: [
    organization,
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "CodeConvert.net",
      url: siteUrl,
      publisher: organization,
    },
    {
      "@context": "https://schema.org",
      "@type": "ItemList",
      name: "Free online code tools",
      itemListElement: discoverable.map((tool, i) => ({
        "@type": "ListItem",
        position: i + 1,
        name: tool.name,
        url: siteUrl + tool.href,
      })),
    },
  ],
});

for (const route of toolRoutes) {
  const { slug, href, coreTool, onlineTool, directoryTool } = route;
  const capability = getToolCapability(slug);
  const category = coreTool
    ? route.category
    : directoryTool
      ? getCategoryLabel(directoryTool.category)
      : "Developer";
  let props: WorkspaceProps;
  let header, meta;
  if (coreTool) {
    props = { kind: "core", tool: coreTool };
    header = getCoreToolHeader(coreTool);
    meta = buildToolMetadata(coreTool);
  } else if (directoryTool) {
    props = {
      kind: "directory",
      tool: directoryTool,
      unavailableReason:
        route.kind === "language" ? capability.reason : undefined,
    };
    header = getDirectoryToolHeader(directoryTool);
    meta = buildDirectoryToolMetadata(directoryTool);
  } else if (onlineTool) {
    props = { kind: "online", tool: onlineTool };
    header = getOnlineToolHeader(onlineTool);
    meta = buildOnlineToolMetadata(onlineTool);
  } else throw new Error("Missing tool for " + href);
  const content = getToolPageContent(
    slug,
    header.title,
    header.description,
    category,
  );
  const url = siteUrl + href;
  const crumbs = [{ name: "CodeConvert.net", url: siteUrl }];
  if (!coreTool)
    crumbs.push({
      name: directoryTool ? category : "Developer Tools",
      url:
        siteUrl +
        "/#" +
        (directoryTool ? getCategoryId(directoryTool.category) : "online"),
    });
  crumbs.push({ name: route.name, url });
  const schemas: unknown[] = [buildBreadcrumbJsonLd(crumbs)];
  if (capability.indexable)
    schemas.push(
      buildSoftwareApplicationJsonLd({
        name: route.name,
        title: directoryTool ? route.name + " Online" : header.title,
        description: header.description,
        category,
        url,
      }),
      buildFaqJsonLd(
        content.faq.length
          ? content.faq
          : (coreTool?.faqs ?? buildToolFaqs(route.name, category)),
      ),
    );
  const legacy = coreTool
    ? "/tools/" + slug
    : onlineTool
      ? "/online-tools/" + slug
      : undefined;
  send({
    path: href,
    meta,
    schemas,
    legacy,
    props,
    content,
    header,
    capability,
    sitemap: capability.indexable,
    faqs: content.faq.length
      ? content.faq
      : buildToolFaqs(header.title, category),
    lastmod: getCompactToolGuide(slug)?.updatedAt,
    navigation: renderToString(<ToolNavigation pathname={href} />),
    body: renderToString(<Workspace {...props} />, {
      identifierPrefix: "tool-",
    }),
  });
}
for (const [path, kind, title, description] of [
  [
    "/privacy-policy",
    "privacy",
    "Privacy Policy",
    "Read the CodeConvert.net privacy policy, including what data our browser-based developer tools process and how analytics may be used.",
  ],
  [
    "/terms-of-service",
    "terms",
    "Terms of Service",
    "Read the CodeConvert.net terms of service for using free online code, formatter, encoder, decoder, text, and developer tools.",
  ],
] as const) {
  send({
    path,
    meta: buildMetadata({ title, description, path, robots: false }),
    schemas: [],
    navigation: renderToString(<ToolNavigation pathname={path} />),
    body: renderToStaticMarkup(<LegalPage kind={kind} />),
  });
}
