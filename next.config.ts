import type { NextConfig } from "next";

// Supabase Storage is the only other origin: the PDF viewer's <iframe>
// loads a signed URL from it, and admins upload straight to it.
const supabaseOrigin = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
const isDev = process.env.NODE_ENV === "development";

// Nonce-based script-src (Next's stricter option) forces every page into
// dynamic rendering — not worth that trade here since there's no XSS sink
// in this app to begin with (no dangerouslySetInnerHTML, all user content
// goes through JSX's default escaping). 'unsafe-inline' is required
// because Next.js injects its own inline hydration/RSC-payload scripts;
// this is Next's own documented default CSP shape for apps not using
// per-request nonces. 'unsafe-eval' only in dev — React uses eval there
// to reconstruct server error stacks in the browser, never in production.
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self' data:",
  `connect-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  `frame-src 'self'${supabaseOrigin ? ` ${supabaseOrigin}` : ""}`,
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join("; ");

// Developer View: on in `next dev`; in builds only when NEXT_PUBLIC_DEV_VIEW is "true"
// (everything) or "public" (the live site: security controls and findings left out).
const devViewMode = process.env.NEXT_PUBLIC_DEV_VIEW;
const devViewOn =
  devViewMode === "true" ||
  devViewMode === "public" ||
  (process.env.NODE_ENV !== "production" && devViewMode !== "false");
const devViewAliases: Record<string, string> = !devViewOn
  ? { "@/dev-view/mount": "./dev-view/disabled.tsx", "@/dev-view/header-button": "./dev-view/disabled.tsx" }
  : devViewMode === "public"
    ? { "@/dev-view/architecture.json": "./dev-view/architecture.public.json" }
    : {};

const nextConfig: NextConfig = {
  // Developer View (docs/DEVELOPER_VIEW.md): the flag is always defined, and when the
  // view is off its two entry points resolve to a stub that renders nothing, so
  // production builds contain none of its code or data.
  env: { NEXT_PUBLIC_DEV_VIEW: process.env.NEXT_PUBLIC_DEV_VIEW ?? "" },
  turbopack: { resolveAlias: devViewAliases },
  // The Express backend this replaced set these via middleware — carrying
  // them forward, since Next.js doesn't set any of them by default.
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "Content-Security-Policy", value: CSP },
        ],
      },
    ];
  },
};

export default nextConfig;
