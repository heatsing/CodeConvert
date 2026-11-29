declare module "#html-minifier" {
  export function minify(input: string, options: {
    collapseWhitespace: boolean;
    conservativeCollapse: boolean;
    removeComments: boolean;
  }): Promise<string>;
}

declare module "pdfjs-dist/legacy/build/pdf.worker.mjs" {
  export const WorkerMessageHandler: unknown;
}
