import redirects from "../../build/redirects.json" with { type: "json" };
import { redirectTarget } from "../../sitegen/redirect.mjs";

export default function legacyUrls(request) {
  const target = redirectTarget(new URL(request.url), redirects);
  if (target)
    return new Response(null, {
      status: target.status,
      headers: { Location: target.location },
    });
}
