"""Build the complete static site from the tool registry and reviewed content."""
import os
import json
import re
import shutil
import subprocess
from pathlib import Path
from xml.etree import ElementTree as ET

from jinja2 import Environment, FileSystemLoader, select_autoescape

from markup import indent_fragment

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
BUILD = ROOT / "build"
TEMPLATES = Path(__file__).parent / "templates"
LINK = re.compile(r"\[([^\]]+)\]\((/[a-z0-9-]+)\)")


def workflow_parts(note):
    parts = []
    start = 0
    for match in LINK.finditer(note):
        parts.extend([(note[start:match.start()], None), (match[1], match[2])])
        start = match.end()
    if note:
        parts.append((note[start:], None))
    return parts


def how_heading(title):
    for term, heading in [
        ("json to xml", "How to Convert JSON to XML?"),
        ("xml to json", "How to Convert XML to JSON?"),
        ("html to markdown", "How to Convert HTML to Markdown?"),
        ("json formatter", "How to Format JSON?"),
        ("base64 decode", "How to Decode Base64 Text?"),
        ("base64 to text", "How to Decode Base64 Text?"),
        ("remove line breaks", "How to Remove Line Breaks?"),
    ]:
        if term in title.lower():
            return heading
    return f"How to Use {title}?"


def write_sitemap(origin, entries):
    root = ET.Element("urlset", {"xmlns": "http://www.sitemaps.org/schemas/sitemap/0.9",
                                 "xmlns:image": "http://www.google.com/schemas/sitemap-image/1.1"})
    for path, lastmod in entries:
        url = ET.SubElement(root, "url")
        ET.SubElement(url, "loc").text = origin if path == "/" else origin + path
        if lastmod:
            ET.SubElement(url, "lastmod").text = lastmod
        ET.SubElement(url, "changefreq").text = "daily" if path == "/" else "weekly"
        ET.SubElement(url, "priority").text = "1.00" if path == "/" else "0.80"
        if path == "/":
            for image in ["/codeconvert-logo.png", "/android-chrome-512x512.png"]:
                ET.SubElement(ET.SubElement(url, "image:image"), "image:loc").text = origin + image
    ET.indent(root)
    ET.ElementTree(root).write(DIST / "sitemap.xml", encoding="utf-8", xml_declaration=True)


def build():
    if DIST.exists():
        shutil.rmtree(DIST)
    shutil.copytree(ROOT / "public", DIST)
    BUILD.mkdir(exist_ok=True)
    subprocess.run(["node", "sitegen/bundle.mjs"], cwd=ROOT, check=True)
    assets = json.loads((BUILD / "assets.json").read_text())
    notes = json.loads((ROOT / "data/tool-workflow-notes.json").read_text())
    formats = json.loads((ROOT / "data/json-to-any-formats.json").read_text())
    redirects = {"/all-tools": "/", "/morse-decode": "/morse-code-decoder",
                 "/base64-to-json": "/base64-encode?mode=decode-json"}
    for item in formats:
        for slug in item["legacy"]:
            redirects["/" + slug] = "/json-to-any?format=" + item["id"]
    env = Environment(loader=FileSystemLoader(TEMPLATES), autoescape=select_autoescape(["html"]),
                      trim_blocks=True, lstrip_blocks=True)
    env.policies["json.dumps_kwargs"] = {"sort_keys": False}
    env.filters["fragment"] = indent_fragment
    env.globals["how_heading"] = how_heading
    template = env.get_template("page.html")
    sitemap, paths = [], set()
    with subprocess.Popen(["node", "build/catalog.cjs"], cwd=ROOT, stdout=subprocess.PIPE,
                          encoding="utf-8", env={**os.environ, "NODE_ENV": "production"}) as catalog:
        site = json.loads(next(catalog.stdout))
        for line in catalog.stdout:
            record = json.loads(line)
            path = record["path"]
            if not re.fullmatch(r"/[a-z0-9-]*", path) or path in paths:
                raise ValueError(f"Duplicate or invalid route: {path}")
            paths.add(path)
            if record.get("sitemap"):
                if not record["meta"]["index"] or record["meta"]["canonical"] != site["siteUrl"] + path.rstrip("/"):
                    raise ValueError(f"Invalid sitemap candidate: {path}")
                sitemap.append((path, record.get("lastmod")))
            if record.get("legacy"):
                redirects[record["legacy"]] = path
            html = template.render(site=site, assets=assets, note=workflow_parts(notes.get(path[1:], "")), **record)
            (DIST / ((path[1:] or "index") + ".html")).write_text(html, encoding="utf-8")
            if path == "/":
                not_found = dict(record, path="/404", schemas=[], meta={"title":"Page not found | CodeConvert",
                    "description":"This page could not be found.", "index":False}, body=env.get_template("404.html").render())
                (DIST / "404.html").write_text(template.render(site=site, assets=assets, **not_found), encoding="utf-8")
        if catalog.wait():
            raise RuntimeError("Could not build the tool catalog")
    write_sitemap(site["siteUrl"], sitemap)
    (DIST / "robots.txt").write_text(f"User-agent: *\nAllow: /\n\nSitemap: {site['siteUrl']}/sitemap.xml\n")
    for target in redirects.values():
        if target.split("?")[0] not in paths:
            raise ValueError(f"Missing redirect destination: {target}")
    # Exact legacy redirects share one generated map with the local server and Netlify edge handler.
    (BUILD / "redirects.json").write_text(json.dumps(redirects))
    rules = [
        f"https://{host}/* {site['siteUrl']}/:splat 301!"
        for host in ["codeconvenet.netlify.app", "main--codeconvenet.netlify.app"]
    ]
    rules.extend(f"{path} {path}.html 200" for path in sorted(paths) if path != "/")
    (DIST / "_redirects").write_text("\n".join(rules) + "\n")
    print(f"Built {len(paths)} static pages, {len(sitemap)} sitemap URLs and {len(redirects)} legacy redirects.")


if __name__ == "__main__":
    build()
