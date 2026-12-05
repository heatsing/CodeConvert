import { privacyCopy } from "@/lib/privacy-policy";
import { AnalyticsSettings } from "@/components/analytics-settings";

type LegalSection = {
  heading: string;
  body: string;
};

type LegalCopy = {
  title: string;
  updated: string;
  sections: LegalSection[];
};

type LegalPageKind = "privacy" | "terms";

const termsCopy: LegalCopy = {
  title: "Terms of Service",
  updated: "Last Updated: July 2026",
  sections: [
    { heading: "Use of the Site", body: "CodeConvert.net offers free online tools for developers, writers, and technical users. Use the site lawfully and responsibly." },
    { heading: "No Professional Advice", body: "Tool output is provided for convenience and may be incomplete, inaccurate, or unsuitable for production use." },
    { heading: "User Content", body: "You are responsible for the text, code, files, and other content you enter into the tools." },
    { heading: "Availability", body: "The site may change, pause, or stop without notice. Features may be updated, removed, or replaced as the project evolves." },
    { heading: "Limitation of Liability", body: "CodeConvert.net is provided as-is. To the maximum extent permitted by law, we are not liable for consequences from using the site or tool output." }
  ]
};

export function LegalPage({ kind }: { kind: LegalPageKind }) {
  const copy = kind === "privacy" ? privacyCopy : termsCopy;

  return (
    <main className="px-4 py-10">
      <article className="mx-auto max-w-4xl rounded-lg border bg-white p-6 text-slate-700 shadow-soft sm:p-8">
        <p className="text-sm font-bold uppercase tracking-[0.14em] text-blue-700">CodeConvert.net</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">{copy.title}</h1>
        <p className="mt-3 text-sm text-slate-500">{copy.updated}</p>
        <div className="mt-8 grid gap-7 text-[15px] leading-7">
          {copy.sections.map((section) => (
            <section key={section.heading}>
              <h2 className="text-xl font-black text-slate-950">{section.heading}</h2>
              <p className="mt-2">{section.body}</p>
            </section>
          ))}
        </div>
        {kind === "privacy" && <div id="privacy-settings"><AnalyticsSettings /></div>}
      </article>
    </main>
  );
}
