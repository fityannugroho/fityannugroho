import type { SupportedLocale } from "./i18n";
import type { PageArchiveBlock, PageLayoutBlock } from "./pages";
import { getPosts } from "./payload-cms";
import type { Post } from "./payload-types";

export async function getArchivePosts(
  block: PageArchiveBlock,
  locale?: SupportedLocale,
): Promise<Post[]> {
  if (block.populateBy === "selection") {
    return (block.selectedDocs ?? []).flatMap(({ value }) =>
      value && typeof value === "object" ? [value] : [],
    );
  }

  const relationTo = block.relationTo ?? "posts";
  if (relationTo !== "posts") {
    return [];
  }

  const categories = (block.categories ?? []).map((category) =>
    typeof category === "object" ? category.id : category,
  );

  return getPosts({
    ...(locale && { locale }),
    limit: block.limit || 3,
    ...(categories.length > 0 && { categories }),
  });
}

export async function loadPageArchives(
  blocks: PageLayoutBlock[],
  locale?: SupportedLocale,
): Promise<Map<string, Post[]>> {
  const archiveBlocks = blocks.flatMap((block, index) =>
    block.blockType === "archive"
      ? [{ key: block.id ?? `block-${index}`, block }]
      : [],
  );
  const postsByArchive = await Promise.all(
    archiveBlocks.map(({ block }) => getArchivePosts(block, locale)),
  );

  return new Map(
    archiveBlocks.map(({ key }, index) => [key, postsByArchive[index] ?? []]),
  );
}
