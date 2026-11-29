import { create } from "qrcode";

export function qrCodeSvg(value: string) {
  if (!value.trim()) throw new Error("Enter text or a URL to encode.");
  if (new TextEncoder().encode(value).length > 2000) throw new Error("QR code input must be 2,000 UTF-8 bytes or fewer.");
  const { modules } = create(value, { errorCorrectionLevel: "M" });
  const side = modules.size + 8;
  const commands: string[] = [];
  for (let row = 0; row < modules.size; row += 1) {
    for (let column = 0; column < modules.size; column += 1) {
      if (modules.get(row, column)) commands.push(`M${column + 4},${row + 4}h1v1h-1z`);
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${side} ${side}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${side}v${side}H0z"/><path d="${commands.join("")}"/></svg>`;
}
