import MarkdownIt from "markdown-it";
import TurndownService from "turndown";
import { assertToolInput, assertToolOutput, csvRows } from "./tool-processors.ts";

const markdown = new MarkdownIt({ html: false });

export function markdownToHtml(input: string) {
  assertToolInput(input);
  return assertToolOutput(markdown.render(input));
}

export function htmlToMarkdown(input: string) {
  assertToolInput(input);
  const converter = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    codeBlockStyle: "fenced"
  });
  converter.remove(["script", "style", "iframe", "object", "template", "noscript"]);
  converter.addRule("unsafeDestinations", {
    filter: (node) => {
      const attribute = node.nodeName === "A" ? "href" : node.nodeName === "IMG" ? "src" : null;
      if (!attribute) return false;
      const destination = node.getAttribute(attribute) ?? "";
      return !markdown.validateLink(destination.replace(/[\u0000-\u0020]+/g, ""));
    },
    replacement: (content, node) => node.nodeName === "IMG" ? converter.escape(node.getAttribute("alt") ?? "") : content
  });
  const escapeText = converter.escape.bind(converter);
  converter.escape = (text) => escapeText(text.replace(/&/g, "&amp;").replace(/</g, "&lt;"));

  if (typeof document === "undefined") return assertToolOutput(converter.turndown(input));

  // Template contents are inert, including URLs embedded in pasted HTML.
  const template = document.createElement("template");
  template.innerHTML = input;
  return assertToolOutput(converter.turndown(template.content));
}

export function csvToMarkdown(input: string) {
  const [header = [], ...rows] = csvRows(input);
  if (header.length === 0) return "";

  const escapeCell = (cell: string) => cell
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/[\\|`*_~\[\]]/g, "\\$&")
    .replace(/\r\n|\r|\n/g, " ");
  const formatRow = (cells: string[]) => `| ${cells.join(" | ")} |`;
  const lines = [formatRow(header.map(escapeCell)), formatRow(header.map(() => "---"))];
  for (const [index, row] of Array.from(rows.entries())) {
    if (row.length !== header.length) throw new Error(`Row ${index + 2} has ${row.length} fields; expected ${header.length}.`);
    lines.push(formatRow(row.map(escapeCell)));
  }
  return assertToolOutput(lines.join("\n"));
}
