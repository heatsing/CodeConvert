import workflowNotes from "@/data/tool-workflow-notes.json";
import Link from "next/link";
import type { ReactNode } from "react";
import { SeoContentLabel } from "@/components/seo-content-label";
import { getCategoryLabel } from "@/lib/home-tools";
import { buildToolFaqs } from "@/lib/seo";
import type { ToolPageContent } from "@/lib/tool-content-types";
import { getToolUserIntent } from "@/lib/tool-user-intent";
import { getToolCapability } from "@/lib/tool-capabilities";

type ToolSeoContentProps = {
  title: string;
  description: string;
  category: string;
  content: ToolPageContent;
};

function WorkflowNote({ slug }: { slug: string }) {
  const note = (workflowNotes as Record<string, string>)[slug];
  if (!note) return null;
  const parts: ReactNode[] = [];
  let start = 0;
  for (const match of Array.from(note.matchAll(/\[([^\]]+)\]\((\/[a-z0-9-]+)\)/g))) {
    parts.push(note.slice(start, match.index));
    parts.push(<Link key={match.index} href={match[2]} className="font-bold text-blue-700 underline underline-offset-2">{match[1]}</Link>);
    start = match.index + match[0].length;
  }
  return <p className="mt-3 text-sm leading-6 text-slate-700">{parts}{note.slice(start)}</p>;
}

function whatHeading(title: string) {
  return `What is ${title}?`;
}

function howHeading(title: string) {
  const lowerTitle = title.toLowerCase();
  if (lowerTitle.includes("json to xml")) return "How to Convert JSON to XML?";
  if (lowerTitle.includes("xml to json")) return "How to Convert XML to JSON?";
  if (lowerTitle.includes("html to markdown")) return "How to Convert HTML to Markdown?";
  if (lowerTitle.includes("json formatter")) return "How to Format JSON?";
  if (lowerTitle.includes("base64 decode") || lowerTitle.includes("base64 to text")) return "How to Decode Base64 Text?";
  if (lowerTitle.includes("base64")) return copySafeHowHeading(title);
  if (lowerTitle.includes("remove line breaks")) return "How to Remove Line Breaks?";
  return copySafeHowHeading(title);
}

function copySafeHowHeading(title: string) {
  return `How to Use ${title}?`;
}

function CodePanel({ label, code }: { label: ReactNode; code: string }) {
  return (
    <div className="min-w-0">
      <p className="mb-2 text-sm font-black text-slate-950">{label}</p>
      <pre className="code-scrollbar max-h-72 overflow-auto rounded-md bg-slate-950 p-4 text-xs leading-5 text-slate-100 shadow-sm">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function ToolExamples({ examples }: { examples: ToolPageContent["examples"] }) {
  if (!examples.length) return null;
  return (
    <section className="mt-8">
      <h2 className="text-xl font-black text-slate-950"><SeoContentLabel label="examples" /></h2>
      <div className="mt-5 space-y-8">
        {examples.map((example) => (
          <div key={example.title}>
            <h3 className="text-base font-black text-slate-950">{example.title}</h3>
            <p className="mt-2 text-sm leading-6 text-slate-600">{example.description}</p>
            {example.file && <a href={example.file} download className="mt-2 inline-block font-semibold text-blue-700 underline">Download {example.input}</a>}
            {example.mode && <p className="mt-2 text-sm font-semibold text-slate-700">Setting: {example.mode}</p>}
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <CodePanel label={<SeoContentLabel label="input" />} code={example.input} />
              <CodePanel label={<SeoContentLabel label="output" />} code={example.output} />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export function ToolSeoContent({ title, description, category, content }: ToolSeoContentProps) {
  const capability = getToolCapability(content.slug);
  if (capability.status !== "verified") {
    return (
      <section className="tool-documentation">
        <div className="rounded-lg border bg-white p-6 shadow-soft">
          <h2 className="text-xl font-black text-slate-950">Current capability</h2>
          <p className="mt-3 text-sm leading-6 text-slate-700">{capability.reason}</p>
          {capability.status === "limited" && <p className="mt-3 text-sm leading-6 text-slate-700">{content.intro}</p>}
          <Link href="/" className="mt-4 inline-block font-semibold text-blue-700 underline">Browse verified tools</Link>
        </div>
      </section>
    );
  }
  if (content.usage) {
    return (
      <article className="tool-documentation min-w-0">
        <h2 className="text-xl font-black text-slate-950">{content.slug === "css-formatter" ? "CSS Formatter online" : `How to use ${title}`}</h2>
        <p className="mt-3 text-sm leading-6">{content.intro}</p>
        <p className="mt-3 text-sm leading-6">{content.usage}</p>
        <ToolExamples examples={content.examples} />
        {content.faq.map(({ question, answer }) => (
          <section key={question} className="mt-6">
            <h2 className="text-lg font-black text-slate-950">{question}</h2>
            <p className="mt-2 text-sm leading-6">{answer}</p>
          </section>
        ))}
        <WorkflowNote slug={content.slug} />
      </article>
    );
  }
  const faqs = content.faq.length > 0 ? content.faq : buildToolFaqs(title, getCategoryLabel(category));
  const userIntent = getToolUserIntent(title, category);
  const currentWhatHeading = content.slug === "css-formatter" ? "CSS Formatter online" : whatHeading(title);
  const currentHowHeading = howHeading(title);
  const input = content.input || userIntent.input;
  const outcome = content.outcome || userIntent.outcome;
  const review = content.review || userIntent.review;
  const bestFor = content.bestFor || userIntent.bestFor;
  const steps = content.steps || userIntent.steps;
  const useCases = content.useCases || userIntent.useCases;

  return (
    <div className="tool-documentation">
      <article className="min-w-0">
        <section className="min-w-0">
          <div>
            <h2 className="text-xl font-black text-slate-950">{currentWhatHeading}</h2>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              {content.seoScore > 0 ? content.intro : description}
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-700">
              <strong>Before you use the output:</strong> {review}
            </p>
            <h2 className="mt-5 text-lg font-black text-slate-950">{currentHowHeading}</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm leading-6 text-slate-700">
              {steps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
        </section>

        <ToolExamples examples={content.examples} />

        <section className="mt-8">
          <h2 className="text-xl font-black text-slate-950">Common Use Cases</h2>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {useCases.map((useCase) => (
              <div key={useCase} className="rounded-md border bg-slate-50 p-4 text-sm leading-6 text-slate-700">
                {useCase}
              </div>
            ))}
          </div>
        </section>

        <section className="mt-8">
          <h2 className="text-xl font-black text-slate-950">
            What to Check Before You Use the Result
          </h2>
          <WorkflowNote slug={content.slug} />
          <div className="mt-4 overflow-x-auto rounded-md border">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-100 text-slate-950">
                <tr>
                  <th className="px-4 py-3 font-black">Stage</th>
                  <th className="px-4 py-3 font-black">What you have</th>
                  <th className="px-4 py-3 font-black">What good looks like</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Input</td>
                  <td className="px-4 py-3 text-slate-600">{input}</td>
                  <td className="px-4 py-3 text-slate-600">{content.tips[0]}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Result</td>
                  <td className="px-4 py-3 text-slate-600">{outcome}</td>
                  <td className="px-4 py-3 text-slate-600">{content.tips[1]}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Review</td>
                  <td className="px-4 py-3 text-slate-600">Keep the original available for a side-by-side comparison.</td>
                  <td className="px-4 py-3 text-slate-600">{content.tips[2]}</td>
                </tr>
                <tr>
                  <td className="px-4 py-3 font-semibold text-slate-900">Best fit</td>
                  <td className="px-4 py-3 text-slate-600">{bestFor}</td>
                  <td className="px-4 py-3 text-slate-600">{content.tips[3]}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-8 border-t pt-6">
          <h2 className="text-xl font-black text-slate-950"><SeoContentLabel label="faq" /></h2>
          <div className="mt-4 grid items-start gap-3 sm:grid-cols-2">
            {faqs.map((faq) => (
              <details key={faq.question} className="rounded-md border bg-white p-4">
                <summary className="cursor-pointer text-sm font-black text-slate-950">{faq.question}</summary>
                <p className="mt-2 text-sm leading-6 text-slate-600">{faq.answer}</p>
              </details>
            ))}
          </div>
        </section>

      </article>
    </div>
  );
}
