import { beforeEach, describe, expect, it, vi } from "vitest";
import { getPublishedPageBySlug } from "@/lib/cms-pages";

const page = {
  id: 8,
  title: "Contact",
  slug: "contact",
  hero: { type: "none" },
  layout: [],
  _status: "published" as const,
};

describe("getPublishedPageBySlug", () => {
  beforeEach(() => {
    vi.stubGlobal("fetch", vi.fn());
  });

  it("returns a published page by localized slug", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ docs: [page] }), { status: 200 }),
    );

    await expect(getPublishedPageBySlug("contact", "id")).resolves.toEqual(
      page,
    );
  });

  it("returns null when no page matches the slug", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ docs: [] }), { status: 200 }),
    );

    await expect(getPublishedPageBySlug("missing", "en")).resolves.toBeNull();
  });

  it("returns null for an unpublished page", async () => {
    vi.mocked(fetch).mockResolvedValue(
      new Response(JSON.stringify({ docs: [{ ...page, _status: "draft" }] }), {
        status: 200,
      }),
    );

    await expect(getPublishedPageBySlug("contact", "en")).resolves.toBeNull();
  });
});
