import { beforeEach, describe, expect, it, vi } from "vitest";
import { getArchivePosts } from "@/lib/page-archive";
import type { PageArchiveBlock } from "@/lib/pages";
import { getPosts } from "@/lib/payload-cms";
import type { Post } from "@/lib/payload-types";

vi.mock("@/lib/payload-cms", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/payload-cms")>();
  return { ...actual, getPosts: vi.fn() };
});

const post = { id: 8, title: "Selected post", slug: "selected" } as Post;

beforeEach(() => {
  vi.mocked(getPosts).mockReset();
});

describe("getArchivePosts", () => {
  it("loads all posts in the requested locale with the CMS limit", async () => {
    vi.mocked(getPosts).mockResolvedValue([post]);
    const block: PageArchiveBlock = {
      blockType: "archive",
      populateBy: "collection",
      relationTo: "posts",
      limit: 7,
    };

    await expect(getArchivePosts(block, "id")).resolves.toEqual([post]);
    expect(getPosts).toHaveBeenCalledWith({ locale: "id", limit: 7 });
  });

  it("loads posts matching selected categories and uses backend default limit", async () => {
    vi.mocked(getPosts).mockResolvedValue([post]);
    const block: PageArchiveBlock = {
      blockType: "archive",
      populateBy: "collection",
      relationTo: "posts",
      categories: [4, { id: 9 }],
    };

    await expect(getArchivePosts(block, "en")).resolves.toEqual([post]);
    expect(getPosts).toHaveBeenCalledWith({
      locale: "en",
      limit: 3,
      categories: [4, 9],
    });
  });

  it("defaults a null relation target to posts", async () => {
    vi.mocked(getPosts).mockResolvedValue([post]);
    const block: PageArchiveBlock = {
      blockType: "archive",
      populateBy: "collection",
      relationTo: null,
      limit: 5,
    };

    await expect(getArchivePosts(block)).resolves.toEqual([post]);
    expect(getPosts).toHaveBeenCalledWith({ limit: 5 });
  });

  it("renders populated selected docs in CMS order without querying the collection", async () => {
    const secondPost = { ...post, id: 2, title: "Second post" } as Post;
    const block: PageArchiveBlock = {
      blockType: "archive",
      populateBy: "selection",
      relationTo: "posts",
      selectedDocs: [
        { relationTo: "posts", value: post },
        { relationTo: "posts", value: 12 },
        { relationTo: "posts", value: secondPost },
      ],
      limit: 1,
    };

    await expect(getArchivePosts(block, "id")).resolves.toEqual([
      post,
      secondPost,
    ]);
    expect(getPosts).not.toHaveBeenCalled();
  });
});
