import type { App } from "./github";

/** Topics Google's publisher policies treat as risky: those app pages carry no ads. */
const RESTRICTED = /(downloader|youtube-dl|yt-dlp|torrent|iptv|ad-?block|revanced|crack|keygen|piracy|warez|nsfw|porn|hentai|adult|casino|gambling|cheat|aimbot|exploit|pentest|hacking)/i;

export const adsAllowed = (app: App) => !RESTRICTED.test([app.name, app.description ?? "", ...app.topics].join(" "));
