/** Shapes returned by the web app's /api/v1 routes and read by the mobile app (read-only, public catalog data). */
import type { CategoryId } from "./categories";
import type { PlatformId } from "./platforms";
import type { App } from "./github";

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

export interface AppDownload { platform: PlatformId; name: string; size: number; url: string }

export interface DetailResponse {
  app: AppSummary & Pick<App, "forks" | "topics" | "url" | "homepage">;
  downloads: AppDownload[];
  screenshots: string[];
  installs: { manager: string; cmd: string }[];
  similar: AppSummary[];
}
