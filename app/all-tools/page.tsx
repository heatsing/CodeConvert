import { HomeDirectory } from "@/components/home-directory";
import { directoryTools } from "@/lib/home-tools";
import { buildJsonLdScripts, buildMetadata } from "@/lib/seo";
import { isDiscoverableTool } from "@/lib/tool-capabilities";
import { siteUrl } from "@/lib/site";

export const metadata = buildMetadata({
  title: "All Developer Tools",
  description: "Browse and search CodeConvert tools for JSON, Base64, code formatting, and more.",
  path: "/all-tools"
});

export default function AllToolsPage() {
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "Free online code tools",
    itemListElement: directoryTools.filter(isDiscoverableTool).map((tool, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: tool.name,
      url: `${siteUrl}${tool.href}`
    }))
  };
  return (
    <>
      {buildJsonLdScripts([itemList])}
      <HomeDirectory />
    </>
  );
}
