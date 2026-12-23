import type { PageHero } from "@/lib/pages";
import { getImageSrc } from "@/lib/payload-cms";
import { cn } from "@/lib/utils";
import { Link } from "./Link";
import Media from "./Media";
import RichText from "./RichText";

type HeroLink = NonNullable<NonNullable<PageHero["links"]>[number]>["link"];

type Props = {
  hero: PageHero | null;
};

function getHref(link: HeroLink): string | undefined {
  if (link.type === "reference") {
    const reference = link.reference;
    if (
      reference &&
      typeof reference.value === "object" &&
      reference.value.slug
    ) {
      return reference.relationTo === "pages"
        ? `/${reference.value.slug}`
        : `/blog/${reference.value.slug}`;
    }
  }

  return link.url || undefined;
}

function HeroLinks({
  links,
  centered = false,
}: {
  links: PageHero["links"];
  centered?: boolean;
}) {
  if (!links?.length) {
    return null;
  }

  return (
    <ul className={cn("flex flex-wrap gap-4", centered && "md:justify-center")}>
      {links.map(({ id, link }) => {
        const href = getHref(link);
        if (!href) {
          return null;
        }

        const appearance = link.appearance ?? "default";
        const variant = appearance === "transparent" ? "ghost" : appearance;
        const className =
          appearance === "transparent"
            ? "border border-white/60 bg-transparent text-inherit hover:bg-white/10 hover:text-inherit"
            : undefined;

        return (
          <li key={id ?? `${link.label}-${href}`}>
            <Link
              href={href}
              variant={variant}
              className={className}
              target={link.newTab ? "_blank" : undefined}
              rel={link.newTab ? "noopener noreferrer" : undefined}
            >
              {link.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function PageHeroRenderer({ hero }: Props) {
  if (!hero?.type || hero.type === "none") {
    return null;
  }

  const richText = hero.richText ? (
    <RichText data={hero.richText} enableGutter={false} />
  ) : null;
  const media =
    hero.media && typeof hero.media === "object" ? hero.media : null;

  switch (hero.type) {
    case "highImpact":
      return (
        <section
          aria-label="Page introduction"
          className="relative isolate -mt-[72px] flex min-h-screen max-h-[800px] items-center justify-center overflow-hidden text-white"
          data-hero-mode="highImpact"
          data-theme="dark"
        >
          {media?.url && (
            <div
              className="absolute inset-0 z-0 h-full w-full"
              aria-hidden="true"
            >
              <img
                src={getImageSrc(media.url)}
                alt={media.alt || media.filename || ""}
                className="h-full w-full object-cover"
                width={media.width ?? undefined}
                height={media.height ?? undefined}
                fetchPriority="high"
              />
            </div>
          )}
          <div className="container relative z-10 mt-4 mb-8 flex items-center justify-center">
            <div className="max-w-146 md:text-center">
              {richText && <div className="mb-6">{richText}</div>}
              <HeroLinks links={hero.links} centered />
            </div>
          </div>
        </section>
      );

    case "mediumImpact":
      return (
        <section
          className="container mb-8 grid min-h-[50vh] grid-cols-1 place-content-center lg:min-h-[70vh] lg:grid-cols-2 lg:items-center"
          data-hero-mode="mediumImpact"
        >
          <div className="py-12 lg:py-16 lg:pr-8 lg:mb-4">
            {richText && <div className="mb-6">{richText}</div>}
            <HeroLinks links={hero.links} />
          </div>
          {media && (
            <Media
              media={media}
              className="mx-auto max-h-160 object-contain py-2"
            />
          )}
        </section>
      );

    case "lowImpact":
      return (
        <section
          className="container py-12 md:text-center"
          data-hero-mode="lowImpact"
        >
          {richText}
        </section>
      );

    default:
      return null;
  }
}
