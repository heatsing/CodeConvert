import formats from "../data/json-to-any-formats.json" with { type: "json" };
import { formatJson, jsonToClass, jsonToCsv, jsonToXml } from "./tool-processors.ts";
import { jsonToYaml } from "./additional-tool-processors.ts";

export { formats as jsonFormats };
export const defaultJsonFormat = "csv";

export function parseJsonFormat(value: string | null) {
  return formats.find((format) => format.id === value)?.id ?? defaultJsonFormat;
}

export function jsonToAny(input: string, outputFormat: string): Promise<string> | string {
  switch (outputFormat) {
    case "csv": return jsonToCsv(input);
    case "parse": return formatJson(input);
    case "yaml": return jsonToYaml(input);
    case "xml": return jsonToXml(input);
    case "typescript":
    case "java":
    case "python": return jsonToClass(input, outputFormat);
    default: throw new Error("Choose a supported JSON output format.");
  }
}
