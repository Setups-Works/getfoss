/** Topics Google's publisher policies treat as risky: pages about them carry no ads, on the website or in the app. */
const RESTRICTED = /(downloader|youtube-dl|yt-dlp|torrent|iptv|ad-?block|revanced|crack|keygen|piracy|warez|nsfw|porn|hentai|adult|casino|gambling|cheat|aimbot|exploit|pentest|hacking)/i;

export const adsAllowedFor = (text: string) => !RESTRICTED.test(text);

export const adsAllowed = (app: { name: string; description: string | null; topics: string[] }) => adsAllowedFor([app.name, app.description ?? "", ...app.topics].join(" "));
