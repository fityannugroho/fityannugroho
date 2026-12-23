import type {
  SerializedEditorState,
  SerializedLexicalNode,
} from "@payloadcms/richtext-lexical/lexical";
import type { Form, Media, Post } from "./payload-types";

export type PageRichText = SerializedEditorState<SerializedLexicalNode>;

export type PageLink = {
  type?: "reference" | "custom" | null;
  newTab?: boolean | null;
  reference?: {
    relationTo: "pages" | "posts";
    value: number | Pick<Post, "id" | "title" | "slug">;
  } | null;
  url?: string | null;
  label: string;
  appearance?:
    | "default"
    | "outline"
    | "transparent"
    | "ghost"
    | "secondary"
    | null;
};

type LinkGroup = { link: PageLink; id?: string | null }[] | null;

export type PageHero = {
  type: "none" | "highImpact" | "mediumImpact" | "lowImpact" | null;
  richText?: PageRichText | null;
  links?: LinkGroup;
  media?: number | null | Media;
};

export type PageContentBlock = {
  blockType: "content";
  blockName?: string | null;
  id?: string | null;
  style: "plain" | "boxed";
  columns?:
    | {
        size?: "oneThird" | "half" | "twoThirds" | "full" | null;
        richText?: PageRichText | null;
        enableLink?: boolean | null;
        link?: PageLink | null;
        id?: string | null;
      }[]
    | null;
};

export type PageCallToActionBlock = {
  blockType: "cta";
  blockName?: string | null;
  id?: string | null;
  richText?: PageRichText | null;
  links?: LinkGroup;
};

export type PageMediaBlock = {
  blockType: "mediaBlock";
  blockName?: string | null;
  id?: string | null;
  media: number | Media;
};

export type PageArchiveBlock = {
  blockType: "archive";
  blockName?: string | null;
  id?: string | null;
  introContent?: PageRichText | null;
  populateBy?: "collection" | "selection" | null;
  relationTo?: "posts" | null;
  categories?: (number | { id: number })[] | null;
  limit?: number | null;
  selectedDocs?:
    | {
        relationTo: "posts";
        value: number | Post;
      }[]
    | null;
};

export type PageFormBlock = {
  blockType: "formBlock";
  blockName?: string | null;
  id?: string | null;
  form: number | Form;
  layout: "centered" | "full" | "split";
  enableIntro?: boolean | null;
  introContent?: PageRichText | null;
};

export type PageAccordionBlock = {
  blockType: "accordion";
  blockName?: string | null;
  id?: string | null;
  layout: "centered" | "full" | "split";
  enableIntro?: boolean | null;
  introContent?: PageRichText | null;
  items: {
    title: string;
    content: PageRichText;
    id?: string | null;
  }[];
};

export type PageLayoutBlock =
  | PageContentBlock
  | PageCallToActionBlock
  | PageMediaBlock
  | PageArchiveBlock
  | PageFormBlock
  | PageAccordionBlock;

export type CmsPage = {
  id: number;
  title: string;
  slug?: string | null;
  hero: PageHero;
  layout: PageLayoutBlock[];
  meta?: {
    title?: string | null;
    description?: string | null;
    image?: number | null | Media;
  };
  _status?: "draft" | "published" | null;
};

export type PageFormField = NonNullable<Form["fields"]>[number];
