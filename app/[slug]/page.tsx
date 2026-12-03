import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DirectoryToolWorkspace } from "@/components/directory-tool-workspace";
import { OnlineToolWorkspace } from "@/components/online-tool-workspace";
import { ToolBreadcrumbs } from "@/components/tool-breadcrumbs";
import { ToolLayout } from "@/components/tool-layout";
import { ToolSeoContent } from "@/components/tool-seo-content";
import { getCategoryId, getCategoryLabel } from "@/lib/home-tools";
import { languageConverterBySlug } from "@/lib/language-converters";
import {
  buildBreadcrumbJsonLd,
  buildDirectoryToolMetadata,
  buildFaqJsonLd,
  buildJsonLdScripts,
  buildOnlineToolMetadata,
  buildSoftwareApplicationJsonLd,
  buildToolFaqs,
  buildToolMetadata,
  getLanguageConverterDescription,
  getToolDescription
} from "@/lib/seo";
import { siteUrl } from "@/lib/site";
import { getCoreToolHeader, getDirectoryToolHeader, getOnlineToolHeader } from "@/lib/tool-page-copy";
import { getToolPageContent } from "@/lib/tool-content";
import { getToolRoute, toolRoutes } from "@/lib/tool-route-inventory";
import { getToolCapability } from "@/lib/tool-capabilities";

type RootToolPageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export function generateStaticParams() {
  return toolRoutes.map((route) => ({ slug: route.slug }));
}

function getTool(slug: string) {
  return getToolRoute(slug)?.directoryTool;
}

function structuredDataFor(slug: string, data: Parameters<typeof buildJsonLdScripts>[0]) {
  return buildJsonLdScripts(getToolCapability(slug).indexable ? data : data.filter((item) => typeof item === "object" && item !== null && "@type" in item && item["@type"] === "BreadcrumbList"));
}

export async function generateMetadata({ params }: RootToolPageProps): Promise<Metadata> {
  const { slug } = await params;
  const normalizedSlug = slug.toLowerCase();
  const coreTool = getToolRoute(normalizedSlug)?.coreTool;
  if (coreTool) {
    return buildToolMetadata(coreTool);
  }

  const onlineTool = getToolRoute(normalizedSlug)?.onlineTool;
  if (onlineTool) {
    return buildOnlineToolMetadata(onlineTool);
  }

  const tool = getTool(normalizedSlug);
  if (!tool) return {};
  return buildDirectoryToolMetadata(tool);
}

export default async function RootToolPage({ params }: RootToolPageProps) {
  const { slug } = await params;
  const normalizedSlug = slug.toLowerCase();
  const route = getToolRoute(normalizedSlug);
  const coreTool = route?.coreTool;
  if (coreTool) {
    const url = `${siteUrl}/${coreTool.slug}`;
    const headerCopy = getCoreToolHeader(coreTool);
    const content = getToolPageContent(coreTool.slug, headerCopy.title, headerCopy.description, route.category);

    return (
      <>
        {structuredDataFor(normalizedSlug, [
          buildFaqJsonLd(content.faq.length > 0 ? content.faq : coreTool.faqs),
          buildSoftwareApplicationJsonLd({
            name: coreTool.name,
            title: headerCopy.title,
            description: headerCopy.description,
            category: route.category,
            url
          }),
          buildBreadcrumbJsonLd([
            { name: "CodeConvert.net", url: siteUrl },
            { name: coreTool.name, url }
          ])
        ])}
        <main className="page-column">
          <ToolBreadcrumbs name={coreTool.name} />
          <ToolLayout key={coreTool.slug} tool={coreTool} />
          <ToolSeoContent title={headerCopy.title} description={headerCopy.description} category={route.category} content={content} />
        </main>
      </>
    );
  }

  const tool = getTool(normalizedSlug);
  if (!tool) {
    const onlineTool = getToolRoute(normalizedSlug)?.onlineTool;
    if (!onlineTool) notFound();
    const url = `${siteUrl}/${onlineTool.slug}`;
    const headerCopy = getOnlineToolHeader(onlineTool);
    const content = getToolPageContent(onlineTool.slug, headerCopy.title, headerCopy.description, "Developer");

    return (
      <>
        {structuredDataFor(normalizedSlug, [
          buildFaqJsonLd(content.faq.length > 0 ? content.faq : buildToolFaqs(onlineTool.name, "Developer")),
          buildSoftwareApplicationJsonLd({
            name: onlineTool.name,
            title: headerCopy.title,
            description: headerCopy.description,
            category: "Developer",
            url
          }),
          buildBreadcrumbJsonLd([
            { name: "CodeConvert.net", url: siteUrl },
            { name: "Developer Tools", url: `${siteUrl}/#online` },
            { name: onlineTool.name, url }
          ])
        ])}
        <OnlineToolWorkspace key={onlineTool.slug} tool={onlineTool} />
        <ToolSeoContent title={headerCopy.title} description={headerCopy.description} category={onlineTool.mode} content={content} />
      </>
    );
  }
  const description = languageConverterBySlug[normalizedSlug] ? getLanguageConverterDescription(tool) : getToolDescription(tool);
  const categoryLabel = getCategoryLabel(tool.category);
  const url = `${siteUrl}${tool.href}`;
  const headerCopy = getDirectoryToolHeader(tool);
  const content = getToolPageContent(normalizedSlug, headerCopy.title, headerCopy.description, categoryLabel);
  const faqs = content.faq.length > 0 ? content.faq : buildToolFaqs(tool.name, categoryLabel);

  return (
    <>
      {structuredDataFor(normalizedSlug, [
        buildFaqJsonLd(faqs),
        buildSoftwareApplicationJsonLd({
          name: tool.name,
          title: `${tool.name} Online`,
          description,
          category: categoryLabel,
          url
        }),
        buildBreadcrumbJsonLd([
          { name: "CodeConvert.net", url: siteUrl },
          { name: categoryLabel, url: `${siteUrl}/#${getCategoryId(tool.category)}` },
          { name: tool.name, url }
        ])
      ])}
      <DirectoryToolWorkspace key={normalizedSlug} tool={tool} unavailableReason={route?.kind === "language" ? getToolCapability(normalizedSlug).reason : undefined} />
      <ToolSeoContent title={headerCopy.title} description={headerCopy.description} category={tool.category} content={content} />
    </>
  );
}
