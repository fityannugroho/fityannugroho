import type { SupportedLocale } from "@/lib/i18n";
import { getPageBySlug } from "@/lib/payload-cms";

export async function getPublishedPageBySlug(
  slug: string,
  locale: SupportedLocale,
) {
  const page = await getPageBySlug(slug, locale);
  return page?._status === "published" ? page : null;
}
