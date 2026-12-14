import Link from "@/components/Link";

export default function NotFound() {
  return (
    <article className="prose">
      <h1>Page not found</h1>
      <p className="lead">That page doesn’t exist, or the app is no longer listed.</p>
      <p><Link href="/">Go to the home page</Link> or <Link href="/search">search for an app</Link>.</p>
    </article>
  );
}
