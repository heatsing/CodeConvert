import jsonFormats from "./data/json-to-any-formats.json" with { type: "json" };

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  async redirects() {
    return [
      { source: "/morse-decode", destination: "/morse-code-decoder", permanent: true },
      { source: "/base64-to-json", destination: "/base64-encode?mode=decode-json", permanent: true },
      ...jsonFormats.flatMap(({ id, legacy }) => legacy.map((slug) => ({
        source: `/${slug}`, destination: `/json-to-any?format=${id}`, permanent: true
      })))
    ];
  },
  async headers() {
    const isDevelopment = process.env.NODE_ENV === "development";
    const contentSecurityPolicy = [
      "default-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      `script-src 'self' 'unsafe-inline'${isDevelopment ? " 'unsafe-eval'" : ""} https://www.googletagmanager.com`,
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob: https://www.google-analytics.com",
      "font-src 'self' data:",
      `connect-src 'self'${isDevelopment ? " ws: wss:" : ""} https://www.google-analytics.com https://region1.google-analytics.com`,
      "worker-src 'self' blob:",
      ...(!isDevelopment ? ["upgrade-insecure-requests"] : [])
    ].join("; ");

    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          ...(!isDevelopment ? [{ key: "Strict-Transport-Security", value: "max-age=31536000" }] : [])
        ]
      },
      {
        source: "/ocr-assets/worker.min.js",
        headers: [{
          key: "Content-Security-Policy",
          value: "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; connect-src 'self'; object-src 'none'"
        }]
      }
    ];
  }
};

export default nextConfig;
