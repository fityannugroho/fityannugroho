import {
  PUBLIC_PAYLOAD_CMS_URL,
  PUBLIC_TURNSTILE_SITE_KEY,
  UMAMI_SCRIPT_URL,
} from "astro:env/client";
import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (_, next) => {
  const response = await next();
  const contentType = response.headers.get("content-type");
  if (contentType?.includes("text/html")) {
    response.headers.set("Cache-Control", "private, no-cache");
    response.headers.set("Vary", "Cookie");

    // Security headers
    response.headers.set("X-Content-Type-Options", "nosniff");
    response.headers.set("X-Frame-Options", "SAMEORIGIN");
    response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
    response.headers.set(
      "Permissions-Policy",
      "camera=(), microphone=(), geolocation=()",
    );

    // Content Security Policy
    response.headers.set(
      "Content-Security-Policy",
      buildCSP(
        UMAMI_SCRIPT_URL,
        PUBLIC_PAYLOAD_CMS_URL,
        PUBLIC_TURNSTILE_SITE_KEY,
      ),
    );
  }
  return response;
});

export function buildCSP(
  umamiScriptUrl: string | undefined,
  cmsUrl: string | undefined,
  turnstileSiteKey?: string | undefined,
): string {
  const scriptSrc = ["'self'", "'unsafe-inline'"];
  if (umamiScriptUrl) {
    try {
      const url = new URL(umamiScriptUrl);
      scriptSrc.push(url.origin);
    } catch {
      // ignore invalid URL
    }
  }

  const imgSrc = ["'self'", "data:", "https:"];
  if (cmsUrl) {
    try {
      const cmsOrigin = new URL(cmsUrl).origin;
      if (cmsOrigin !== "null") imgSrc.push(cmsOrigin);
    } catch {
      // ignore invalid URL
    }
  }

  const frameSrc = ["'self'", "https://www.youtube.com"];
  const connectSrc = ["'self'", "https://api.github.com"];

  if (turnstileSiteKey) {
    scriptSrc.push("https://challenges.cloudflare.com");
    frameSrc.push("https://challenges.cloudflare.com");
    connectSrc.push("https://challenges.cloudflare.com");
  }

  const directives = {
    "default-src": ["'self'"],
    "script-src": scriptSrc,
    "style-src": ["'self'", "'unsafe-inline'"],
    "frame-src": frameSrc,
    "frame-ancestors": ["'self'"],
    "img-src": imgSrc,
    "connect-src": connectSrc,
  };

  return Object.entries(directives)
    .map(([key, values]) => `${key} ${values.join(" ")}`)
    .join("; ");
}
