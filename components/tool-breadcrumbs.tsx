"use client";

import { ChevronRight } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function ToolBreadcrumbs({ name, category, section }: { name: string; category?: string; section?: string }) {
  const { t } = useI18n();

  return (
    <nav aria-label="Breadcrumb" className="mb-4 text-sm">
      <ol className="flex flex-wrap items-center gap-2 text-slate-600">
        <li><a href="/" className="font-semibold text-slate-900 hover:underline">{t("nav.home")}</a></li>
        {category && section && (
          <li className="flex items-center gap-2">
            <ChevronRight className="h-3 w-3" aria-hidden="true" />
            <a href={`/#${section}`} className="hover:underline">{category}</a>
          </li>
        )}
        <li className="flex min-w-0 items-center gap-2" aria-current="page">
          <ChevronRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span>{name}</span>
        </li>
      </ol>
    </nav>
  );
}
