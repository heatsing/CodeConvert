"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, House, List, Pin } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { categories, directoryTools, getCategoryId } from "@/lib/home-tools";
import { isDiscoverableTool } from "@/lib/tool-capabilities";
import { developerOnlineTools, languageOnlineTools } from "@/lib/online-tools";
import { useI18n } from "@/lib/i18n";
import { toolIcons } from "@/lib/tool-icons";
import jsonFormats from "@/data/json-to-any-formats.json";
import { readPreference, writePreference } from "@/lib/client-preferences";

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

type SidebarTool = Pick<(typeof directory)[number], "name" | "href" | "iconName">;
const toolByHref = new Map<string, SidebarTool>(groups.flatMap(({ tools }) => tools.map((tool) => [tool.href, tool])));
const pinPreference = "codetools-pinned-tools";
const mergedJsonPaths = new Set(jsonFormats.flatMap(({ legacy }) => legacy.map((slug) => `/${slug}`)));

export function ToolNavigation() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [pins, setPins] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(readPreference(pinPreference) ?? "[]");
      if (Array.isArray(saved)) {
        const migrated = saved.map((href) => {
          if (href === "/morse-decode") return "/morse-code-decoder";
          if (href === "/base64-to-json") return "/base64-encode";
          if (mergedJsonPaths.has(href)) return "/json-to-any";
          return href;
        });
        setPins(Array.from(new Set(migrated.filter((href): href is string => typeof href === "string" && toolByHref.has(href)))));
      }
    } catch {
      // Ignore malformed preferences.
    }
  }, []);

  function togglePin(href: string) {
    const next = pins.includes(href) ? pins.filter((pin) => pin !== href) : [href, ...pins];
    setPins(next);
    writePreference(pinPreference, JSON.stringify(next));
  }

  return <NavigationPanel key={pathname} pathname={pathname} t={t} pins={pins} togglePin={togglePin} />;
}

function NavigationPanel({ pathname, t, pins, togglePin }: {
  pathname: string;
  t: (key: string) => string;
  pins: string[];
  togglePin: (href: string) => void;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pinFocus = useRef<string | null>(null);

  function toolLink(tool: SidebarTool, pinned = false) {
    const Icon = toolIcons[tool.iconName];
    const current = pathname === tool.href;

    return (
      <div key={tool.href} className="flex items-center gap-1">
        <Link href={tool.href} prefetch={false} aria-current={current ? "page" : undefined}
          className="tool-nav-link min-w-0 flex-1" onClick={() => setMobileOpen(false)}>
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{tool.name}</span>
        </Link>
        <button
          type="button"
          className="tool-nav-pin grid h-9 w-9 shrink-0 place-items-center rounded-md text-slate-500 hover:bg-slate-100"
          aria-label={`${t("nav.pinTool")} ${tool.name}`}
          title={pinned ? t("nav.unpinTool") : t("nav.pinTool")}
          aria-pressed={pinned}
          onClick={() => {
            pinFocus.current = tool.href;
            togglePin(tool.href);
          }}
          ref={(node) => {
            if (node && pinFocus.current === tool.href) {
              pinFocus.current = null;
              node.focus();
            }
          }}
        >
          <Pin className="h-4 w-4" aria-hidden="true" fill={pinned ? "currentColor" : "none"} />
        </button>
      </div>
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
        <Link href="/" className="tool-nav-link" onClick={() => setMobileOpen(false)} aria-current={pathname === "/" ? "page" : undefined}>
          <House className="h-4 w-4" aria-hidden="true" /> {t("nav.home")}
        </Link>
        {pins.length > 0 && (
          <section aria-label={t("nav.pinned")} className="my-2 border-b pb-2">
            <p className="px-2 py-1 text-xs font-semibold text-slate-500">{t("nav.pinned")}</p>
            {pins.map((href) => {
              const tool = toolByHref.get(href);
              return tool && toolLink(tool, true);
            })}
          </section>
        )}
        {groups.map(({ id, tools }) => {
          const unpinned = tools.filter((tool) => !pins.includes(tool.href));
          if (unpinned.length === 0) return null;

          return (
            <details key={id} open>
              <summary className="tool-nav-link cursor-pointer list-none font-semibold">
                {t(labels[id])}
                <ChevronDown className="ml-auto h-4 w-4" aria-hidden="true" />
              </summary>
              <div className="ml-2 border-l pl-2">
                {unpinned.map((tool) => toolLink(tool))}
              </div>
            </details>
          );
        })}
      </nav>
    </aside>
  );
}
