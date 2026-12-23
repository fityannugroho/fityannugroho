import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import PageHeroRenderer from "@/components/PageHeroRenderer";
import type { PageHero, PageRichText } from "@/lib/pages";
import type { Media } from "@/lib/payload-types";

function richText(value: string): PageRichText {
  return {
    root: {
      type: "root",
      children: [
        {
          type: "paragraph",
          children: [
            {
              type: "text",
              detail: 0,
              format: 0,
              mode: "normal",
              style: "",
              text: value,
              version: 1,
            },
          ],
          direction: "ltr",
          format: "",
          indent: 0,
          version: 1,
        },
      ],
      direction: "ltr",
      format: "",
      indent: 0,
      version: 1,
    },
  } as unknown as PageRichText;
}

const media: Media = {
  id: 12,
  alt: "Hero art",
  url: "/media/hero.webp",
  filename: "hero.webp",
  mimeType: "image/webp",
  width: 1600,
  height: 900,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

const links = [
  {
    id: "contact-link",
    link: {
      type: "custom" as const,
      url: "/contact",
      label: "Contact",
      appearance: "outline" as const,
      newTab: true,
    },
  },
];

function renderHero(hero: PageHero | null) {
  return render(<PageHeroRenderer hero={hero} />);
}

describe("Payload page hero renderer", () => {
  it("renders no hero for none, including no implicit page title", () => {
    const { container } = renderHero({
      type: "none",
      richText: richText("Unused hero text"),
      links,
      media,
    });

    expect(container.firstChild).toBeNull();
    expect(container.querySelector("h1")).toBeNull();
    expect(container.textContent).toBe("");
  });

  it("renders low-impact rich text without media or links", () => {
    const { container, getByText } = renderHero({
      type: "lowImpact",
      richText: richText("Low impact heading"),
      links,
      media,
    });

    expect(
      container.querySelector('[data-hero-mode="lowImpact"]'),
    ).not.toBeNull();
    expect(getByText("Low impact heading")).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
    expect(container.querySelector("a")).toBeNull();
  });

  it("renders medium-impact rich text, media, and links", () => {
    const { container, getByText } = renderHero({
      type: "mediumImpact",
      richText: richText("Medium impact heading"),
      links,
      media,
    });

    expect(
      container.querySelector('[data-hero-mode="mediumImpact"]'),
    ).not.toBeNull();
    expect(getByText("Medium impact heading")).toBeTruthy();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe(
      "Hero art",
    );
    expect(
      container.querySelector('a[href="/contact"]')?.getAttribute("target"),
    ).toBe("_blank");
  });

  it("renders high-impact rich text over media with linked actions", () => {
    const { container, getByText } = renderHero({
      type: "highImpact",
      richText: richText("High impact heading"),
      links,
      media,
    });

    expect(
      container.querySelector('[data-hero-mode="highImpact"]'),
    ).not.toBeNull();
    expect(getByText("High impact heading")).toBeTruthy();
    expect(container.querySelector("img")?.getAttribute("alt")).toBe(
      "Hero art",
    );
    const action = container.querySelector('a[href="/contact"]');
    expect(action?.textContent).toBe("Contact");
    expect(action?.getAttribute("rel")).toBe("noopener noreferrer");
  });

  it("renders nothing when hero type is null", () => {
    const { container } = renderHero({
      type: null,
      richText: richText("Unused hero text"),
      links,
      media,
    });

    expect(container.firstChild).toBeNull();
  });

  it("renders nothing when hero data is absent", () => {
    const { container } = renderHero(null);
    expect(container.firstChild).toBeNull();
  });
});
