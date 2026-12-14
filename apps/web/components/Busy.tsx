import Link from "@/components/Link";

/** Shown instead of a 404 when GitHub is rate-limiting us: the page exists, it is just temporarily unavailable. */
export function Busy({ what = "this page" }: { what?: string }) {
  return (
    <section className="empty" style={{ marginTop: 32 }}>
      <h1 className="h2" style={{ marginBottom: 8 }}>GitHub is busy right now</h1>
      <p>GetFoss couldn’t load {what} because GitHub’s API limit was reached. It resets within the hour: try again in a few minutes.</p>
      <p style={{ marginTop: 12 }}><Link className="link" href="/">Back to home</Link></p>
    </section>
  );
}
