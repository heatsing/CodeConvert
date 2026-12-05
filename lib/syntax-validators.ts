export async function validateJavaScript(value: string) {
  const { parse } = await import("@babel/parser");
  parse(value, { sourceType: "unambiguous" });
  return "Valid JavaScript syntax. The code was not executed.";
}

export async function validateYaml(value: string) {
  const { parseAllDocuments } = await import("yaml");
  for (const document of parseAllDocuments(value)) {
    if (document.errors.length) throw document.errors[0];
  }
  return "Valid YAML syntax.";
}

export async function validateXml(value: string) {
  const { default: saxes } = await import("saxes");
  const parser = new saxes.SaxesParser({ xmlns: true });
  parser.on("doctype", () => { throw new Error("XML document types are not supported."); });
  parser.write(value).close();
  return "Valid XML.";
}
