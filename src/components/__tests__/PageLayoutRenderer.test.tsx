import { render, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import PageLayoutRenderer from "@/components/PageLayoutRenderer";
import { loadPageArchives } from "@/lib/page-archive";
import type {
  PageAccordionBlock,
  PageArchiveBlock,
  PageCallToActionBlock,
  PageContentBlock,
  PageFormBlock,
  PageLayoutBlock,
  PageMediaBlock,
  PageRichText,
} from "@/lib/pages";
import { getPosts } from "@/lib/payload-cms";
import type { Form, Media, Post } from "@/lib/payload-types";

vi.mock("@/lib/payload-cms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payload-cms")>();
  return { ...actual, getPosts: vi.fn() };
});

beforeEach(() => {
  vi.mocked(getPosts).mockReset();
});

afterEach(() => {
  Object.defineProperty(window, "turnstile", {
    configurable: true,
    value: undefined,
  });
});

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
  id: 20,
  alt: "Layout image",
  caption: richText("Image caption") as unknown as NonNullable<
    Media["caption"]
  >,
  url: "/media/layout.webp",
  filename: "layout.webp",
  mimeType: "image/webp",
  width: 1200,
  height: 800,
  createdAt: "2026-01-01T00:00:00.000Z",
  updatedAt: "2026-01-01T00:00:00.000Z",
};

function renderBlocks(
  blocks: PageLayoutBlock[],
  archives: ReadonlyMap<string, Post[]> = new Map(),
) {
  return render(<PageLayoutRenderer blocks={blocks} archives={archives} />);
}

function post(id: number, title: string, slug: string): Post {
  return {
    id,
    title,
    slug,
    content: richText(title),
    createdAt: "2026-01-10T00:00:00.000Z",
    updatedAt: "2026-01-10T00:00:00.000Z",
  } as unknown as Post;
}

function form(): Form {
  return {
    id: 42,
    title: "Contact form",
    fields: [
      {
        blockType: "text",
        name: "name",
        label: "Name",
        required: true,
      },
    ],
    createdAt: "2026-01-10T00:00:00.000Z",
    updatedAt: "2026-01-10T00:00:00.000Z",
  } as Form;
}

describe("Payload page layout renderer", () => {
  it("renders content columns with configured sizes and nested rich text", () => {
    const block: PageContentBlock = {
      blockType: "content",
      style: "plain",
      columns: [
        { size: "oneThird", richText: richText("One third column") },
        { size: "half", richText: richText("Half column") },
        { size: "twoThirds", richText: richText("Two thirds column") },
        { size: "full", richText: richText("Full column") },
      ],
    };
    const { container, getByText } = renderBlocks([block]);

    expect(getByText("One third column")).toBeTruthy();
    expect(getByText("Half column")).toBeTruthy();
    expect(getByText("Two thirds column")).toBeTruthy();
    expect(getByText("Full column")).toBeTruthy();
    expect(container.querySelector(".lg\\:col-span-4")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-6")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-8")).not.toBeNull();
    expect(container.querySelector(".lg\\:col-span-12")).not.toBeNull();
  });

  it("renders boxed content with its configured link", () => {
    const block: PageContentBlock = {
      blockType: "content",
      style: "boxed",
      columns: [
        {
          size: "full",
          richText: richText("Boxed content"),
          enableLink: true,
          link: {
            type: "custom",
            url: "/contact",
            label: "Contact us",
            appearance: "outline",
          },
        },
      ],
    };
    const { container, getByText } = renderBlocks([block]);

    expect(getByText("Boxed content")).toBeTruthy();
    expect(container.querySelector('a[href="/contact"]')?.textContent).toBe(
      "Contact us",
    );
  });

  it("renders CTA rich text and custom/reference links", () => {
    const block: PageCallToActionBlock = {
      blockType: "cta",
      richText: richText("Ready to talk?"),
      links: [
        {
          id: "custom",
          link: {
            type: "custom",
            url: "/contact",
            label: "Contact",
            appearance: "default",
          },
        },
        {
          id: "reference",
          link: {
            type: "reference",
            reference: {
              relationTo: "pages",
              value: { id: 3, title: "About", slug: "about" },
            },
            label: "About",
            appearance: "outline",
            newTab: true,
          },
        },
      ],
    };
    const { container, getByText } = renderBlocks([block]);

    expect(getByText("Ready to talk?")).toBeTruthy();
    expect(container.querySelector('a[href="/contact"]')?.textContent).toBe(
      "Contact",
    );
    const reference = container.querySelector('a[href="/about"]');
    expect(reference?.textContent).toBe("About");
    expect(reference?.getAttribute("target")).toBe("_blank");
  });

  it("renders CTA link group responsively for two links and keeps single link", () => {
    const twoLinks: PageCallToActionBlock = {
      blockType: "cta",
      richText: richText("Two actions"),
      links: [
        {
          id: "first",
          link: {
            type: "custom",
            url: "/contact",
            label: "Contact me",
            appearance: "default",
          },
        },
        {
          id: "second",
          link: {
            type: "custom",
            url: "/projects",
            label: "See my portfolio",
            appearance: "outline",
          },
        },
      ],
    };
    const { container, getByText, rerender } = renderBlocks([twoLinks]);

    expect(getByText("Contact me")).toBeTruthy();
    expect(getByText("See my portfolio")).toBeTruthy();
    expect(container.querySelector('a[href="/contact"]')?.textContent).toBe(
      "Contact me",
    );
    expect(container.querySelector('a[href="/projects"]')?.textContent).toBe(
      "See my portfolio",
    );

    const linkGroup =
      container.querySelector('a[href="/contact"]')?.parentElement;
    expect(linkGroup).not.toBeNull();
    expect(linkGroup?.className).toContain("flex-col");
    expect(linkGroup?.className).toContain("md:flex-row");
    expect(linkGroup?.className).toContain("flex-wrap");
    expect(linkGroup?.className).toContain("gap-4");

    const singleLink: PageCallToActionBlock = {
      blockType: "cta",
      richText: richText("One action"),
      links: [
        {
          id: "only",
          link: {
            type: "custom",
            url: "/hello",
            label: "Say hello",
            appearance: "default",
          },
        },
      ],
    };
    rerender(<PageLayoutRenderer blocks={[singleLink]} archives={new Map()} />);

    expect(getByText("Say hello")).toBeTruthy();
    expect(container.querySelector('a[href="/hello"]')?.textContent).toBe(
      "Say hello",
    );
    const singleGroup =
      container.querySelector('a[href="/hello"]')?.parentElement;
    expect(singleGroup?.className).toContain("md:flex-row");
    expect(container.querySelectorAll("a")).toHaveLength(1);
  });

  it("renders media and nested rich-text caption", () => {
    const block: PageMediaBlock = { blockType: "mediaBlock", media };
    const { container, getByText } = renderBlocks([block]);

    expect(container.querySelector("img")?.getAttribute("alt")).toBe(
      "Layout image",
    );
    expect(getByText("Image caption")).toBeTruthy();
  });

  it.each(["centered", "full", "split"] as const)(
    "renders accordion layout %s",
    (layout) => {
      const block: PageAccordionBlock = {
        blockType: "accordion",
        layout,
        enableIntro: true,
        introContent: richText("Accordion introduction"),
        items: [
          {
            id: "first",
            title: "First question",
            content: richText("First answer"),
          },
          {
            id: "second",
            title: "Second question",
            content: richText("Second answer"),
          },
        ],
      };
      const { container, getByText } = renderBlocks([block]);

      expect(
        container
          .querySelector("[data-accordion-layout]")
          ?.getAttribute("data-accordion-layout"),
      ).toBe(layout);
      expect(getByText("Accordion introduction")).toBeTruthy();
      expect(getByText("First question")).toBeTruthy();
      expect(getByText("First answer")).toBeTruthy();
      expect(getByText("Second question")).toBeTruthy();
      expect(getByText("Second answer")).toBeTruthy();
      expect(container.querySelectorAll("details")).toHaveLength(2);
    },
  );

  it("keeps accordion intro hidden when disabled but renders all items", () => {
    const block: PageAccordionBlock = {
      blockType: "accordion",
      layout: "centered",
      enableIntro: false,
      introContent: richText("Disabled introduction"),
      items: [{ title: "Question", content: richText("Answer") }],
    };
    const { queryByText, getByText } = renderBlocks([block]);

    expect(queryByText("Disabled introduction")).toBeNull();
    expect(getByText("Question")).toBeTruthy();
    expect(getByText("Answer")).toBeTruthy();
  });

  it("loads and renders collection archives through the registry", async () => {
    const archivePost = post(11, "Filtered article", "filtered-article");
    vi.mocked(getPosts).mockResolvedValue([archivePost]);
    const block: PageArchiveBlock = {
      blockType: "archive",
      id: "collection-archive",
      populateBy: "collection",
      relationTo: "posts",
      categories: [{ id: 5 }],
      limit: 3,
      introContent: richText("Filtered writing"),
    };
    const archives = await loadPageArchives([block], "id");
    const { container, getByText } = renderBlocks([block], archives);

    expect(getByText("Filtered writing")).toBeTruthy();
    expect(getByText("Filtered article")).toBeTruthy();
    expect(
      container.querySelector('a[href="/blog/filtered-article"]'),
    ).not.toBeNull();
    expect(getPosts).toHaveBeenCalledWith({
      locale: "id",
      limit: 3,
      categories: [5],
    });
  });

  it("loads and renders selected archive docs without a collection query", async () => {
    const selectedPost = post(12, "Selected article", "selected-article");
    const block: PageArchiveBlock = {
      blockType: "archive",
      id: "selected-archive",
      populateBy: "selection",
      relationTo: "posts",
      selectedDocs: [{ relationTo: "posts", value: selectedPost }],
    };
    const archives = await loadPageArchives([block], "en");
    const { container, getByText } = renderBlocks([block], archives);

    expect(getByText("Selected article")).toBeTruthy();
    expect(
      container.querySelector('a[href="/blog/selected-article"]'),
    ).not.toBeNull();
    expect(getPosts).not.toHaveBeenCalled();
  });

  it("renders populated forms with their layout and Turnstile site key", async () => {
    const turnstile = {
      render: vi.fn(
        (
          _container: HTMLElement,
          _options: { sitekey: string; language?: string },
        ) => "widget-id",
      ),
      reset: vi.fn(),
      remove: vi.fn(),
    };
    Object.defineProperty(window, "turnstile", {
      configurable: true,
      value: turnstile,
    });
    const block: PageFormBlock = {
      blockType: "formBlock",
      id: "contact-form",
      form: form(),
      layout: "split",
      enableIntro: true,
      introContent: richText("Send us a message"),
    };
    const { container, getByLabelText, getByText } = render(
      <PageLayoutRenderer
        blocks={[block]}
        archives={new Map()}
        turnstileSiteKey="public-site-key"
        locale="id"
      />,
    );

    expect(
      container.querySelector('[data-form-layout="split"]'),
    ).not.toBeNull();
    expect(getByText("Send us a message")).toBeTruthy();
    expect(getByLabelText(/Name/)).toBeTruthy();
    await waitFor(() => expect(turnstile.render).toHaveBeenCalledOnce());
    expect(turnstile.render.mock.calls[0]?.[1].sitekey).toBe("public-site-key");
    expect(turnstile.render.mock.calls[0]?.[1].language).toBe("id");
  });

  it("leaves an unpopulated formBlock pending without a placeholder", () => {
    const pendingBlocks = [
      { blockType: "formBlock", form: 2, layout: "centered" },
    ] as unknown as PageLayoutBlock[];
    const { container } = renderBlocks(pendingBlocks);

    expect(container.firstChild).toBeNull();
  });
});
