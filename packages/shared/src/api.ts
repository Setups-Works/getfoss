/** Shapes returned by the web app's /api/v1 routes and read by the mobile app. */
import type { CategoryId } from "./categories";
import type { PlatformId } from "./platforms";
import type { Security } from "./security";
import type { App } from "./types";

export type AppSummary = Pick<App, "owner" | "name" | "description" | "stars" | "license" | "language" | "version" | "icon" | "sponsored" | "pushedAt"> & {
  platform?: PlatformId;
};

export interface HomeResponse {
  sponsored: AppSummary[];
  picks: AppSummary[];
  platforms: { id: PlatformId; apps: AppSummary[] }[];
}

export interface ListResponse { apps: AppSummary[]; total: number; page: number; end: boolean }

export interface CategoriesResponse { categories: { id: CategoryId; count: number }[] }

export interface AppDownload { platform: PlatformId; name: string; size: number; url: string; sha256?: string }

export interface DetailResponse {
  app: AppSummary & Pick<App, "forks" | "topics" | "url" | "homepage">;
  downloads: AppDownload[];
  screenshots: string[];
  installs: { manager: string; cmd: string }[];
  similar: AppSummary[];
  /** the latest release (absent when GitHub could not be reached) */
  release?: { tag: string; date: string; notes: string };
  /** the release's other files, beyond one per platform */
  files?: ReleaseFile[];
  /** Google Play package, when the app is published there */
  playId?: string;
  /** malware scan and vulnerability checks; when state is "held", downloads, files and installs are empty */
  security?: Security;
}

export interface ReleaseFile { name: string; size: number; url: string; sha256?: string }

/** One entry of /api/releases?repo=owner/name */
export interface ReleaseItem {
  tag: string;
  name: string;
  date: string;
  prerelease: boolean;
  notes: string;
  downloads: (ReleaseFile & { platform: PlatformId; label: string })[];
  other: ReleaseFile[];
}

export interface DevLite { login: string; avatar: string }

export interface DeveloperResponse {
  developer: DevLite & { name: string; type: string; bio: string; url: string; followers: number; publicRepos: number; blog: string };
  /** apps listed on GetFoss */
  apps: AppSummary[];
  /** their other public repositories */
  repos: AppSummary[];
}

/** Live GitHub results: repositories and developers (listed apps come from /api/v1/apps?q=). */
export interface SearchResponse { repos: AppSummary[]; developers: DevLite[] }
