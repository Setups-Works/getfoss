import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";

const attr = (tag: string, name: string) => new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, "i").exec(tag);

/**
 * GitHub release notes often hold `<img src="..." />` tags. We don't render raw HTML, so turn just those
 * into Markdown images (alt text and an http(s) src, nothing else) and leave all other HTML escaped.
 * Fenced code blocks are left alone.
 */
export function imgTagsToMarkdown(text: string): string {
  return text
    .split(/(```[\s\S]*?```)/g)
    .map((part, i) => {
      if (i % 2) return part;
      return part.replace(/<img\b[^>]*>/gi, (tag) => {
        const m = attr(tag, "src");
        const src = (m?.[1] ?? m?.[2] ?? "").trim();
        if (!/^https?:\/\//i.test(src)) return "";
        const a = attr(tag, "alt");
        const alt = (a?.[1] ?? a?.[2] ?? "").replace(/[\[\]\n\r]+/g, " ").trim();
        return `![${alt}](${src.replace(/ /g, "%20").replace(/\(/g, "%28").replace(/\)/g, "%29")})`;
      });
    })
    .join("");
}

/** Shorter text for a link pasted as a bare address: "v1.0...v1.1", "#12" or "example.com/page". */
export function linkText(href: string): string {
  const gh = href.match(/^https:\/\/github\.com\/[^/]+\/[^/]+\/(?:compare\/([^?#]+)|(?:pull|issues)\/(\d+)|releases\/tag\/([^?#]+))\/?$/i);
  const name = gh && (gh[1] ?? (gh[2] ? `#${gh[2]}` : gh[3]));
  const text = name ?? href.replace(/^https?:\/\/(www\.)?/i, "").replace(/\/$/, "");
  try { return decodeURIComponent(text); } catch { return text; }
}

/**
 * Renders GitHub-flavoured Markdown (release notes). Raw HTML in the text is NOT rendered
 * (react-markdown escapes it), apart from <img> tags, which become Markdown images, so untrusted release bodies can't inject markup or scripts.
 */
export function Markdown({ children }: { children: string }) {
  return (
    <div className="md">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        // keep only http(s)/mailto links; open outside links in a new tab
        urlTransform={(url) => (/^(https?:|mailto:|#)/i.test(url) ? url : "")}
        components={{
          a: ({ href, children }) => (
            <a href={href} target="_blank" rel="noopener noreferrer nofollow">{typeof children === "string" && children === href ? linkText(href) : children}</a>
          ),
          // eslint-disable-next-line @next/next/no-img-element
          img: ({ src, alt }) => (typeof src === "string" ? <img src={src} alt={alt ?? ""} loading="lazy" /> : null),
        }}
      >
        {imgTagsToMarkdown(children)}
      </ReactMarkdown>
    </div>
  );
}
