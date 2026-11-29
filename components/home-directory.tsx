"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Flame, Search } from "lucide-react";
import { categories, directoryTools, getCategoryId, getCategoryLabel } from "@/lib/home-tools";
import { isDiscoverableTool } from "@/lib/tool-capabilities";
import { useI18n } from "@/lib/i18n";
import { developerOnlineTools, languageOnlineTools } from "@/lib/online-tools";
import { toolIcons } from "@/lib/tool-icons";

const acceptedTools = directoryTools.filter(isDiscoverableTool);
const popularSlugs = ["json-formatter", "base64-encode-and-decode", "html-decode", "url-decode", "json-to-csv", "csv-to-json", "javascript-formatter", "comment-remover", "sha256-generator", "base64-to-json"];
const frequentTools = popularSlugs.flatMap((slug) => acceptedTools.filter((tool) => tool.href === `/${slug}`));

function shortDescription(description: string) {
  return description
    .replace(/\s+with .*/i, "")
    .replace(/\s+in .*/i, "")
    .replace(/\s+from .*/i, "")
    .replace(/\s+and inspect .*/i, "")
    .replace(/\.$/, "");
}

function languageToolDescription(name: string) {
  const language = name.replace(/\s+Online Tool$/i, "");
  return `Open the ${language} workspace`;
}

function localizedCategoryLabel(category: string, t: (key: string) => string) {
  const labels: Record<string, string> = {
    Text: t("category.text"),
    "Font Styles": t("category.fontStyles"),
    Encoding: t("category.encoding"),
    Encode: t("nav.encode"),
    Decode: t("nav.decode"),
    Convert: t("nav.convert"),
    Utility: t("nav.utility"),
    Format: t("nav.format"),
    Beautifiers: t("category.beautifiers"),
    Security: t("nav.security"),
    Network: t("nav.network"),
    Regex: t("nav.regex"),
    Code: t("nav.code")
  };

  return labels[category] ?? getCategoryLabel(category);
}

function ToolTile({ tool }: { tool: (typeof directoryTools)[number] }) {
  const Icon = toolIcons[tool.iconName];

  return (
    <Link href={tool.href} prefetch={false} className="directory-row group">
      <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${tool.accent}`}>
        <Icon className="h-4 w-4" aria-hidden="true" />
      </span>
      <span className="min-w-0">
        <span className="block font-semibold text-slate-950">{tool.name}</span>
        <span className="block text-xs leading-5 text-slate-500">{tool.description}</span>
      </span>
      <ArrowUpRight className="ml-auto h-4 w-4 shrink-0 text-slate-400 group-hover:text-orange-700" aria-hidden="true" />
    </Link>
  );
}

export function HomeDirectory() {
  const [query, setQuery] = useState("");
  const { t, language } = useI18n();
  const resultsRef = useRef<HTMLParagraphElement>(null);
  const normalizedQuery = query.trim().toLowerCase();

  const visibleGroups = useMemo(() => {
    return categories
      .filter((category) => category !== "Popular")
      .map((category) => ({
        category,
        tools: acceptedTools.filter((tool) => {
          const matchesCategory = (tool.category === "Popular" ? "Code" : tool.category) === category;
          const matchesQuery =
            !normalizedQuery ||
            tool.name.toLowerCase().includes(normalizedQuery) ||
            tool.description.toLowerCase().includes(normalizedQuery) ||
            tool.category.toLowerCase().includes(normalizedQuery);
          return matchesCategory && matchesQuery;
        })
      }))
      .filter((group) => group.tools.length > 0);
  }, [normalizedQuery]);

  const visibleOnlineTools = useMemo(() => {
    return developerOnlineTools.filter(isDiscoverableTool).filter((tool) => {
      return (
        !normalizedQuery ||
        tool.name.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery) ||
        tool.mode.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [normalizedQuery]);

  const visibleLanguageTools = useMemo(() => {
    return languageOnlineTools.filter(isDiscoverableTool).filter((tool) => {
      return (
        !normalizedQuery ||
        tool.name.toLowerCase().includes(normalizedQuery) ||
        tool.description.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [normalizedQuery]);

  const resultCount = visibleGroups.reduce((count, group) => count + group.tools.length, 0) + visibleOnlineTools.length + visibleLanguageTools.length;
  const searchMessages = {
    EN: ["tools found", "No matching tools. Try a different name or category."],
    PT: ["ferramentas encontradas", "Nenhuma ferramenta encontrada. Tente outro nome ou categoria."],
    ES: ["herramientas encontradas", "No hay herramientas coincidentes. Prueba otro nombre o categoría."],
    DE: ["Tools gefunden", "Keine passenden Tools. Versuche einen anderen Namen oder eine Kategorie."],
    RU: ["инструментов найдено", "Совпадений нет. Попробуйте другое название или категорию."],
    FR: ["outils trouvés", "Aucun outil correspondant. Essayez un autre nom ou une catégorie."],
    TR: ["araç bulundu", "Eşleşen araç yok. Başka bir ad veya kategori deneyin."],
    PL: ["znalezionych narzędzi", "Brak pasujących narzędzi. Spróbuj innej nazwy lub kategorii."],
    CN: ["个工具", "未找到匹配工具，请尝试其他名称或分类。"],
    TW: ["個工具", "找不到符合的工具，請嘗試其他名稱或分類。"]
  }[language];

  return (
    <main id="top" className="page-column grid gap-6 text-sm">
      <section className="rounded-xl border bg-slate-50 px-4 py-7 sm:px-7">
        <h1 className="text-2xl font-black tracking-tight text-slate-950 sm:text-3xl">
          {t("home.title.prefix")} <span className="text-orange-600">{t("home.title.highlight")}</span>
        </h1>
        <p className="mt-2 max-w-2xl text-[13px] leading-5 text-slate-600">
          {t("home.subtitle")}
        </p>
        <form role="search" onSubmit={(event) => { event.preventDefault(); resultsRef.current?.focus(); }} className="mt-5 flex max-w-2xl overflow-hidden rounded-md border bg-white shadow-sm">
          <div className="grid w-10 place-items-center text-slate-400">
            <Search className="h-4 w-4" />
          </div>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("home.search")}
            aria-label={t("home.search")}
            aria-controls="tool-search-results"
            className="h-10 min-w-0 flex-1 text-[13px] outline-none"
          />
          <button className="w-16 bg-orange-600 text-white transition hover:bg-orange-700" type="submit" aria-label={t("home.search")}>
            <Search className="mx-auto h-4 w-4" />
          </button>
        </form>
        <p id="tool-search-results" ref={resultsRef} tabIndex={-1} role="status" className={normalizedQuery ? "mt-4 text-sm" : "sr-only"}>
          {normalizedQuery ? (resultCount ? `${resultCount} ${searchMessages[0]}` : searchMessages[1]) : ""}
        </p>

        {!normalizedQuery && <div id="popular" className="mt-7">
          <div className="mb-2 flex items-center gap-2 text-[12px] font-black text-slate-600">
            <Flame className="h-4 w-4 text-orange-600" />
            {t("home.popular")}
          </div>
          <div className="grid gap-x-6 sm:grid-cols-2">
            {frequentTools.map((tool) => (
              <ToolTile key={tool.name} tool={tool} />
            ))}
          </div>
        </div>}
      </section>

      {visibleLanguageTools.length > 0 && <section id="language-tools" className="border-t pt-4">
        <h2 className="text-[15px] font-black text-slate-950">{t("home.languageTools")}</h2>
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {visibleLanguageTools.map((tool) => {
            const Icon = toolIcons[tool.iconName];
            return (
              <Link
                key={tool.slug}
                href={`/${tool.slug}`}
                prefetch={false}
                className="directory-row group"
              >
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-md ${tool.accent}`}>
                  <Icon className="h-[15px] w-[15px]" />
                </span>
                <span className="min-w-0">
                  <span className="block whitespace-normal break-words text-[13px] font-bold leading-5 text-slate-950 group-hover:text-blue-700">
                    {tool.name}
                  </span>
                  <span className="mt-1 block whitespace-normal break-words text-[12px] leading-5 text-slate-500">
                    {languageToolDescription(tool.name)}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>}

      {visibleOnlineTools.length > 0 && <section id="online" className="border-t pt-4">
        <h2 className="text-[15px] font-black text-slate-950">{t("home.onlineTools")}</h2>
        <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
          {visibleOnlineTools.map((tool) => {
            const Icon = toolIcons[tool.iconName];
            return (
              <Link
                key={tool.slug}
                href={`/${tool.slug}`}
                prefetch={false}
                className="directory-row group"
              >
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-md ${tool.accent}`}>
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0">
                  <span className="block whitespace-normal break-words text-[13px] font-bold leading-5 text-slate-950 group-hover:text-blue-700">{tool.name}</span>
                  <span className="mt-1 block whitespace-normal break-words text-[12px] font-medium leading-5 text-slate-500">
                    {shortDescription(tool.description)}
                  </span>
                </span>
              </Link>
            );
          })}
        </div>
      </section>}

      {visibleGroups.map((group) => (
        <section key={group.category} id={getCategoryId(group.category)} className="border-t pt-4">
          <h2 className="text-[15px] font-black text-slate-950">{localizedCategoryLabel(group.category, t)}</h2>
          <div className="mt-2 grid gap-x-6 sm:grid-cols-2">
            {group.tools.map((tool) => (
              <ToolTile key={tool.name} tool={tool} />
            ))}
          </div>
        </section>
      ))}

    </main>
  );
}
