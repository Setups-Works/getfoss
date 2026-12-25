export * from "@getfoss/shared/platforms";
import { PLATFORMS, type PlatformId } from "@getfoss/shared/platforms";

/** "Android apps", "Web apps": the web label already ends in "apps". */
export const appsLabel = (id: PlatformId) => (/\bapps$/i.test(PLATFORMS[id].label) ? PLATFORMS[id].label : `${PLATFORMS[id].label} apps`);
