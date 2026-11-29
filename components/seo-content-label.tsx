const labels = { to: "to", output: "Output", examples: "Examples", example1: "Example 1", example2: "Example 2", input: "Input", faq: "Frequently Asked Questions", tryMore: "More" } as const;

export function SeoContentLabel({ label }: { label: keyof typeof labels }) {
  return <>{labels[label]}</>;
}
