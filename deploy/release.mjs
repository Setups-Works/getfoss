// Releases the mobile app in one command:
//   npm run release            2.4.0 → 2.4.1 (also: npm run release minor | major | 3.0.0)
// Checks the code, sets the version, commits, and pushes main and the tag together. The tag makes GitHub build the
// signed APK, with the real ads, and publish it as a release (.github/workflows/android.yml).
// Add --yes (npm run release -- --yes) to skip the question.
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { createInterface } from "node:readline/promises";
import { fileURLToPath } from "node:url";

process.chdir(resolve(dirname(fileURLToPath(import.meta.url)), ".."));
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trimEnd();
const run = (cmd, ...args) => spawnSync(cmd, args, { stdio: "inherit" }).status === 0;
const stop = (why) => {
  console.error(`✗ ${why}`);
  process.exit(1);
};

const args = process.argv.slice(2);
const wanted = args.find((a) => !a.startsWith("--")) ?? "patch";

const now = JSON.parse(readFileSync("apps/mobile/app.json", "utf8")).expo.version;
const [major, minor, patch] = now.split(".").map(Number);
const version = { major: `${major + 1}.0.0`, minor: `${major}.${minor + 1}.0`, patch: `${major}.${minor}.${patch + 1}` }[wanted] ?? wanted.replace(/^v/, "");
if (!/^\d+\.\d+\.\d+$/.test(version)) stop(`"${wanted}" is not a version. Use patch, minor, major or a number like 2.5.0`);
const newer = version.split(".").map(Number).reduce((d, n, i) => d || n - [major, minor, patch][i], 0);
if (newer <= 0) stop(`${version} is not newer than ${now}`);
const tag = `v${version}`;

if (git("branch", "--show-current") !== "main") stop("Switch to main first: git switch main");
if (git("diff", "--cached", "--name-only")) stop("There are staged changes. Commit or unstage them first");
// changes to the app that are not committed would silently miss the release
const APP = ["apps/mobile", "packages/shared", "package.json", "package-lock.json", ".github/workflows/android.yml"];
const loose = git("status", "--porcelain", "--", ...APP);
if (loose) stop(`Commit these first, or they will miss the release:\n${loose}`);
git("fetch", "--quiet", "origin", "main");
if (git("rev-list", "HEAD..origin/main")) stop("GitHub has newer commits on main. Run: git pull --rebase");
if (git("tag", "-l", tag) || git("ls-remote", "--tags", "origin", tag)) stop(`${tag} already exists`);

const others = git("status", "--porcelain");
if (others) console.log(`Not included, because they are not committed:\n${others}\n`);
console.log("→ Type check");
if (!run("npm", "run", "typecheck", "--silent")) stop("The type check failed");

console.log(`\nGetFoss ${now} → ${version}. Commits on main going out with it:`);
console.log(git("log", "--oneline", "origin/main..HEAD") || "(all pushed already)");
console.log("The website updates itself from main, and everyone on Android is offered this version.");
if (!args.includes("--yes")) {
  if (!process.stdin.isTTY) stop("Nobody to ask. Add --yes to go ahead");
  const ask = createInterface({ input: process.stdin, output: process.stdout });
  const answer = await ask.question("Has a test build of this been opened on a real phone? Release it? (y/N) ");
  ask.close();
  if (!/^y(es)?$/i.test(answer.trim())) stop("Nothing was changed");
}

const FILES = ["apps/mobile/app.json", "apps/mobile/package.json", "package-lock.json"];
for (const file of FILES) {
  const text = readFileSync(file, "utf8");
  // the lock file has a version per package: change the app's own
  const from = file === "package-lock.json" ? text.indexOf('"apps/mobile": {') : 0;
  const at = text.indexOf(`"version": "${now}"`, from);
  if (from < 0 || at < 0) {
    git("checkout", "--", ...FILES);
    stop(`No version ${now} in ${file}`);
  }
  writeFileSync(file, text.slice(0, at) + `"version": "${version}"` + text.slice(at + `"version": "${now}"`.length));
}
git("add", ...FILES);
git("commit", "--quiet", "-m", `Release ${version}`);
git("tag", "-a", tag, "-m", `GetFoss ${version}`);
// both or neither
if (!run("git", "push", "--atomic", "origin", "main", tag)) {
  git("tag", "-d", tag);
  git("reset", "--quiet", "--soft", "HEAD~1");
  git("restore", "--staged", "--worktree", ...FILES);
  stop("The push failed. The version change was undone");
}
const repo = JSON.parse(readFileSync("package.json", "utf8")).repository.url.replace(/^git\+|\.git$/g, "");
console.log(`
✓ ${tag} is pushed. GitHub publishes the APK in about 20 minutes, if the build passes.
  Progress  ${repo}/actions/workflows/android.yml
  Release   ${repo}/releases/tag/${tag}
  APK       ${repo}/releases/download/${tag}/getfoss-${version}.apk`);
