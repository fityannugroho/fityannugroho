import { PUBLIC_PAYLOAD_CMS_URL } from "astro:env/client";
import { describe, expect, it } from "vitest";
import { buildCSP, onRequest } from "@/middleware";

function parseDirectives(policy: string): Record<string, string[]> {
  return Object.fromEntries(
    policy.split("; ").map((directive) => {
      const [name, ...sources] = directive.split(" ");
      return [name, sources];
    }),
  );
}

describe("buildCSP", () => {
  it("allows same-origin and YouTube frames but only same-origin ancestors", () => {
    const directives = parseDirectives(buildCSP(undefined, undefined));

    expect(directives["frame-src"]).toEqual([
      "'self'",
      "https://www.youtube.com",
    ]);
    expect(directives["frame-ancestors"]).toEqual(["'self'"]);
  });

  it("adds the configured CMS origin to image sources", () => {
    const directives = parseDirectives(
      buildCSP(undefined, "http://cms.example:3000/path"),
    );

    expect(directives["img-src"]).toEqual([
      "'self'",
      "data:",
      "https:",
      "http://cms.example:3000",
    ]);
  });

  it.each(["", "not a URL"])(
    "ignores empty or invalid CMS URLs: %s",
    (cmsUrl) => {
      const directives = parseDirectives(buildCSP(undefined, cmsUrl));

      expect(directives["img-src"]).toEqual(["'self'", "data:", "https:"]);
    },
  );

  it("ignores an opaque CMS URL so null is not added to img-src", () => {
    const directives = parseDirectives(
      buildCSP(undefined, "data:text/plain,cms"),
    );

    expect(directives["img-src"]).toEqual(["'self'", "data:", "https:"]);
  });

  it("includes Turnstile origins when site key is configured", () => {
    const directives = parseDirectives(
      buildCSP(undefined, undefined, "site-key"),
    );

    expect(directives["script-src"]).toContain(
      "https://challenges.cloudflare.com",
    );
    expect(directives["frame-src"]).toContain(
      "https://challenges.cloudflare.com",
    );
    expect(directives["connect-src"]).toContain(
      "https://challenges.cloudflare.com",
    );
  });

  it.each(["", undefined])(
    "omits Turnstile origins when site key is missing: %s",
    (turnstileSiteKey) => {
      const directives = parseDirectives(
        buildCSP(undefined, undefined, turnstileSiteKey),
      );

      expect(directives["script-src"]).not.toContain(
        "https://challenges.cloudflare.com",
      );
      expect(directives["frame-src"]).not.toContain(
        "https://challenges.cloudflare.com",
      );
      expect(directives["connect-src"]).not.toContain(
        "https://challenges.cloudflare.com",
      );
    },
  );
});

describe("onRequest security headers", () => {
  it("keeps HTML same-origin embeddable and includes the configured CMS origin", async () => {
    const context = {} as Parameters<typeof onRequest>[0];
    const response = (await onRequest(
      context,
      async () =>
        new Response("<html></html>", {
          headers: { "content-type": "text/html; charset=utf-8" },
        }),
    )) as Response;

    const policy = response.headers.get("Content-Security-Policy") ?? "";

    expect(response.headers.get("X-Frame-Options")).toBe("SAMEORIGIN");
    expect(policy).toContain("frame-ancestors 'self'");
    expect(parseDirectives(policy)["img-src"]).toContain(
      new URL(PUBLIC_PAYLOAD_CMS_URL).origin,
    );
  });
});
