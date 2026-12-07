import type { AppSummary } from "@getfoss/shared/api";
import type { App } from "./github";
import { appPlatform } from "./icon";
import type { PlatformId } from "./platforms";

/** Only what a list in the mobile app needs, to keep responses small. */
export function summary(a: App, platform?: PlatformId): AppSummary {
  return {
    owner: a.owner, name: a.name, description: a.description, stars: a.stars, license: a.license, language: a.language,
    version: a.version, icon: a.icon, sponsored: a.sponsored, pushedAt: a.pushedAt, platform: appPlatform(a, platform),
  };
}
