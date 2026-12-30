import fsPromises from "fs/promises";
import matter from "gray-matter";
import path from "path";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize from "rehype-sanitize";
import rehypeStringify from "rehype-stringify";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";

function capitalize(s: string) {
  return s
    .split(" ")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function generateStaticParams() {
  const filepath = path.join(process.cwd(), "src", "posts");
  const files = await fsPromises.readdir(filepath, { withFileTypes: false });
  return files
    .filter((file) => file.endsWith(".md"))
    .map((file) => ({ slug: file.slice(0, -3) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  return {
    title: capitalize(slug.replaceAll("-", " ")),
    description: "An article by Josh",
  };
}

const toMarkdown = (md: string) => {
  return unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkRehype)
    .use(rehypeSanitize)
    .use(rehypeHighlight)
    .use(rehypeStringify)
    .processSync(md).value;
};

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const filepath = path.join(process.cwd(), "src", "posts", slug + ".md");
  const file = await fsPromises.readFile(filepath, "utf8");
  const data = matter(file);
  return (
    <div className="prose dark:prose-invert">
      <h1 className="mb-0">{capitalize(slug.replaceAll("-", " "))}</h1>
      <span>
        Posted{" "}
        {new Date(data.data.posted as string).toLocaleString().split(",")[0]}
      </span>
      <div dangerouslySetInnerHTML={{ __html: toMarkdown(data.content) }}></div>
      <hr />
    </div>
  );
}
