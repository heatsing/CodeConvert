// Used by the static preview and by Netlify for requests to historical URLs.
export function redirectTarget(url, legacy) {
  if (
    ["codeconvenet.netlify.app", "main--codeconvenet.netlify.app"].includes(
      url.hostname,
    )
  ) {
    return {
      status: 301,
      location: "https://codeconvert.net" + url.pathname + url.search,
    };
  }
  const path = url.pathname;
  const clean = path.replace(/\/+$/, "").replace(/\.html$/i, "") || "/";
  const normalized = clean === "/index" ? "/" : clean.toLowerCase();
  if (!/^\/[a-z0-9/-]*$/i.test(clean) || path.startsWith("//")) return;
  const destination = Object.hasOwn(legacy, normalized)
    ? legacy[normalized]
    : undefined;
  if (destination) {
    const target = new URL(destination, url.origin);
    const fixed = new Set(target.searchParams.keys());
    for (const [key, value] of url.searchParams)
      if (!fixed.has(key)) target.searchParams.append(key, value);
    return { status: 308, location: target.pathname + target.search };
  }
  if (normalized !== path)
    return { status: 308, location: normalized + url.search };
}
