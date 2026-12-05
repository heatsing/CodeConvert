import guides from "../data/compact-tool-guides.json" with { type: "json" };

export function getCompactToolGuide(slug: string) {
  return Object.hasOwn(guides, slug) ? guides[slug as keyof typeof guides] : undefined;
}
