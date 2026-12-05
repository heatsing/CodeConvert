import { createServer } from "node:http";
import { createReadStream, readFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve, extname, sep } from "node:path";
import { redirectTarget } from "../sitegen/redirect.mjs";

const dir = resolve("dist");
const redirects = JSON.parse(readFileSync("build/redirects.json", "utf8"));
const mime = {
  ".html": "text/html; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".css": "text/css",
  ".xml": "application/xml",
  ".js": "text/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".webmanifest": "application/manifest+json",
  ".woff": "font/woff",
  ".ico": "image/x-icon",
  ".svg": "image/svg+xml",
  ".pdf": "application/pdf",
  ".docx":
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
};
const csp = readFileSync("netlify.toml", "utf8").match(
  /^\s*Content-Security-Policy = "(.+)"$/m,
)[1];
const arg = process.argv.indexOf("--port");
const port = Number(arg < 0 ? process.env.PORT || 3000 : process.argv[arg + 1]);

createServer(async (request, response) => {
  try {
    const url = new URL(request.url, "http://localhost");
    const target = redirectTarget(url, redirects);
    if (target) {
      response.writeHead(target.status, { Location: target.location });
      response.end();
      return;
    }
    if (!["GET", "HEAD"].includes(request.method)) {
      response.writeHead(405, { Allow: "GET, HEAD" });
      response.end();
      return;
    }
    const path = decodeURIComponent(url.pathname);
    let file = resolve(
      dir,
      "." +
        (path === "/" ? "/index.html" : extname(path) ? path : path + ".html"),
    );
    let status = 200;
    if (
      !file.startsWith(dir + sep) ||
      !(await stat(file).catch(() => null))?.isFile() ||
      !Object.hasOwn(mime, extname(file))
    ) {
      file = resolve(dir, "404.html");
      status = 404;
    }
    response.writeHead(status, {
      "Content-Type": mime[extname(file)],
      "Content-Security-Policy": csp,
    });
    if (request.method === "HEAD") response.end();
    else
      createReadStream(file)
        .on("error", () => response.destroy())
        .pipe(response);
  } catch {
    response.writeHead(400);
    response.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Static preview on http://127.0.0.1:" + port),
);
