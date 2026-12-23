import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPageBySlug } from "@/lib/payload-cms";

const page = {
  id: 8,
  title: "Contact",
  slug: "contact",
  hero: { type: "none" },
  layout: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

describe("getPageBySlug", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("requests the localized page by slug and returns the first match", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ docs: [page] }), { status: 200 }),
    );

    await expect(getPageBySlug("contact", "id")).resolves.toEqual(page);

    const requestedUrl = vi.mocked(fetch).mock.calls[0]?.[0];
    expect(requestedUrl?.toString()).toBe(
      "https://fityannugroho-cms.vercel.app/api/pages?depth=2&where%5Bslug%5D%5Bequals%5D=contact&locale=id",
    );
  });

  it("returns null when the slug has no page in the requested locale", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ docs: [] }), { status: 200 }),
    );

    await expect(getPageBySlug("missing", "en")).resolves.toBeNull();
  });

  it("returns null when Payload responds with an error", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response("Not found", { status: 404 }),
    );

    await expect(getPageBySlug("missing", "en")).resolves.toBeNull();
  });
});
