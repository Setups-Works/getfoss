/**
 * Security checks shown on app pages (web and mobile), and the wording for them.
 * Never call an app "safe": a scan only says that no known malware was found in the files it read.
 */

/** unscanned = not looked at yet; skipped = the scanner could not read it; cleared = flagged, then judged a false positive. */
export type FileResult = "clean" | "flagged" | "cleared" | "skipped" | "unscanned";

export interface SecurityFile {
  name: string;
  result: FileResult;
  /** what the scanner called it */
  threat?: string;
  /** why it was skipped */
  note?: string;
  sha256?: string;
  /** GitHub holds a build attestation for this exact file */
  attested?: boolean;
}

export interface Advisory {
  id: string;
  summary: string;
  severity: string;
  url: string;
  patched?: string;
  /** whether the listed version is affected; "unknown" when the version numbers cannot be compared */
  status: "affected" | "fixed" | "unknown";
}

export interface Security {
  /** held = downloads withheld; none = no release files to scan */
  state: "held" | "scanned" | "partial" | "unscanned" | "none";
  /** a scan has been requested and is waiting its turn */
  queued: boolean;
  files: SecurityFile[];
  scannedAt?: string;
  /** published by the project on GitHub; null = could not be checked */
  advisories: Advisory[] | null;
  /** OpenSSF Scorecard; null = no score */
  scorecard: { score: number; date: string; url: string } | null;
}

export type Tone = "bad" | "warn" | "ok" | "unknown";

export function securitySummary(s: Security): { tone: Tone; title: string; detail: string } {
  const affected = s.advisories?.filter((a) => a.status === "affected").length ?? 0;
  const also = affected ? ` The project reports ${affected} ${affected === 1 ? "vulnerability" : "vulnerabilities"} affecting this version.` : "";
  if (s.state === "held")
    return { tone: "bad", title: "Downloads held: a file was flagged", detail: "The malware scan flagged a file in this project. GetFoss has withheld the downloads until somebody reviews it. A scanner can be wrong, but do not install this file meanwhile." };
  if (s.state === "scanned") {
    const cleared = s.files.some((f) => f.result === "cleared");
    return {
      tone: affected || cleared ? "warn" : "ok",
      title: cleared ? "Flagged, then reviewed" : "No known malware found",
      detail: (cleared ? "The scanner flagged a file and GetFoss judged it a false positive." : "The main downloads were scanned with ClamAV. This is not a guarantee: new or hidden malware can pass.") + also,
    };
  }
  const waiting = s.queued ? " A scan is queued; check back later." : "";
  if (s.state === "partial") return { tone: "warn", title: "Only partly scanned", detail: `Some of the main downloads have not been scanned.${waiting}${also}` };
  if (s.state === "none") return { tone: "unknown", title: "Not scanned for malware", detail: `There is no release file to scan.${also}` };
  return { tone: affected ? "warn" : "unknown", title: "Not scanned for malware", detail: `GetFoss has not scanned these files.${waiting}${also}` };
}

export const FILE_RESULT: Record<FileResult, string> = {
  clean: "No known malware",
  flagged: "Flagged",
  cleared: "False positive",
  skipped: "Could not scan",
  unscanned: "Not scanned",
};

export function advisoryNote(list: Advisory[] | null): string {
  if (!list) return "Could not check the project’s security advisories.";
  if (!list.length) return "The project has published no security advisories on GitHub. That does not mean it has no vulnerabilities.";
  const n = (k: Advisory["status"]) => list.filter((a) => a.status === k).length;
  return [n("affected") && `${n("affected")} affecting this version`, n("fixed") && `${n("fixed")} already fixed`, n("unknown") && `${n("unknown")} to check`].filter(Boolean).join(" · ");
}

export const ADVISORY_STATUS: Record<Advisory["status"], string> = { affected: "Affects this version", fixed: "Fixed in this version", unknown: "May apply" };

export const SECURITY_NOTE =
  "Only the main download for each platform is scanned, and ClamAV cannot open every installer format. Older releases and other files are not scanned.";
