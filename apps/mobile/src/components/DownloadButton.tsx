import { bytes } from "@getfoss/shared/format";
import { ActionButton } from "./ActionButton";

export interface DownloadButtonProps {
  /** owner/name, for the list of older versions */
  repo: string;
  url: string;
  size: number;
  /** the newest release, to offer an update */
  tag?: string;
  /** finds a copy installed from elsewhere */
  playId?: string | null;
  onDownload: (url: string) => void;
}

// Only Android offers APK downloads (see DownloadButton.android.tsx).
export function DownloadButton({ url, size, onDownload }: DownloadButtonProps) {
  return <ActionButton primary label={`Download APK · ${bytes(size)}`} onPress={() => onDownload(url)} />;
}
