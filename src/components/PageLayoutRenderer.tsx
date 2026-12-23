import { type ReactNode, useId } from "react";
import ArchiveBlockRenderer from "@/components/ArchiveBlockRenderer";
import { Link } from "@/components/Link";
import MediaBlock from "@/components/MediaBlock";
import PageFormBlockRenderer from "@/components/PageFormBlockRenderer";
import RichText from "@/components/RichText";
import type {
  PageAccordionBlock,
  PageArchiveBlock,
  PageCallToActionBlock,
  PageContentBlock,
  PageFormBlock,
  PageLayoutBlock,
  PageLink,
  PageMediaBlock,
} from "@/lib/pages";
import type { Post } from "@/lib/payload-types";
import { cn } from "@/lib/utils";
import { Card, CardContent, CardFooter } from "./ui/card";

type PageLayoutRendererRegistry = {
  content: (block: PageContentBlock, key: string) => ReactNode;
  cta: (block: PageCallToActionBlock, key: string) => ReactNode;
  mediaBlock: (block: PageMediaBlock, key: string) => ReactNode;
  archive: (
    block: PageArchiveBlock,
    key: string,
    archives: ReadonlyMap<string, Post[]>,
  ) => ReactNode;
  formBlock: (
    block: PageFormBlock,
    key: string,
    turnstileSiteKey?: string,
    locale?: string,
  ) => ReactNode;
  accordion: (block: PageAccordionBlock, key: string) => ReactNode;
};

function getHref(link: PageLink): string | undefined {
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

function PageLinkRenderer({
  link,
  className,
  large = false,
}: {
  link: PageLink;
  className?: string;
  large?: boolean;
}) {
  const href = getHref(link);
  if (!href) {
    return null;
  }

  return (
    <Link
      href={href}
      variant={link.appearance === "outline" ? "outline" : "default"}
      disableButtonStyle={!link.appearance}
      size={large ? "lg" : undefined}
      className={className}
      target={link.newTab ? "_blank" : undefined}
      rel={link.newTab ? "noopener noreferrer" : undefined}
    >
      {link.label}
    </Link>
  );
}

function ContentBlockRenderer({ block }: { block: PageContentBlock }) {
  const { columns, style } = block;
  const gapClasses = style === "plain" ? "gap-y-10 gap-x-16" : "gap-6";
  const columnSpanClasses = {
    oneThird: "lg:col-span-4",
    half: "lg:col-span-6",
    twoThirds: "lg:col-span-8",
    full: "lg:col-span-12",
  };

  return (
    <section className="py-16">
      <div
        className={cn("container grid grid-cols-4 lg:grid-cols-12", gapClasses)}
      >
        {columns?.map((column, index) => {
          const size = column.size ?? "full";
          const content = column.richText ? (
            <RichText data={column.richText} enableGutter={false} />
          ) : null;
          const link =
            column.enableLink && column.link ? (
              <PageLinkRenderer link={column.link} className="mt-4" />
            ) : null;

          return (
            <div
              key={column.id ?? index}
              className={cn(
                "col-span-4",
                size !== "full" && "md:col-span-2",
                columnSpanClasses[size],
              )}
              data-column-size={size}
            >
              {style === "boxed" ? (
                <Card className="h-full">
                  <CardContent className="pt-5">{content}</CardContent>
                  {column.enableLink && (
                    <CardFooter>
                      {column.link ? (
                        <PageLinkRenderer link={column.link} />
                      ) : null}
                    </CardFooter>
                  )}
                </Card>
              ) : (
                <>
                  {content}
                  {link}
                </>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function CtaBlockRenderer({ block }: { block: PageCallToActionBlock }) {
  return (
    <section className="container py-12">
      <div className="flex flex-col gap-8 rounded border border-border bg-card p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex max-w-3xl items-center">
          {block.richText && (
            <RichText
              className="mb-0 w-full"
              data={block.richText}
              enableGutter={false}
            />
          )}
        </div>
        <div className="flex flex-col gap-4 md:flex-row md:flex-wrap md:items-center">
          {(block.links ?? []).map(({ id, link }) => (
            <PageLinkRenderer
              key={id ?? `${link.label}-${link.url ?? ""}`}
              link={link}
              large
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function MediaBlockRenderer({ block }: { block: PageMediaBlock }) {
  if (typeof block.media !== "object") {
    return null;
  }

  return (
    <MediaBlock
      media={block.media}
      className="my-16 lg:my-20"
      mediaClassName="mx-auto w-auto max-h-[80vh]"
    />
  );
}

function FormBlockRenderer({
  block,
  turnstileSiteKey,
  locale,
}: {
  block: PageFormBlock;
  turnstileSiteKey?: string;
  locale?: string;
}) {
  if (!block.form || typeof block.form !== "object") {
    return null;
  }

  const { form, ...formBlock } = block;
  return (
    <PageFormBlockRenderer
      {...formBlock}
      form={form}
      {...(turnstileSiteKey ? { turnstileSiteKey } : {})}
      {...(locale ? { locale } : {})}
    />
  );
}

function AccordionBlockRenderer({ block }: { block: PageAccordionBlock }) {
  const accordionName = useId();

  return (
    <section
      className={cn(
        "container py-16",
        block.layout === "centered" && "lg:max-w-3xl",
        block.layout === "full" && "lg:w-full",
        block.layout === "split" &&
          "lg:grid lg:max-w-7xl lg:grid-cols-2 lg:gap-8",
      )}
      data-accordion-layout={block.layout}
    >
      {block.enableIntro && block.introContent && (
        <RichText
          className={cn("mb-6", block.layout === "split" && "w-full")}
          data={block.introContent}
          enableGutter={false}
        />
      )}

      <div className="rounded-lg border border-border px-5">
        {block.items.map((item, index) => (
          <details
            key={item.id ?? index}
            name={accordionName}
            className="group border-b border-border last:border-b-0"
          >
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 font-medium">
              {item.title}
              <span
                aria-hidden="true"
                className="transition-transform group-open:rotate-45"
              >
                +
              </span>
            </summary>
            <div className="pb-4">
              <RichText
                data={item.content}
                enableGutter={false}
                className="prose-sm"
              />
            </div>
          </details>
        ))}
      </div>
    </section>
  );
}

const pageLayoutBlockRegistry = {
  content: (block: PageContentBlock, key: string) => (
    <ContentBlockRenderer key={key} block={block} />
  ),
  cta: (block: PageCallToActionBlock, key: string) => (
    <CtaBlockRenderer key={key} block={block} />
  ),
  mediaBlock: (block: PageMediaBlock, key: string) => (
    <MediaBlockRenderer key={key} block={block} />
  ),
  archive: (
    block: PageArchiveBlock,
    key: string,
    archives: ReadonlyMap<string, Post[]>,
  ) => (
    <ArchiveBlockRenderer
      key={key}
      block={block}
      posts={archives.get(key) ?? []}
    />
  ),
  formBlock: (
    block: PageFormBlock,
    key: string,
    turnstileSiteKey?: string,
    locale?: string,
  ) => (
    <FormBlockRenderer
      key={key}
      block={block}
      {...(turnstileSiteKey ? { turnstileSiteKey } : {})}
      {...(locale ? { locale } : {})}
    />
  ),
  accordion: (block: PageAccordionBlock, key: string) => (
    <AccordionBlockRenderer key={key} block={block} />
  ),
} satisfies PageLayoutRendererRegistry;

export default function PageLayoutRenderer({
  blocks,
  archives,
  turnstileSiteKey,
  locale,
}: {
  blocks: PageLayoutBlock[];
  archives: ReadonlyMap<string, Post[]>;
  turnstileSiteKey?: string;
  locale?: string;
}) {
  return (
    <>
      {blocks.map((block, index) => {
        const key = block.id ?? `block-${index}`;
        switch (block.blockType) {
          case "content":
            return pageLayoutBlockRegistry.content(block, key);
          case "cta":
            return pageLayoutBlockRegistry.cta(block, key);
          case "mediaBlock":
            return pageLayoutBlockRegistry.mediaBlock(block, key);
          case "archive":
            return pageLayoutBlockRegistry.archive(block, key, archives);
          case "accordion":
            return pageLayoutBlockRegistry.accordion(block, key);
          case "formBlock":
            return pageLayoutBlockRegistry.formBlock(
              block,
              key,
              turnstileSiteKey,
              locale,
            );
          default:
            return null;
        }
      })}
    </>
  );
}
