import { requireOptionalNativeModule } from "expo";

export interface PackageDetails {
  packageName: string;
  versionName: string | null;
  versionCode: string;
}

export type DownloadStatus =
  | { state: "missing" }
  | { state: "running" | "failed"; bytes: number; total: number }
  | ({ state: "done"; bytes: number; total: number } & PackageDetails);

interface ApkInstaller {
  canInstall(): boolean;
  allowInstalls(): void;
  download(url: string, fileName: string, title: string): string;
  status(id: string): DownloadStatus;
  remove(id: string): void;
  install(id: string): void;
  installed(packageName: string): PackageDetails | null;
  uninstall(packageName: string): void;
  open(packageName: string): boolean;
}

/** null where the native code is not in the app: iOS, and Android inside Expo Go. */
export default requireOptionalNativeModule<ApkInstaller>("ApkInstaller");
