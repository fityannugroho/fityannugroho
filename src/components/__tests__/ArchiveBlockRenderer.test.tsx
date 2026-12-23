import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import ArchiveBlockRenderer from "@/components/ArchiveBlockRenderer";
import type { PageArchiveBlock, PageRichText } from "@/lib/pages";
import type { Post } from "@/lib/payload-types";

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

describe("ArchiveBlockRenderer", () => {
  it("renders intro rich text and cards for the supplied posts", () => {
    const block: PageArchiveBlock = {
      blockType: "archive",
      id: "archive-1",
      introContent: richText("Recent writing"),
      populateBy: "collection",
      relationTo: "posts",
    };
    const { container, getByText } = render(
      <ArchiveBlockRenderer
        block={block}
        posts={[
          post(1, "First article", "first-article"),
          post(2, "Second article", "second-article"),
        ]}
      />,
    );

    expect(container.querySelector("#block-archive-1")).not.toBeNull();
    expect(getByText("Recent writing")).toBeTruthy();
    expect(getByText("First article")).toBeTruthy();
    expect(getByText("Second article")).toBeTruthy();
    expect(
      container.querySelector('a[href="/blog/first-article"]'),
    ).not.toBeNull();
    expect(container.querySelectorAll(".col-span-4")).toHaveLength(2);
  });

  it("renders no placeholder when there are no posts or intro", () => {
    const block: PageArchiveBlock = {
      blockType: "archive",
      populateBy: "selection",
      selectedDocs: [],
    };
    const { container, queryByText } = render(
      <ArchiveBlockRenderer block={block} posts={[]} />,
    );

    expect(container.querySelector(".grid")).not.toBeNull();
    expect(queryByText(/no posts/i)).toBeNull();
  });
});
