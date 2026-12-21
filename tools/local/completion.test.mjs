// L2-036 AC3. Exercise the hooks without touching the real checkout or host.
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

test("only completing an issue advances the patch and requests a deployment", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "quest-hook-"));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, { cwd, encoding: "utf8" });
  git("init", "-b", "main");
  git("config", "user.name", "Test");
  git("config", "user.email", "test@example.invalid");
  git("config", "commit.gpgsign", "false");
  git(
    "config",
    "core.hooksPath",
    fileURLToPath(new URL("./hooks", import.meta.url)).replaceAll("\\", "/"),
  );
  mkdirSync(join(cwd, "docs/issues"), { recursive: true });
  writeFileSync(join(cwd, "VERSION"), "1.2.3\n");
  mkdirSync(join(cwd, "tools/local"), { recursive: true });
  writeFileSync(
    join(cwd, "tools/local/deploy.mjs"),
    "import {appendFileSync} from 'node:fs'; appendFileSync('published','x');",
  );
  for (const [state, count] of [
    ["Open", 0],
    ["Completed", 1],
    ["Completed", 2],
  ]) {
    writeFileSync(
      join(cwd, "docs/issues/001-test.md"),
      "**Status:** " + state + " · **Type:** Slice\n" + count,
    );
    git("add", "VERSION", "docs", "tools");
    git("commit", "-qm", "001: test");
    assert.equal(git("show", "HEAD:VERSION").trim(), count ? "1.2.4" : "1.2.3");
  }
  assert.equal(readFileSync(join(cwd, "published"), "utf8"), "x");
});
