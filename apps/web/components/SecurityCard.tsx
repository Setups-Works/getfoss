import { ADVISORY_STATUS, advisoryNote, FILE_RESULT, SECURITY_NOTE, securitySummary, type Security } from "@getfoss/shared/security";
import Link from "@/components/Link";
import { Icon } from "./Icon";
import { ago } from "@/lib/format";

/** What was checked about an app, and what came of it. */
export function SecurityCard({ security }: { security: Security }) {
  const { tone, title, detail } = securitySummary(security);
  const { advisories, scorecard, scannedAt } = security;
  // nothing is said about malware until a scan has a result; warnings always show
  const scanned = security.state !== "unscanned" && security.state !== "none";
  const files = scanned ? security.files : security.files.filter((f) => f.sha256);
  const affected = !scanned && !!advisories?.some((a) => a.status === "affected");
  return (
    <section className="card pad o2 sec" id="security">
      <h2 className="h2" style={{ fontSize: 16 }}>Security checks</h2>
      {scanned && (
        <div className={`sec-sum ${tone}`}>
          <Icon n={tone === "ok" ? "shield" : tone === "unknown" ? "help" : "alert"} size={22} />
          <div><b>{title}</b><p>{detail}</p></div>
        </div>
      )}
      {affected && (
        <div className="sec-sum warn">
          <Icon n="alert" size={22} />
          <div><b>Known vulnerability in this version</b><p>The project has published an advisory that affects it. See below.</p></div>
        </div>
      )}

      {files.length > 0 && (
        <>
          <h3>{scanned ? "Malware scan" : "File checksums"}{scannedAt ? ` · ${ago(scannedAt).toLowerCase()}` : ""}</h3>
          <ul>
            {files.map((f) => (
              <li key={f.sha256 ?? f.name}>
                <span className="sec-name">{f.name}</span>
                {scanned && <span className={`sec-tag ${f.result}`}>{FILE_RESULT[f.result]}</span>}
                {(f.threat || f.note || f.attested) && <small>{[f.threat, f.note, f.attested && "GitHub holds a build attestation for this file"].filter(Boolean).join(" · ")}</small>}
                {f.sha256 && <small className="sec-hash" title={f.sha256}>SHA-256 {f.sha256.slice(0, 16)}…</small>}
              </li>
            ))}
          </ul>
          {!scanned && <p>Compare these with the file you downloaded. <Link className="link" href="/guides/verify-download-checksum-sha256">How to check a file</Link></p>}
        </>
      )}

      <h3>Known vulnerabilities</h3>
      <p>{advisoryNote(advisories)}</p>
      {!!advisories?.length && (
        <details className="more">
          <summary>Show advisories</summary>
          <ul>
            {advisories.map((a) => (
              <li key={a.id}>
                <a className="sec-name link" href={a.url} target="_blank" rel="noreferrer">{a.summary}</a>
                <span className={`sec-tag ${a.status}`}>{ADVISORY_STATUS[a.status]}</span>
                <small>{[a.severity !== "unknown" && `${a.severity} severity`, a.patched && `fixed in ${a.patched}`].filter(Boolean).join(" · ")}</small>
              </li>
            ))}
          </ul>
        </details>
      )}

      {scorecard && (
        <>
          <h3>Project practices</h3>
          <p><a className="link" href={scorecard.url} target="_blank" rel="noreferrer">OpenSSF Scorecard {scorecard.score.toFixed(1)}/10</a>. It rates how the project is developed, not whether the app is safe.</p>
        </>
      )}

      <p className="sec-note">{scanned && `${SECURITY_NOTE} `}<Link className="link" href="/about">How checks work</Link></p>
    </section>
  );
}
