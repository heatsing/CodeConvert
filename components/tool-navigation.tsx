"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, LayoutGrid, List } from "lucide-react";
import { useState } from "react";
import { categories, directoryTools, getCategoryId } from "@/lib/home-tools";
import { isDiscoverableTool } from "@/lib/tool-capabilities";
import { developerOnlineTools, languageOnlineTools } from "@/lib/online-tools";
import { useI18n } from "@/lib/i18n";
import { toolIcons } from "@/lib/tool-icons";

const directory = directoryTools.filter(isDiscoverableTool);
const groups = [
  ...categories.filter((category) => category !== "Popular").map((category) => ({
    id: getCategoryId(category),
    tools: directory.filter((tool) => (tool.category === "Popular" ? "Code" : tool.category) === category)
  })),
  ...([["language-tools", languageOnlineTools], ["online", developerOnlineTools]] as const).map(([id, tools]) => ({
    id,
    tools: tools.filter(isDiscoverableTool).map((tool) => ({ ...tool, href: `/${tool.slug}` }))
  }))
].filter(({ tools }) => tools.length);

const labels: Record<string, string> = {
  text: "category.text", "font-styles": "category.fontStyles", encode: "nav.encode",
  decode: "nav.decode", encoding: "category.encoding", convert: "nav.convert",
  utility: "nav.utility", format: "nav.format", beautifiers: "category.beautifiers",
  security: "nav.security", network: "nav.network", regex: "nav.regex", code: "nav.code",
  "language-tools": "home.languageTools", online: "home.onlineTools"
};

const quickTools = ["json-formatter", "base64-encode-and-decode", "json-to-csv", "url-decode", "javascript-formatter"]
  .flatMap((slug) => directory.filter((tool) => tool.href === `/${slug}`));

export function ToolNavigation() {
  const pathname = usePathname();
  const { t } = useI18n();

  return <NavigationPanel key={pathname} pathname={pathname} t={t} />;
}

function NavigationPanel({ pathname, t }: { pathname: string; t: (key: string) => string }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeToolPath = pathname === "/" ? "/json-formatter" : pathname;

  function toolLink(tool: Pick<(typeof directory)[number], "name" | "href" | "iconName">, markCurrent: boolean) {
    const Icon = toolIcons[tool.iconName];
    const current = markCurrent && activeToolPath === tool.href;

    return (
      <Link key={tool.href} href={tool.href} prefetch={false} aria-current={current ? "page" : undefined}
        className="tool-nav-link" onClick={() => setMobileOpen(false)}>
        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{tool.name}</span>
      </Link>
    );
  }

  return (
    <aside className="tool-rail">
      <button type="button" className="flex w-full items-center gap-2 px-4 py-3 text-sm font-semibold lg:hidden"
        aria-expanded={mobileOpen} aria-controls="tool-navigation" onClick={() => setMobileOpen(!mobileOpen)}>
        <List className="h-4 w-4" aria-hidden="true" />
        {t("home.sidebar")}
        <ChevronDown className="ml-auto h-4 w-4" aria-hidden="true" />
      </button>
      <nav id="tool-navigation" aria-label={t("home.sidebar")} className={`${mobileOpen ? "block" : "hidden"} p-3 lg:block`}>
        <Link href="/all-tools" className="tool-nav-link" onClick={() => setMobileOpen(false)} aria-current={pathname === "/all-tools" ? "page" : undefined}>
          <LayoutGrid className="h-4 w-4" aria-hidden="true" /> {t("nav.freeTools")}
        </Link>
        {quickTools.length > 0 && (
          <div className="my-3 border-y py-2">
            <p className="px-2 py-1 text-xs font-semibold text-slate-500">{t("home.popular")}</p>
            {quickTools.map((tool) => toolLink(tool, false))}
          </div>
        )}
        {groups.map(({ id, tools }) => (
          <details key={id} open={tools.some((tool) => tool.href === activeToolPath)}>
            <summary className="tool-nav-link cursor-pointer list-none font-semibold">
              {t(labels[id])}
              <ChevronDown className="ml-auto h-4 w-4" aria-hidden="true" />
            </summary>
            <div className="ml-2 border-l pl-2">
              {tools.map((tool) => toolLink(tool, true))}
            </div>
          </details>
        ))}
      </nav>
    </aside>
  );
}
