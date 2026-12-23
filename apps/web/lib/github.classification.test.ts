import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { platformsFromAssets } from "./platforms";

// Also isolates the README disk cache, which resolves its directory on import.
const root = process.cwd();
let scratch: string;
let github: typeof import("./github");

test.before(async () => {
  scratch = await mkdtemp(join(tmpdir(), "getfoss-classification-"));
  process.chdir(scratch);
  github = await import("./github");
});

function asset(name: string) {
  return { name, size: 1, url: "https://example.invalid/" + name, downloads: 0, platforms: platformsFromAssets([name]) };
}

test("Linux-family APKs do not become Android downloads", () => {
  const alpine = asset("sample-doctor_2.6.0_linux_amd64.apk");
  const linux = asset("sample-doctor_2.6.0_linux_amd64.deb");
  const android = asset("sample-mobile-universal.apk");
  assert.deepEqual(alpine.platforms, ["linux"]);
  assert.deepEqual(platformsFromAssets(["sample-ALPINE-AARCH64.APK"]), ["linux"]);
  assert.deepEqual(platformsFromAssets(["linux-deploy-2.6.1.apk"]), ["android"]);
  assert.equal(github.pickAsset([alpine], "android"), undefined);
  assert.equal(github.pickAsset([alpine, android], "android")?.name, android.name);
  assert.equal(github.pickAsset([alpine, linux], "linux")?.name, linux.name);
  assert.equal(github.pickAsset([alpine], "linux")?.name, alpine.name);
});

test("labels Scoop and winget by their own command names", async (t) => {
  t.mock.method(globalThis, "fetch", async () => new Response("```sh\nscoop install sample-doctor\nwinget install sample-doctor\n```\n"));
  const commands = await github.getInstallCommands("sample-org", "sample-doctor");
  assert.deepEqual(commands, [
    { manager: "scoop", cmd: "scoop install sample-doctor" },
    { manager: "winget", cmd: "winget install sample-doctor" },
  ]);
});

test.after(async () => {
  process.chdir(root);
  if (scratch) await rm(scratch, { recursive: true, force: true });
});
