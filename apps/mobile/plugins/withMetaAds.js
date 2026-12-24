const { withAppBuildGradle } = require("expo/config-plugins");

// Meta Audience Network as a bidder in AdMob mediation: AdMob loads this adapter by itself, so there is no JavaScript.
// The version must match the Google ads SDK that react-native-google-mobile-ads brings in (6.22.1.0 is built for 25.5.0):
// check both when upgrading that package.
const ADAPTER = "com.google.ads.mediation:facebook:6.22.1.0";

module.exports = (config) =>
  withAppBuildGradle(config, (c) => {
    const gradle = c.modResults.contents;
    if (gradle.includes(ADAPTER)) return c;
    const next = gradle.replace(/^dependencies\s*\{/m, `$&\n    implementation("${ADAPTER}")`);
    if (next === gradle) throw new Error("withMetaAds: no dependencies block in app/build.gradle");
    c.modResults.contents = next;
    return c;
  });
