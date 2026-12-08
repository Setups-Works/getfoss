import { bytes } from "@getfoss/shared/format";
import { ActionButton } from "./ActionButton";

export interface DownloadButtonProps {
  /** owner/name, for the list of older versions */
  repo: string;
  url: string;
  /** GitHub's fingerprint of that file */
  sha256?: string;
  size: number;
  /** the newest release, to offer an update */
  tag?: string;
  /** finds a copy installed from elsewhere */
  playId?: string | null;
  onDownload: (url: string, sha256?: string) => void;
}

// Only Android offers APK downloads (see DownloadButton.android.tsx).
export function DownloadButton({ url, sha256, size, onDownload }: DownloadButtonProps) {
  return <ActionButton primary label={`Download APK · ${bytes(size)}`} onPress={() => onDownload(url, sha256)} />;
}
