import { BlogCard } from "@/components/BlogCard";
import RichText from "@/components/RichText";
import type { PageArchiveBlock } from "@/lib/pages";
import type { Post } from "@/lib/payload-types";

type Props = {
  block: PageArchiveBlock;
  posts: Post[];
};

export default function ArchiveBlockRenderer({ block, posts }: Props) {
  return (
    <section className="py-12 lg:py-16" id={`block-${block.id}`}>
      {block.introContent && (
        <div className="container mb-8">
          <RichText
            className="ms-0 max-w-3xl"
            data={block.introContent}
            enableGutter={false}
          />
        </div>
      )}
      <div className="container">
        <div>
          <div className="grid grid-cols-4 gap-x-4 gap-y-4 sm:grid-cols-8 lg:grid-cols-12 lg:gap-x-8 lg:gap-y-8 xl:gap-x-8">
            {posts.map((post, index) => (
              <div className="col-span-4" key={post.id ?? index}>
                <BlogCard data={post} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
